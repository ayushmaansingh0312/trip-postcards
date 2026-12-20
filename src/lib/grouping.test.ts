import { describe, expect, it } from "vitest";
import { groupPhotos } from "./grouping";
import type { Photo } from "./types";

const D = 86_400_000;
const t0 = Date.UTC(2024, 5, 1);
const ph = (id: string, day: number, lat?: number, lon?: number): Photo => ({
  id, takenAt: day < 0 ? undefined : t0 + day * D, lat, lon, src: "",
});

describe("groupPhotos", () => {
  it("keeps close photos in one trip and names it", () => {
    const trips = groupPhotos([ph("a", 0, 48.86, 2.35), ph("b", 1, 48.85, 2.3)]);
    expect(trips).toHaveLength(1);
    expect(trips[0].name).toBe("Paris");
    expect(trips[0].days).toBe(2);
  });
  it("splits on a gap over 3 days", () => {
    expect(groupPhotos([ph("a", 0, 48.86, 2.35), ph("b", 5, 48.86, 2.35)])).toHaveLength(2);
  });
  it("splits when the place changes", () => {
    expect(groupPhotos([ph("a", 0, 48.86, 2.35), ph("b", 1, 51.5, -0.12)])).toHaveLength(2);
  });
  it("handles a single photo", () => {
    const t = groupPhotos([ph("a", 0, 35.68, 139.69)]);
    expect(t[0].days).toBe(1);
  });
  it("puts GPS-less undated photos in Unplaced", () => {
    const t = groupPhotos([ph("a", -1)]);
    expect(t[0].unplaced).toBe(true);
  });
  it("attaches GPS-less dated photos to a nearby trip", () => {
    const t = groupPhotos([ph("a", 0, 48.86, 2.35), ph("b", 1)]);
    expect(t).toHaveLength(1);
    expect(t[0].photoIds).toHaveLength(2);
  });
  it("handles empty input", () => expect(groupPhotos([])).toEqual([]));
});
