"use client";
import Link from "next/link";
import { useMemo, useState } from "react";
import { PostcardCard } from "@/components/Postcard";
import { useStore } from "@/lib/store";

export default function TripsPage() {
  const { ready, trips, photos, loadDemo } = useStore();
  const [year, setYear] = useState("all");
  const [country, setCountry] = useState("all");

  const years = useMemo(
    () => [...new Set(trips.filter((t) => t.start != null).map((t) => new Date(t.start!).getUTCFullYear()))].sort((a, b) => b - a),
    [trips],
  );
  const countries = useMemo(() => [...new Set(trips.map((t) => t.country))].sort(), [trips]);
  const shown = trips.filter(
    (t) =>
      (year === "all" || (t.start != null && String(new Date(t.start).getUTCFullYear()) === year)) &&
      (country === "all" || t.country === country),
  );

  if (!ready) return <p className="pt-10 text-foreground/60">Loading…</p>;
  if (!trips.length)
    return (
      <div className="flex flex-col items-center gap-4 pt-16 text-center">
        <p className="text-lg font-medium">No trips yet</p>
        <p className="text-sm text-foreground/60">Add your photos, or look around with demo trips.</p>
        <div className="flex gap-3">
          <Link href="/import" className="rounded-full bg-accent px-5 py-2 text-white">
            Add photos
          </Link>
          <button onClick={loadDemo} className="rounded-full border border-foreground/20 px-5 py-2">
            Load demo
          </button>
        </div>
      </div>
    );

  const sel = "rounded-full border border-foreground/20 bg-white px-3 py-1.5 text-sm";
  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <h1 className="mr-auto text-2xl font-bold">
          Your trips <span className="text-base font-normal text-foreground/50">({shown.length})</span>
        </h1>
        <select aria-label="Filter by year" value={year} onChange={(e) => setYear(e.target.value)} className={sel}>
          <option value="all">All years</option>
          {years.map((y) => (
            <option key={y}>{y}</option>
          ))}
        </select>
        <select aria-label="Filter by country" value={country} onChange={(e) => setCountry(e.target.value)} className={sel}>
          <option value="all">All countries</option>
          {countries.map((c) => (
            <option key={c}>{c}</option>
          ))}
        </select>
      </div>
      {shown.length === 0 ? (
        <p className="pt-8 text-center text-foreground/60">No trips match those filters.</p>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {shown.map((t) => (
            <PostcardCard key={t.id} trip={t} photos={photos} />
          ))}
        </div>
      )}
    </div>
  );
}
