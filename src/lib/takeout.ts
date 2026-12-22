/**
 * Google Takeout writes a JSON "sidecar" next to each photo (e.g. IMG_1.jpg.json or
 * IMG_1.jpg.supplemental-metadata.json) holding the location Google Photos knows about.
 */
export interface Sidecar {
  title: string;
  takenAt?: number;
  lat?: number;
  lon?: number;
}

interface Geo {
  latitude?: number;
  longitude?: number;
}

const usable = (g?: Geo) =>
  g && typeof g.latitude === "number" && typeof g.longitude === "number" && !(g.latitude === 0 && g.longitude === 0);

export function parseSidecar(text: string): Sidecar | null {
  let j: { title?: unknown; photoTakenTime?: { timestamp?: unknown }; geoData?: Geo; geoDataExif?: Geo };
  try {
    j = JSON.parse(text);
  } catch {
    return null;
  }
  if (typeof j?.title !== "string") return null;
  // Takeout writes 0,0 when there is no location.
  const geo = usable(j.geoData) ? j.geoData : usable(j.geoDataExif) ? j.geoDataExif : undefined;
  const ts = Number(j.photoTakenTime?.timestamp);
  return {
    title: j.title,
    takenAt: Number.isFinite(ts) && ts > 0 ? ts * 1000 : undefined,
    lat: geo?.latitude,
    lon: geo?.longitude,
  };
}

/** Lookup key: Takeout titles and file names can differ in case. */
export const sidecarKey = (name: string) => name.toLowerCase();
