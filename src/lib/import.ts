import exifr from "exifr";
import type { Photo } from "./types";

const MAX_SIDE = 640;

async function thumbnail(file: File): Promise<string> {
  const bmp = await createImageBitmap(file, { imageOrientation: "from-image" });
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
}

/** Read GPS + date from EXIF in the browser; nothing leaves the device. */
export async function importFiles(files: File[], onProgress?: (done: number) => void): Promise<ImportResult> {
  const photos: Photo[] = [];
  const failed: string[] = [];
  let noGps = 0;
  let noDate = 0;
  let done = 0;
  for (const file of files) {
    try {
      // No `pick`: latitude/longitude are derived from raw GPS tags that `pick` would filter out.
      const meta = await exifr
        .parse(file, { tiff: true, exif: true, gps: true, xmp: false, icc: false, iptc: false, jfif: false })
        .catch(() => undefined);
      const date: Date | undefined = meta?.DateTimeOriginal ?? meta?.CreateDate;
      const takenAt = date instanceof Date && !isNaN(+date) ? +date : undefined;
      const lat = typeof meta?.latitude === "number" ? meta.latitude : undefined;
      const lon = typeof meta?.longitude === "number" ? meta.longitude : undefined;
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
  return { photos, failed, noGps, noDate };
}
