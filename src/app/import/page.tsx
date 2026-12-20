"use client";
import Link from "next/link";
import { useRef, useState } from "react";
import { importFiles, type ImportResult } from "@/lib/import";
import { useStore } from "@/lib/store";

export default function ImportPage() {
  const { addPhotos } = useStore();
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState<{ done: number; total: number } | null>(null);
  const [result, setResult] = useState<ImportResult | null>(null);

  async function onFiles(list: FileList | null) {
    const files = [...(list ?? [])].filter((f) => f.type.startsWith("image/") || /\.(jpe?g|heic|png)$/i.test(f.name));
    if (!files.length) return;
    setResult(null);
    setBusy({ done: 0, total: files.length });
    const r = await importFiles(files, (done) => setBusy({ done, total: files.length }));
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
      <input ref={input} type="file" accept="image/*" multiple hidden onChange={(e) => onFiles(e.target.files)} />
      <button
        onClick={() => input.current?.click()}
        disabled={!!busy}
        className="mt-5 w-full rounded-2xl border-2 border-dashed border-foreground/25 p-10 text-center hover:bg-foreground/5 disabled:opacity-60"
      >
        {busy ? `Reading ${busy.done} / ${busy.total}…` : "Choose photos from your device"}
      </button>
      <p className="mt-2 text-xs text-foreground/60">
        Tip: photos shared via some apps strip location. Originals from your camera roll work best.
      </p>

      {result && (
        <div className="mt-5 rounded-xl bg-white p-4 text-sm shadow ring-1 ring-black/5">
          <p className="font-medium">Imported {result.photos.length} photos</p>
          {result.noGps > 0 && <p className="mt-1 text-foreground/70">{result.noGps} had no location, so they may land in “Unplaced photos”.</p>}
          {result.noDate > 0 && <p className="mt-1 text-foreground/70">{result.noDate} had no date.</p>}
          {result.failed.length > 0 && <p className="mt-1 text-red-700">Couldn&apos;t read: {result.failed.join(", ")}</p>}
          {result.photos.length > 0 && (
            <Link href="/trips" className="mt-3 inline-block rounded-full bg-accent px-5 py-2 text-white">
              See my trips
            </Link>
          )}
        </div>
      )}
    </div>
  );
}
