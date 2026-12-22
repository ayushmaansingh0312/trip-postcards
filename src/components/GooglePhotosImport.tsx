"use client";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { fmtDate } from "@/components/Postcard";
import { CITIES } from "@/lib/cities";
import {
  GOOGLE_CLIENT_ID,
  createSession,
  deleteSession,
  downloadPicks,
  signIn,
  waitForPicks,
  type PickedPhoto,
  type PickerSession,
} from "@/lib/google";
import { useStore } from "@/lib/store";
import { parseSidecar, sidecarKey, type Sidecar } from "@/lib/takeout";
import type { Photo } from "@/lib/types";

type Step =
  | { kind: "idle" }
  | { kind: "connecting" }
  | { kind: "ready"; token: string; session: PickerSession }
  | { kind: "picking"; token: string; session: PickerSession }
  | { kind: "downloading"; done: number; total: number }
  | { kind: "place"; picked: PickedPhoto[]; failed: number; skippedVideos: number }
  | { kind: "done"; added: number; located: number };

const cityLabel = (c: { name: string; country: string }) => `${c.name}, ${c.country}`;

export default function GooglePhotosImport() {
  const { addPhotos } = useStore();
  const [step, setStep] = useState<Step>({ kind: "idle" });
  const [error, setError] = useState("");
  const abort = useRef<AbortController | null>(null);

  useEffect(() => () => abort.current?.abort(), []);

  if (!GOOGLE_CLIENT_ID) {
    return (
      <p className="text-sm text-foreground/60">
        Google Photos import isn&apos;t set up on this site yet. Use photos from your device for now.
      </p>
    );
  }

  async function connect() {
    setError("");
    setStep({ kind: "connecting" });
    try {
      const token = await signIn();
      setStep({ kind: "ready", token, session: await createSession(token) });
    } catch (e) {
      setError((e as Error).message);
      setStep({ kind: "idle" });
    }
  }

  async function openPicker(token: string, session: PickerSession) {
    // Opened directly from the click so the browser doesn't block the popup.
    window.open(`${session.pickerUri}/autoclose`, "_blank");
    setStep({ kind: "picking", token, session });
    abort.current = new AbortController();
    try {
      const ok = await waitForPicks(token, session, abort.current.signal);
      if (!ok) {
        if (!abort.current.signal.aborted) setError("Timed out waiting for your picks. Please try again.");
        deleteSession(token, session.id);
        setStep({ kind: "idle" });
        return;
      }
      setStep({ kind: "downloading", done: 0, total: 0 });
      const r = await downloadPicks(token, session.id, (done, total) => setStep({ kind: "downloading", done, total }));
      deleteSession(token, session.id);
      if (!r.picked.length) {
        setError(r.failed ? "Couldn't download the photos you picked. Please try again." : "No photos were picked.");
        setStep({ kind: "idle" });
        return;
      }
      setStep({ kind: "place", ...r });
    } catch (e) {
      setError((e as Error).message);
      setStep({ kind: "idle" });
    }
  }

  function cancel() {
    abort.current?.abort();
    setStep({ kind: "idle" });
  }

  function finish(photos: Photo[]) {
    addPhotos(photos);
    setStep({ kind: "done", added: photos.length, located: photos.filter((p) => p.lat != null).length });
  }

  const btn = "rounded-full px-5 py-2 text-sm font-medium disabled:opacity-60";
  return (
    <div className="space-y-3 text-sm">
      {step.kind === "idle" || step.kind === "connecting" ? (
        <button onClick={connect} disabled={step.kind === "connecting"} className={`${btn} w-full border border-foreground/20 bg-white py-3`}>
          {step.kind === "connecting" ? "Connecting…" : "Pick from Google Photos"}
        </button>
      ) : null}

      {step.kind === "ready" && (
        <button onClick={() => openPicker(step.token, step.session)} className={`${btn} w-full bg-accent py-3 text-white`}>
          Open Google Photos to pick a trip
        </button>
      )}

      {step.kind === "picking" && (
        <div className="rounded-xl bg-white p-4 shadow ring-1 ring-black/5">
          <p className="font-medium">Pick your trip photos in the Google Photos tab…</p>
          <p className="mt-1 text-foreground/60">Tap Done there and come back. We&apos;ll pick them up automatically.</p>
          <button onClick={cancel} className="mt-2 underline">
            Cancel
          </button>
        </div>
      )}

      {step.kind === "downloading" && (
        <p className="rounded-xl bg-white p-4 shadow ring-1 ring-black/5">
          Bringing in your photos{step.total ? ` ${step.done} / ${step.total}` : ""}…
        </p>
      )}

      {step.kind === "place" && <PlaceStep {...step} onDone={finish} onCancel={() => setStep({ kind: "idle" })} />}

      {step.kind === "done" && (
        <div className="rounded-xl bg-white p-4 shadow ring-1 ring-black/5">
          <p className="font-medium">Added {step.added} photos from Google Photos</p>
          {step.located < step.added && (
            <p className="mt-1 text-foreground/70">
              {step.added - step.located} without a place joined trips by date, or went to “Unplaced photos”.
            </p>
          )}
          <div className="mt-3 flex gap-3">
            <Link href="/trips" className={`${btn} bg-accent text-white`}>
              See my trips
            </Link>
            <button onClick={() => setStep({ kind: "idle" })} className="underline">
              Pick another trip
            </button>
          </div>
        </div>
      )}

      {error && <p className="text-red-700">{error}</p>}
      <p className="text-xs text-foreground/60">
        Google Photos: you choose exactly which photos to share. They pass through our server to your browser and are
        never stored. Google removes location from shared photos, so we&apos;ll ask where the trip was.
      </p>
    </div>
  );
}

function PlaceStep({
  picked,
  failed,
  skippedVideos,
  onDone,
  onCancel,
}: {
  picked: PickedPhoto[];
  failed: number;
  skippedVideos: number;
  onDone: (p: Photo[]) => void;
  onCancel: () => void;
}) {
  const [place, setPlace] = useState("");
  const [sidecars, setSidecars] = useState<Map<string, Sidecar>>(new Map());
  const city = CITIES.find((c) => cityLabel(c).toLowerCase() === place.trim().toLowerCase()) ?? CITIES.find((c) => c.name.toLowerCase() === place.trim().toLowerCase());
  const times = picked.map((p) => p.photo.takenAt).filter((t): t is number => t != null);
  const fromTakeout = useMemo(
    () => picked.filter((p) => p.filename && sidecars.get(sidecarKey(p.filename))?.lat != null).length,
    [picked, sidecars],
  );

  async function onJson(list: FileList | null) {
    const m = new Map<string, Sidecar>();
    for (const f of list ?? []) {
      const s = parseSidecar(await f.text());
      if (s) m.set(sidecarKey(s.title), s);
    }
    setSidecars(m);
  }

  function build(useCity: boolean): Photo[] {
    return picked.map(({ photo, filename }) => {
      const s = filename ? sidecars.get(sidecarKey(filename)) : undefined;
      if (s?.lat != null) return { ...photo, lat: s.lat, lon: s.lon, takenAt: photo.takenAt ?? s.takenAt };
      return useCity && city ? { ...photo, lat: city.lat, lon: city.lon } : photo;
    });
  }

  return (
    <div className="rounded-xl bg-white p-4 shadow ring-1 ring-black/5">
      <p className="font-medium">
        {picked.length} photos{times.length ? `, ${fmtDate(Math.min(...times))} – ${fmtDate(Math.max(...times))}` : ""}
      </p>
      {(failed > 0 || skippedVideos > 0) && (
        <p className="text-foreground/60">
          {failed > 0 && `${failed} couldn't be downloaded. `}
          {skippedVideos > 0 && `${skippedVideos} ${skippedVideos === 1 ? "video" : "videos"} skipped.`}
        </p>
      )}
      <label className="mt-3 block">
        <span className="font-medium">Where was this trip?</span>
        <input
          list="city-list"
          value={place}
          onChange={(e) => setPlace(e.target.value)}
          placeholder="Start typing a city, e.g. Kyoto"
          className="mt-1 w-full rounded-lg border border-foreground/20 p-2"
        />
        <datalist id="city-list">
          {CITIES.map((c) => (
            <option key={cityLabel(c)} value={cityLabel(c)} />
          ))}
        </datalist>
      </label>
      {place && !city && <p className="mt-1 text-foreground/60">Pick a city from the list, or the nearest one.</p>}

      <details className="mt-3">
        <summary className="cursor-pointer text-foreground/70">Have Google Takeout files? Use exact locations</summary>
        <p className="mt-1 text-foreground/60">
          Select the .json files from your Takeout export. Photos with a matching file get their exact location instead of
          the city above.
        </p>
        <input type="file" accept=".json,application/json" multiple onChange={(e) => onJson(e.target.files)} className="mt-2 text-xs" />
        {sidecars.size > 0 && (
          <p className="mt-1">
            Exact location found for {fromTakeout} of {picked.length} photos.
          </p>
        )}
      </details>

      <div className="mt-4 flex flex-wrap gap-3">
        <button
          disabled={!city && fromTakeout === 0}
          onClick={() => onDone(build(true))}
          className="rounded-full bg-accent px-5 py-2 font-medium text-white disabled:opacity-50"
        >
          Add to my trips
        </button>
        <button onClick={() => onDone(build(false))} className="underline">
          Skip, add without a place
        </button>
        <button onClick={onCancel} className="text-foreground/60 underline">
          Cancel
        </button>
      </div>
    </div>
  );
}
