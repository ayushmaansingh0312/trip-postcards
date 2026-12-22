import { thumbnail } from "./import";
import type { Photo } from "./types";

/** Public OAuth client ID (safe to expose); set in .env.local and Vercel. */
export const GOOGLE_CLIENT_ID = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID ?? "";
const SCOPE = "https://www.googleapis.com/auth/photospicker.mediaitems.readonly";
const API = "https://photospicker.googleapis.com/v1";

interface TokenResponse {
  access_token?: string;
  error?: string;
}
interface TokenClient {
  requestAccessToken: () => void;
}
declare global {
  interface Window {
    google?: {
      accounts: {
        oauth2: {
          initTokenClient: (c: {
            client_id: string;
            scope: string;
            callback: (r: TokenResponse) => void;
            error_callback?: (e: { type: string }) => void;
          }) => TokenClient;
        };
      };
    };
  }
}

function loadGis(): Promise<void> {
  if (window.google?.accounts) return Promise.resolve();
  return new Promise((resolve, reject) => {
    const s = document.createElement("script");
    s.src = "https://accounts.google.com/gsi/client";
    s.onload = () => resolve();
    s.onerror = () => reject(new Error("Couldn't load Google sign-in"));
    document.head.appendChild(s);
  });
}

/** Opens Google's consent popup; resolves with a short-lived access token. */
export async function signIn(): Promise<string> {
  await loadGis();
  return new Promise((resolve, reject) => {
    const client = window.google!.accounts.oauth2.initTokenClient({
      client_id: GOOGLE_CLIENT_ID,
      scope: SCOPE,
      callback: (r) => (r.access_token ? resolve(r.access_token) : reject(new Error(r.error ?? "Sign-in failed"))),
      error_callback: (e) => reject(new Error(e.type === "popup_closed" ? "Sign-in was cancelled" : "Sign-in failed")),
    });
    client.requestAccessToken();
  });
}

async function api<T>(token: string, path: string, init?: RequestInit): Promise<T> {
  const r = await fetch(`${API}${path}`, { ...init, headers: { Authorization: `Bearer ${token}` } });
  if (!r.ok) throw new Error(`Google Photos error ${r.status}`);
  return r.status === 204 ? (undefined as T) : r.json();
}

export interface PickerSession {
  id: string;
  pickerUri: string;
  mediaItemsSet?: boolean;
  pollingConfig?: { pollInterval?: string; timeoutIn?: string };
}

export const createSession = (token: string) => api<PickerSession>(token, "/sessions", { method: "POST" });
export const deleteSession = (token: string, id: string) => api<void>(token, `/sessions/${id}`, { method: "DELETE" }).catch(() => {});

const seconds = (d?: string) => (d ? parseFloat(d) : NaN);

/** Poll until the user finishes picking (or the session times out / is aborted). */
export async function waitForPicks(token: string, session: PickerSession, signal: AbortSignal): Promise<boolean> {
  const interval = (seconds(session.pollingConfig?.pollInterval) || 3) * 1000;
  const deadline = Date.now() + (seconds(session.pollingConfig?.timeoutIn) || 600) * 1000;
  while (Date.now() < deadline && !signal.aborted) {
    const s = await api<PickerSession>(token, `/sessions/${session.id}`);
    if (s.mediaItemsSet) return true;
    await new Promise((r) => setTimeout(r, interval));
  }
  return false;
}

interface PickedMediaItem {
  id: string;
  createTime?: string;
  type?: string;
  mediaFile: { baseUrl: string; mimeType?: string; filename?: string };
}

async function listItems(token: string, sessionId: string): Promise<PickedMediaItem[]> {
  const items: PickedMediaItem[] = [];
  let pageToken = "";
  do {
    const q = new URLSearchParams({ sessionId, pageSize: "100", ...(pageToken && { pageToken }) });
    const r = await api<{ mediaItems?: PickedMediaItem[]; nextPageToken?: string }>(token, `/mediaItems?${q}`);
    items.push(...(r.mediaItems ?? []));
    pageToken = r.nextPageToken ?? "";
  } while (pageToken);
  return items;
}

/**
 * Google's image URLs may not allow direct browser downloads (CORS), so fall back to our
 * pass-through route, which fetches the image and returns it without storing anything.
 */
async function fetchImage(token: string, url: string): Promise<Blob> {
  try {
    const r = await fetch(url, { headers: { Authorization: `Bearer ${token}` } });
    if (r.ok) return await r.blob();
  } catch {
    // CORS or network error: use the proxy below.
  }
  const r = await fetch(`/api/google-photo?url=${encodeURIComponent(url)}`, { headers: { Authorization: `Bearer ${token}` } });
  if (!r.ok) throw new Error(`Download failed (${r.status})`);
  return r.blob();
}

export interface PickedPhoto {
  photo: Photo;
  /** original file name, used to match Google Takeout location files */
  filename?: string;
}

/**
 * Download picked photos as thumbnails. Google removes location from picked photos,
 * so these come with a date (createTime) but no GPS.
 */
export async function downloadPicks(
  token: string,
  sessionId: string,
  onProgress?: (done: number, total: number) => void,
): Promise<{ picked: PickedPhoto[]; failed: number; skippedVideos: number }> {
  const items = await listItems(token, sessionId);
  const photos = items.filter((i) => i.type !== "VIDEO");
  const picked: PickedPhoto[] = [];
  let failed = 0;
  let done = 0;
  for (const item of photos) {
    try {
      const blob = await fetchImage(token, `${item.mediaFile.baseUrl}=w${640}-h${640}`);
      const t = item.createTime ? Date.parse(item.createTime) : NaN;
      picked.push({
        photo: { id: `gp-${item.id}`, takenAt: Number.isFinite(t) ? t : undefined, src: await thumbnail(blob) },
        filename: item.mediaFile.filename,
      });
    } catch {
      failed++;
    }
    onProgress?.(++done, photos.length);
  }
  return { picked, failed, skippedVideos: items.length - photos.length };
}
