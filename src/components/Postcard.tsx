import Link from "next/link";
import { caption } from "@/lib/grouping";
import type { Photo, Trip } from "@/lib/types";

export const fmtDate = (t?: number) =>
  t == null
    ? "Undated"
    : new Date(t).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });

export function dateRange(t: Trip): string {
  if (t.start == null) return "Undated";
  return t.days <= 1 ? fmtDate(t.start) : `${fmtDate(t.start)} – ${fmtDate(t.end)}`;
}

export function PostcardCard({ trip, photos }: { trip: Trip; photos: Map<string, Photo> }) {
  const cover = photos.get(trip.coverId);
  return (
    <Link
      href={`/trips/${trip.id}`}
      className="group block overflow-hidden rounded-xl bg-white shadow-md ring-1 ring-black/5 transition hover:-translate-y-0.5 hover:shadow-lg"
    >
      <div className="aspect-[4/3] overflow-hidden bg-foreground/10">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {cover && <img src={cover.src} alt={`${trip.name} cover`} className="h-full w-full object-cover transition group-hover:scale-105" />}
      </div>
      <div className="p-3">
        <div className="font-semibold">{trip.name}</div>
        <div className="text-xs text-foreground/60">
          {trip.country} · {dateRange(trip)}
        </div>
        <div className="mt-1 text-xs text-foreground/60">
          {trip.days} {trip.days === 1 ? "day" : "days"} · {trip.photoIds.length} {trip.photoIds.length === 1 ? "photo" : "photos"}
        </div>
      </div>
    </Link>
  );
}

/** The exportable postcard (plain markup, no external images, so html-to-image works). */
export function PostcardFace({ trip, photos, id }: { trip: Trip; photos: Map<string, Photo>; id?: string }) {
  const cover = photos.get(trip.coverId);
  const shots = trip.photoIds
    .filter((p) => p !== trip.coverId)
    .slice(0, 3)
    .map((p) => photos.get(p))
    .filter(Boolean) as Photo[];
  return (
    <div id={id} className="overflow-hidden rounded-2xl bg-white p-3 shadow-xl ring-1 ring-black/5">
      <div className="relative aspect-[4/3] overflow-hidden rounded-xl bg-foreground/10">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {cover && <img src={cover.src} alt="" className="h-full w-full object-cover" />}
        <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/70 to-transparent p-4 text-white">
          <div className="text-xs uppercase tracking-widest opacity-80">Greetings from</div>
          <div className="text-3xl font-bold">{trip.name}</div>
        </div>
      </div>
      {shots.length > 0 && (
        <div className="mt-2 grid grid-cols-3 gap-2">
          {shots.map((p) => (
            // eslint-disable-next-line @next/next/no-img-element
            <img key={p.id} src={p.src} alt="" className="aspect-square rounded-lg object-cover" />
          ))}
        </div>
      )}
      <div className="px-1 pb-1 pt-3">
        <div className="text-sm font-medium">
          {trip.country} · {dateRange(trip)}
        </div>
        <div className="text-sm text-foreground/60">{caption(trip)}</div>
      </div>
    </div>
  );
}
