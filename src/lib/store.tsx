"use client";
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { del, get, set } from "idb-keyval";
import { demoPhotos } from "./demo";
import { addToTrips, groupPhotos, mergeTrips, renameTrip, sortTrips, splitTrip } from "./grouping";
import type { Photo, Trip } from "./types";

interface Saved {
  photos: Photo[];
  trips: Trip[];
  mode: "demo" | "upload";
}

interface Ctx {
  ready: boolean;
  mode?: "demo" | "upload";
  trips: Trip[];
  photos: Map<string, Photo>;
  loadDemo: () => void;
  addPhotos: (p: Photo[]) => void;
  rename: (id: string, name: string) => void;
  merge: (a: string, b: string) => void;
  split: (id: string, at: number) => void;
  reset: () => void;
}

const StoreCtx = createContext<Ctx | null>(null);
const KEY = "trip-postcards-v1";

export function StoreProvider({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(false);
  const [state, setState] = useState<Saved>({ photos: [], trips: [], mode: "demo" });
  const [hasData, setHasData] = useState(false);

  useEffect(() => {
    get<Saved>(KEY)
      .then((s) => {
        if (s?.trips?.length) {
          setState(s);
          setHasData(true);
        }
      })
      .catch(() => {})
      .finally(() => setReady(true));
  }, []);

  const commit = useCallback((s: Saved) => {
    setState(s);
    setHasData(s.photos.length > 0);
    set(KEY, s).catch(() => {});
  }, []);

  const photos = useMemo(() => new Map(state.photos.map((p) => [p.id, p])), [state.photos]);

  const value: Ctx = {
    ready,
    mode: hasData ? state.mode : undefined,
    trips: state.trips,
    photos,
    loadDemo: () => {
      const p = demoPhotos();
      commit({ photos: p, trips: groupPhotos(p), mode: "demo" });
    },
    addPhotos: (np) => {
      // Uploading replaces demo data. Otherwise add to existing trips so the user's edits survive.
      if (state.mode === "demo" || !state.photos.length) {
        commit({ photos: np, trips: groupPhotos(np), mode: "upload" });
        return;
      }
      const all = [...new Map([...state.photos, ...np].map((p) => [p.id, p])).values()];
      const byId = new Map(all.map((p) => [p.id, p]));
      commit({ photos: all, trips: addToTrips(state.trips, np, byId), mode: "upload" });
    },
    rename: (id, name) =>
      commit({ ...state, trips: state.trips.map((t) => (t.id === id ? renameTrip(t, name) : t)) }),
    merge: (a, b) => {
      const ta = state.trips.find((t) => t.id === a);
      const tb = state.trips.find((t) => t.id === b);
      if (!ta || !tb || a === b) return;
      const [first, second] = (ta.start ?? 0) <= (tb.start ?? 0) ? [ta, tb] : [tb, ta];
      const m = mergeTrips(first, second, photos);
      commit({ ...state, trips: sortTrips([...state.trips.filter((t) => t.id !== a && t.id !== b), m]) });
    },
    split: (id, at) => {
      const t = state.trips.find((x) => x.id === id);
      const parts = t && splitTrip(t, at, photos);
      if (!parts) return;
      commit({ ...state, trips: sortTrips([...state.trips.filter((x) => x.id !== id), ...parts]) });
    },
    reset: () => {
      setState({ photos: [], trips: [], mode: "demo" });
      setHasData(false);
      del(KEY).catch(() => {});
    },
  };

  return <StoreCtx.Provider value={value}>{children}</StoreCtx.Provider>;
}

export function useStore(): Ctx {
  const c = useContext(StoreCtx);
  if (!c) throw new Error("useStore outside StoreProvider");
  return c;
}
