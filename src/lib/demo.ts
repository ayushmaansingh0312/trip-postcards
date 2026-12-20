import { groupPhotos } from "./grouping";
import type { Photo } from "./types";

const D = 86_400_000;

// [city label, lat, lon, start y-m-d, days, photo count, hue]
const DEMO: [string, number, number, string, number, number, number][] = [
  ["Lisbon", 38.72, -9.14, "2025-09-12", 5, 9, 28],
  ["Kyoto", 35.01, 135.77, "2025-04-02", 7, 12, 340],
  ["Reykjavik", 64.15, -21.94, "2025-02-10", 4, 8, 200],
  ["New York", 40.71, -74.01, "2024-11-21", 5, 10, 220],
  ["Marrakech", 31.63, -8.0, "2024-10-03", 4, 8, 20],
  ["Bali", -8.65, 115.22, "2024-07-14", 9, 14, 150],
  ["Rome", 41.9, 12.5, "2024-05-18", 6, 11, 35],
  ["Cape Town", -33.92, 18.42, "2023-12-26", 8, 12, 180],
  ["Sydney", -33.87, 151.21, "2023-03-04", 6, 9, 195],
];

/** Self-generated gradient art: no licensing issues, no network, tiny. */
function art(label: string, hue: number, n: number): string {
  const h2 = (hue + 40 + n * 17) % 360;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 300"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="hsl(${hue},75%,62%)"/><stop offset="1" stop-color="hsl(${h2},70%,38%)"/></linearGradient></defs><rect width="400" height="300" fill="url(#g)"/><circle cx="${80 + ((n * 53) % 240)}" cy="${70 + ((n * 31) % 60)}" r="${28 + (n % 4) * 8}" fill="rgba(255,255,255,.35)"/><path d="M0 300 L${60 + n * 20} ${180 - (n % 3) * 20} L${180 + n * 9} 300Z M120 300 L${260 - n * 7} ${150 + (n % 4) * 12} L400 300Z" fill="rgba(0,0,0,.22)"/><text x="16" y="284" font-family="sans-serif" font-size="20" fill="white" opacity=".85">${label}</text></svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

export function demoPhotos(): Photo[] {
  const out: Photo[] = [];
  DEMO.forEach(([label, lat, lon, start, days, count, hue], ti) => {
    const t0 = Date.parse(start);
    for (let i = 0; i < count; i++) {
      out.push({
        id: `demo-${ti}-${i}`,
        takenAt: t0 + Math.floor((i / count) * days) * D + (9 + (i % 8)) * 3_600_000,
        lat: lat + ((i * 7) % 10) * 0.004,
        lon: lon + ((i * 3) % 10) * 0.004,
        src: art(label, hue, i),
      });
    }
  });
  return out;
}

export const demoTrips = () => groupPhotos(demoPhotos());
