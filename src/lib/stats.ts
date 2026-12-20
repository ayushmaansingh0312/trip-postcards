import { haversineKm } from "./geo";
import type { Trip } from "./types";

export interface Stats {
  trips: number;
  countries: string[];
  cities: string[];
  daysAway: number;
  km: number;
  mostVisited?: { name: string; count: number };
  longest?: Trip;
  busiestYear?: { year: number; count: number };
  byYear: { year: number; count: number }[];
}

export function computeStats(all: Trip[]): Stats {
  const trips = all.filter((t) => !t.unplaced);
  const chrono = trips.filter((t) => t.start != null && t.lat != null).sort((a, b) => a.start! - b.start!);
  let km = 0;
  for (let i = 1; i < chrono.length; i++) {
    km += haversineKm(chrono[i - 1].lat!, chrono[i - 1].lon!, chrono[i].lat!, chrono[i].lon!);
  }
  const places = new Map<string, number>();
  trips.forEach((t) => places.set(t.name, (places.get(t.name) ?? 0) + 1));
  const top = [...places.entries()].sort((a, b) => b[1] - a[1])[0];
  const years = new Map<number, number>();
  trips.forEach((t) => {
    if (t.start != null) {
      const y = new Date(t.start).getUTCFullYear();
      years.set(y, (years.get(y) ?? 0) + 1);
    }
  });
  const byYear = [...years.entries()].map(([year, count]) => ({ year, count })).sort((a, b) => a.year - b.year);
  const busiest = [...byYear].sort((a, b) => b.count - a.count)[0];
  return {
    trips: trips.length,
    countries: [...new Set(trips.map((t) => t.country))],
    cities: [...places.keys()],
    daysAway: trips.reduce((s, t) => s + t.days, 0),
    // Straight-line distance between consecutive trips: an honest lower bound, not a route.
    km: Math.round(km),
    mostVisited: top ? { name: top[0], count: top[1] } : undefined,
    longest: [...trips].sort((a, b) => b.days - a.days)[0],
    busiestYear: busiest,
    byYear,
  };
}
