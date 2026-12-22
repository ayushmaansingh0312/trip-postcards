"use client";
import Link from "next/link";
import { useRef, useState } from "react";
import GooglePhotosImport from "@/components/GooglePhotosImport";
import { importFiles, isSidecarFile, type ImportResult } from "@/lib/import";
import { useStore } from "@/lib/store";

export default function ImportPage() {
  const { addPhotos } = useStore();
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState<{ done: number; total: number } | null>(null);
  const [result, setResult] = useState<ImportResult | null>(null);

  async function onFiles(list: FileList | null) {
    const files = [...(list ?? [])].filter(
      (f) => f.type.startsWith("image/") || /\.(jpe?g|heic|png)$/i.test(f.name) || isSidecarFile(f),
    );
    const total = files.filter((f) => !isSidecarFile(f)).length;
    if (!total) return;
    setResult(null);
    setBusy({ done: 0, total });
    const r = await importFiles(files, (done) => setBusy({ done, total }));
    if (r.photos.length) addPhotos(r.photos);
    setResult(r);
    setBusy(null);
  }

  return (
    <div className="mx-auto max-w-md pt-6">
      <h1 className="text-2xl font-bold">Add your photos</h1>
      <p className="mt-2 text-sm text-foreground/70">
        We read the date and GPS location stored in each photo, right here in your browser. Nothing is uploaded.
      </p>
      <input
        ref={input}
        type="file"
        accept="image/*,.json,application/json"
        multiple
        hidden
        onChange={(e) => onFiles(e.target.files)}
      />
      <button
        onClick={() => input.current?.click()}
        disabled={!!busy}
        className="mt-5 w-full rounded-2xl border-2 border-dashed border-foreground/25 p-10 text-center hover:bg-foreground/5 disabled:opacity-60"
      >
        {busy ? `Reading ${busy.done} / ${busy.total}…` : "Choose photos from your device"}
      </button>
      <p className="mt-2 text-xs text-foreground/60">
        Tip: photos shared via some apps strip location. Originals from your camera roll work best. From a Google
        Takeout export? Select the photos together with their .json files to recover locations.
      </p>
      <p className="mt-3 rounded-xl bg-foreground/5 p-3 text-xs text-foreground/70">
        No photos handy?{" "}
        <a href="/samples/trip-postcards-sample-photos.zip" download className="font-medium text-accent underline">
          Download sample photos
        </a>{" "}
        (0.3 MB): 3 trips with real GPS and dates, plus tricky cases. Unzip, then choose them above.
      </p>

      {result && (
        <div className="mt-5 rounded-xl bg-white p-4 text-sm shadow ring-1 ring-black/5">
          <p className="font-medium">
            Imported {result.photos.length} {result.photos.length === 1 ? "photo" : "photos"}
          </p>
          {result.noGps > 0 && <p className="mt-1 text-foreground/70">{result.noGps} had no location, so they may land in “Unplaced photos”.</p>}
          {result.noDate > 0 && <p className="mt-1 text-foreground/70">{result.noDate} had no date.</p>}
          {result.fromTakeout > 0 && (
            <p className="mt-1 text-foreground/70">{result.fromTakeout} got their location or date from Takeout files.</p>
          )}
          {result.failed.length > 0 && <p className="mt-1 text-red-700">Couldn&apos;t read: {result.failed.join(", ")}</p>}
          {result.photos.length > 0 && (
            <Link href="/trips" className="mt-3 inline-block rounded-full bg-accent px-5 py-2 text-white">
              See my trips
            </Link>
          )}
        </div>
      )}

      <div className="my-8 flex items-center gap-3 text-xs uppercase tracking-wide text-foreground/40">
        <span className="h-px flex-1 bg-foreground/15" />
        or
        <span className="h-px flex-1 bg-foreground/15" />
      </div>
      <GooglePhotosImport />
    </div>
  );
}
