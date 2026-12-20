"use client";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { toBlob } from "html-to-image";
import { Suspense, useState } from "react";
import { PostcardFace, dateRange, fmtDate } from "@/components/Postcard";
import { useStore } from "@/lib/store";

const TripMap = dynamic(() => import("@/components/TripMap"), {
  ssr: false,
  loading: () => <div className="h-48 rounded-xl bg-foreground/10" />,
});

function TripView() {
  const { id } = useParams<{ id: string }>();
  const { ready, trips, photos, rename, merge, split } = useStore();
  const router = useRouter();
  const trip = trips.find((t) => t.id === decodeURIComponent(id));
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState("");
  const [exporting, setExporting] = useState(false);

  async function exportPng(share: boolean) {
    const node = document.getElementById("postcard");
    if (!node || !trip) return;
    setExporting(true);
    try {
      const blob = await toBlob(node, { pixelRatio: 2, cacheBust: true });
      if (!blob) throw new Error("render failed");
      const file = new File([blob], `${trip.name}-postcard.png`, { type: "image/png" });
      if (share && navigator.canShare?.({ files: [file] })) {
        await navigator.share({ files: [file], title: `${trip.name} postcard` });
      } else {
        const a = document.createElement("a");
        a.href = URL.createObjectURL(blob);
        a.download = file.name;
        a.click();
        URL.revokeObjectURL(a.href);
      }
    } catch {
      alert("Couldn't create the image. Please try again.");
    } finally {
      setExporting(false);
    }
  }

  const others = trips.filter((t) => t.id !== trip?.id);

  if (!ready) return <p className="pt-10 text-foreground/60">Loading…</p>;
  if (!trip)
    return (
      <div className="pt-16 text-center">
        <p className="font-medium">Trip not found</p>
        <Link href="/trips" className="text-sm underline">
          Back to trips
        </Link>
      </div>
    );

  return (
    <div className="mx-auto max-w-md">
      <Link href="/trips" className="text-sm text-foreground/60 hover:text-accent">
        ← All trips
      </Link>
      <div className="mt-3">
        <PostcardFace trip={trip} photos={photos} id="postcard" />
      </div>
      {trip.lat != null && trip.lon != null ? (
        <div className="mt-4">
          <TripMap pins={[{ lat: trip.lat, lon: trip.lon }]} />
        </div>
      ) : (
        <p className="mt-4 rounded-xl bg-foreground/5 p-3 text-sm text-foreground/60">
          No location data in these photos, so there&apos;s no map.
        </p>
      )}
      <div className="mt-4 flex gap-2">
        {editing ? (
          <>
            <input
              aria-label="Trip name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="flex-1 rounded-full border border-foreground/20 px-4 py-2 text-sm"
            />
            <button
              onClick={() => {
                rename(trip.id, name);
                setEditing(false);
              }}
              className="rounded-full bg-accent px-4 py-2 text-sm text-white"
            >
              Save
            </button>
          </>
        ) : (
          <button
            onClick={() => {
              setName(trip.name);
              setEditing(true);
            }}
            className="rounded-full border border-foreground/20 px-4 py-2 text-sm"
          >
            Rename
          </button>
        )}
      </div>
      <div className="mt-2 flex gap-2">
        <button disabled={exporting} onClick={() => exportPng(false)} className="flex-1 rounded-full bg-foreground px-4 py-2 text-sm text-background disabled:opacity-60">
          {exporting ? "Rendering…" : "Download image"}
        </button>
        <button disabled={exporting} onClick={() => exportPng(true)} className="flex-1 rounded-full border border-foreground/20 px-4 py-2 text-sm disabled:opacity-60">
          Share
        </button>
      </div>

      <details className="mt-6 rounded-xl bg-white p-3 text-sm shadow ring-1 ring-black/5">
        <summary className="cursor-pointer font-medium">Fix this trip</summary>
        <div className="mt-3 space-y-3">
          {others.length > 0 && (
            <label className="block">
              <span className="text-foreground/70">Merge with another trip</span>
              <select
                className="mt-1 w-full rounded-lg border border-foreground/20 bg-white p-2"
                defaultValue=""
                onChange={(e) => {
                  if (!e.target.value) return;
                  merge(trip.id, e.target.value);
                  router.push("/trips");
                }}
              >
                <option value="">Choose…</option>
                {others.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name} · {dateRange(t)}
                  </option>
                ))}
              </select>
            </label>
          )}
          {trip.photoIds.length > 1 ? (
            <label className="block">
              <span className="text-foreground/70">Split after photo…</span>
              <select
                className="mt-1 w-full rounded-lg border border-foreground/20 bg-white p-2"
                defaultValue=""
                onChange={(e) => {
                  if (!e.target.value) return;
                  split(trip.id, Number(e.target.value));
                  router.push("/trips");
                }}
              >
                <option value="">Choose…</option>
                {trip.photoIds.slice(0, -1).map((pid, i) => (
                  <option key={pid} value={i + 1}>
                    #{i + 1} ({fmtDate(photos.get(pid)?.takenAt)})
                  </option>
                ))}
              </select>
            </label>
          ) : (
            <p className="text-foreground/60">Only one photo, so there&apos;s nothing to split.</p>
          )}
        </div>
      </details>
    </div>
  );
}

export default function TripPage() {
  return (
    <Suspense fallback={<p className="pt-10 text-foreground/60">Loading…</p>}>
      <TripView />
    </Suspense>
  );
}
