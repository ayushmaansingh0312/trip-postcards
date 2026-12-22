import { describe, expect, it } from "vitest";
import { addToTrips, groupPhotos, renameTrip, splitTrip } from "./grouping";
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

describe("addToTrips", () => {
  const base = [ph("a", 0, 48.86, 2.35), ph("b", 1, 48.85, 2.3), ph("t", 20, 35.68, 139.69)];
  const all = (extra: Photo[]) => new Map([...base, ...extra].map((p) => [p.id, p]));
  const edited = () => groupPhotos(base).map((t) => (t.name === "Paris" ? renameTrip(t, "Honeymoon") : t));

  it("keeps a renamed trip's name and id when a matching photo is added", () => {
    const before = edited();
    const paris = before.find((t) => t.name === "Honeymoon")!;
    const extra = [ph("c", 2, 48.87, 2.34)];
    const after = addToTrips(before, extra, all(extra));
    const t = after.find((x) => x.id === paris.id)!;
    expect(t.name).toBe("Honeymoon");
    expect(t.photoIds).toEqual(["a", "b", "c"]);
    expect(t.days).toBe(3);
    expect(after).toHaveLength(2);
  });
  it("creates a new trip for a photo elsewhere, leaving others untouched", () => {
    const before = edited();
    const extra = [ph("r", 40, 41.9, 12.5)];
    const after = addToTrips(before, extra, all(extra));
    expect(after).toHaveLength(3);
    expect(after.find((t) => t.name === "Rome")).toBeTruthy();
    expect(after.find((t) => t.name === "Honeymoon")!.photoIds).toHaveLength(2);
  });
  it("keeps a split when a photo is added to one half", () => {
    const [first, second] = splitTrip(groupPhotos(base).find((t) => t.name === "Paris")!, 1, all([]))!;
    const extra = [ph("c", 1, 48.85, 2.31)];
    const after = addToTrips([first, second], extra, all(extra));
    expect(after).toHaveLength(2);
  });
  it("attaches a dated GPS-less photo to an existing trip", () => {
    const extra = [ph("n", 1)];
    const after = addToTrips(edited(), extra, all(extra));
    expect(after.find((t) => t.name === "Honeymoon")!.photoIds).toContain("n");
    expect(after.some((t) => t.unplaced)).toBe(false);
  });
  it("ignores photos already imported", () => {
    const before = edited();
    expect(addToTrips(before, [base[0]], all([]))).toHaveLength(before.length);
  });
});

describe("splitTrip", () => {
  it("keeps the user's name on both halves", () => {
    const ps = [ph("a", 0, 48.86, 2.35), ph("b", 1, 48.85, 2.3)];
    const t = renameTrip(groupPhotos(ps)[0], "Honeymoon");
    const parts = splitTrip(t, 1, new Map(ps.map((p) => [p.id, p])))!;
    expect(parts.map((x) => x.name)).toEqual(["Honeymoon", "Honeymoon"]);
  });
});
