import exifr from "exifr";
import { parseSidecar, sidecarKey, type Sidecar } from "./takeout";
import type { Photo } from "./types";

const MAX_SIDE = 640;

export async function thumbnail(blob: Blob): Promise<string> {
  const bmp = await createImageBitmap(blob, { imageOrientation: "from-image" });
  const scale = Math.min(1, MAX_SIDE / Math.max(bmp.width, bmp.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bmp.width * scale);
  canvas.height = Math.round(bmp.height * scale);
  canvas.getContext("2d")!.drawImage(bmp, 0, 0, canvas.width, canvas.height);
  bmp.close();
  return canvas.toDataURL("image/jpeg", 0.8);
}

export interface ImportResult {
  photos: Photo[];
  failed: string[];
  noGps: number;
  noDate: number;
  /** photos whose location or date came from a Google Takeout JSON file */
  fromTakeout: number;
}

export const isSidecarFile = (f: File) => f.name.toLowerCase().endsWith(".json");

async function readSidecars(files: File[]): Promise<Map<string, Sidecar>> {
  const map = new Map<string, Sidecar>();
  for (const f of files) {
    const s = parseSidecar(await f.text());
    if (s) map.set(sidecarKey(s.title), s);
  }
  return map;
}

/**
 * Read GPS + date from EXIF in the browser; nothing leaves the device.
 * Google Takeout JSON files in the same selection fill in location/date that EXIF lacks.
 */
export async function importFiles(files: File[], onProgress?: (done: number) => void): Promise<ImportResult> {
  const sidecars = await readSidecars(files.filter(isSidecarFile));
  const images = files.filter((f) => !isSidecarFile(f));
  const photos: Photo[] = [];
  const failed: string[] = [];
  let noGps = 0;
  let noDate = 0;
  let fromTakeout = 0;
  let done = 0;
  for (const file of images) {
    try {
      // No `pick`: latitude/longitude are derived from raw GPS tags that `pick` would filter out.
      const meta = await exifr
        .parse(file, { tiff: true, exif: true, gps: true, xmp: false, icc: false, iptc: false, jfif: false })
        .catch(() => undefined);
      const date: Date | undefined = meta?.DateTimeOriginal ?? meta?.CreateDate;
      let takenAt = date instanceof Date && !isNaN(+date) ? +date : undefined;
      let lat = typeof meta?.latitude === "number" ? meta.latitude : undefined;
      let lon = typeof meta?.longitude === "number" ? meta.longitude : undefined;
      const side = sidecars.get(sidecarKey(file.name));
      if (side && ((lat == null && side.lat != null) || (takenAt == null && side.takenAt != null))) {
        fromTakeout++;
        if (lat == null && side.lat != null) [lat, lon] = [side.lat, side.lon];
        takenAt ??= side.takenAt;
      }
      if (lat == null) noGps++;
      if (takenAt == null) noDate++;
      photos.push({
        id: `up-${file.name}-${file.size}-${file.lastModified}`,
        takenAt,
        lat,
        lon,
        src: await thumbnail(file),
      });
    } catch {
      failed.push(file.name);
    }
    onProgress?.(++done);
  }
  return { photos, failed, noGps, noDate, fromTakeout };
}
