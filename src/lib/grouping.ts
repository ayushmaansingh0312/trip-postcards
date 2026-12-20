import { nearestCity } from "./cities";
import { haversineKm } from "./geo";
import type { Photo, Trip } from "./types";

export const MAX_GAP_DAYS = 3;
export const MAX_RADIUS_KM = 50;
const DAY = 86_400_000;

const hasGps = (p: Photo) => p.lat != null && p.lon != null;

function centroid(ps: Photo[]): { lat?: number; lon?: number } {
  const g = ps.filter(hasGps);
  if (!g.length) return {};
  return {
    lat: g.reduce((s, p) => s + p.lat!, 0) / g.length,
    lon: g.reduce((s, p) => s + p.lon!, 0) / g.length,
  };
}

/** Build a Trip from a set of photos, naming it after the nearest city. */
export function buildTrip(photos: Photo[], opts: { unplaced?: boolean; name?: string } = {}): Trip {
  const sorted = [...photos].sort((a, b) => (a.takenAt ?? Infinity) - (b.takenAt ?? Infinity));
  const times = sorted.map((p) => p.takenAt).filter((t): t is number => t != null);
  const start = times.length ? Math.min(...times) : undefined;
  const end = times.length ? Math.max(...times) : undefined;
  const { lat, lon } = centroid(sorted);
  let name = opts.name ?? "Unplaced photos";
  let country = "Unknown";
  if (lat != null && lon != null) {
    const { city } = nearestCity(lat, lon);
    name = opts.name ?? city.name;
    country = city.country;
  }
  return {
    id: `trip-${sorted[0].id}`,
    name,
    country,
    start,
    end,
    days: start != null && end != null ? Math.floor((end - start) / DAY) + 1 : 1,
    lat,
    lon,
    photoIds: sorted.map((p) => p.id),
    coverId: sorted[0].id,
    unplaced: opts.unplaced,
  };
}

/**
 * Cluster photos into trips: a new trip starts when the time gap exceeds 3 days or the photo
 * is more than 50 km from the running trip centroid.
 * Photos without GPS join a dated trip they fall within (±3 days); otherwise they go to "Unplaced".
 */
export function groupPhotos(photos: Photo[]): Trip[] {
  const located = photos.filter(hasGps);
  const noGps = photos.filter((p) => !hasGps(p));

  const dated = located.filter((p) => p.takenAt != null).sort((a, b) => a.takenAt! - b.takenAt!);
  const undated = located.filter((p) => p.takenAt == null);

  const clusters: Photo[][] = [];
  let cur: Photo[] = [];
  for (const p of dated) {
    if (cur.length) {
      const last = cur[cur.length - 1];
      const c = centroid(cur);
      const gap = (p.takenAt! - last.takenAt!) / DAY;
      const dist = haversineKm(c.lat!, c.lon!, p.lat!, p.lon!);
      if (gap > MAX_GAP_DAYS || dist > MAX_RADIUS_KM) {
        clusters.push(cur);
        cur = [];
      }
    }
    cur.push(p);
  }
  if (cur.length) clusters.push(cur);

  // Located but undated: cluster by place only.
  const places: Photo[][] = [];
  for (const p of undated) {
    const home = places.find((g) => {
      const c = centroid(g);
      return haversineKm(c.lat!, c.lon!, p.lat!, p.lon!) <= MAX_RADIUS_KM;
    });
    if (home) home.push(p);
    else places.push([p]);
  }

  const leftovers: Photo[] = [];
  for (const p of noGps) {
    const host =
      p.takenAt == null
        ? undefined
        : clusters.find((g) => {
            const t = g.map((x) => x.takenAt!);
            return p.takenAt! >= Math.min(...t) - MAX_GAP_DAYS * DAY && p.takenAt! <= Math.max(...t) + MAX_GAP_DAYS * DAY;
          });
    if (host) host.push(p);
    else leftovers.push(p);
  }

  const trips = [...clusters, ...places].map((g) => buildTrip(g));
  if (leftovers.length) trips.push(buildTrip(leftovers, { unplaced: true }));
  return sortTrips(trips);
}

/** Newest first; undated trips last. */
export function sortTrips(trips: Trip[]): Trip[] {
  return [...trips].sort((a, b) => (b.start ?? -Infinity) - (a.start ?? -Infinity));
}

export function renameTrip(trip: Trip, name: string): Trip {
  return { ...trip, name: name.trim() || trip.name };
}

export function mergeTrips(a: Trip, b: Trip, photos: Map<string, Photo>): Trip {
  const ps = [...a.photoIds, ...b.photoIds].map((id) => photos.get(id)!).filter(Boolean);
  const t = buildTrip(ps, { unplaced: a.unplaced && b.unplaced });
  // Keep the earlier trip's name: the user probably named it deliberately.
  return { ...t, name: a.name, country: a.country };
}

/** Split a trip at photo index (photos [0,at) and [at,end)). */
export function splitTrip(trip: Trip, at: number, photos: Map<string, Photo>): [Trip, Trip] | null {
  if (at <= 0 || at >= trip.photoIds.length) return null;
  const get = (ids: string[]) => ids.map((id) => photos.get(id)!).filter(Boolean);
  return [
    buildTrip(get(trip.photoIds.slice(0, at)), { unplaced: trip.unplaced }),
    buildTrip(get(trip.photoIds.slice(at)), { unplaced: trip.unplaced }),
  ];
}

export function caption(trip: Trip): string {
  if (trip.unplaced) return `${trip.photoIds.length} photos waiting for a place.`;
  const where = trip.country === "Unknown" ? trip.name : `${trip.name}, ${trip.country}`;
  if (trip.photoIds.length === 1) return `One moment in ${where}.`;
  return trip.days <= 1
    ? `A day in ${where}.`
    : `${trip.days} days in ${where}, ${trip.photoIds.length} photos kept.`;
}
