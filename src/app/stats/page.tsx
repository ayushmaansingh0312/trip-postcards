"use client";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useMemo } from "react";
import { computeStats } from "@/lib/stats";
import { useStore } from "@/lib/store";

const TripMap = dynamic(() => import("@/components/TripMap"), {
  ssr: false,
  loading: () => <div className="h-72 rounded-xl bg-foreground/10" />,
});

function Tile({ label, value, sub }: { label: string; value: string | number; sub?: string }) {
  return (
    <div className="rounded-2xl bg-white p-4 shadow ring-1 ring-black/5">
      <div className="text-xs uppercase tracking-wide text-foreground/50">{label}</div>
      <div className="mt-1 text-3xl font-bold">{value}</div>
      {sub && <div className="text-xs text-foreground/60">{sub}</div>}
    </div>
  );
}

export default function StatsPage() {
  const { ready, trips } = useStore();
  const s = useMemo(() => computeStats(trips), [trips]);
  const pins = trips.filter((t) => t.lat != null && t.lon != null).map((t) => ({ lat: t.lat!, lon: t.lon! }));

  if (!ready) return <p className="pt-10 text-foreground/60">Loading…</p>;
  if (!s.trips)
    return (
      <div className="pt-16 text-center">
        <p className="font-medium">No stats yet</p>
        <p className="text-sm text-foreground/60">Stats need at least one trip with a location.</p>
        <Link href="/import" className="mt-3 inline-block underline">
          Add photos
        </Link>
      </div>
    );

  const max = Math.max(...s.byYear.map((y) => y.count), 1);
  return (
    <div>
      <h1 className="mb-4 text-2xl font-bold">Your travel life</h1>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Tile label="Trips" value={s.trips} />
        <Tile label="Countries" value={s.countries.length} />
        <Tile label="Cities" value={s.cities.length} />
        <Tile label="Days away" value={s.daysAway} />
        <Tile label="Km travelled" value={s.km.toLocaleString()} sub="between trips, as the crow flies" />
        {s.mostVisited && <Tile label="Most visited" value={s.mostVisited.name} sub={`${s.mostVisited.count} ${s.mostVisited.count === 1 ? "trip" : "trips"}`} />}
        {s.longest && <Tile label="Longest trip" value={`${s.longest.days} days`} sub={s.longest.name} />}
        {s.busiestYear && <Tile label="Busiest year" value={s.busiestYear.year} sub={`${s.busiestYear.count} trips`} />}
      </div>

      <h2 className="mb-2 mt-8 font-semibold">Where you&apos;ve been</h2>
      <TripMap pins={pins} zoom={2} className="h-72" />

      <h2 className="mb-2 mt-8 font-semibold">Trips by year</h2>
      <div className="flex items-end gap-3 rounded-2xl bg-white p-4 shadow ring-1 ring-black/5" role="img" aria-label="Trips per year">
        {s.byYear.map((y) => (
          <div key={y.year} className="flex flex-1 flex-col items-center gap-1">
            <span className="text-xs">{y.count}</span>
            <div className="w-full rounded-t bg-accent" style={{ height: `${(y.count / max) * 100}px` }} />
            <span className="text-xs text-foreground/60">{y.year}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
