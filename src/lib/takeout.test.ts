import { describe, expect, it } from "vitest";
import { parseSidecar } from "./takeout";

describe("parseSidecar", () => {
  it("reads title, time and geoData", () => {
    const s = parseSidecar(
      JSON.stringify({
        title: "IMG_1.JPG",
        photoTakenTime: { timestamp: "1717236000" },
        geoData: { latitude: 48.85, longitude: 2.35, altitude: 0 },
      }),
    );
    expect(s).toEqual({ title: "IMG_1.JPG", takenAt: 1717236000000, lat: 48.85, lon: 2.35 });
  });
  it("treats 0,0 as no location and falls back to geoDataExif", () => {
    const s = parseSidecar(
      JSON.stringify({ title: "a.jpg", geoData: { latitude: 0, longitude: 0 }, geoDataExif: { latitude: 35.6, longitude: 139.7 } }),
    );
    expect([s?.lat, s?.lon]).toEqual([35.6, 139.7]);
  });
  it("returns no location when both are 0,0", () => {
    const s = parseSidecar(JSON.stringify({ title: "a.jpg", geoData: { latitude: 0, longitude: 0 } }));
    expect(s?.lat).toBeUndefined();
  });
  it("rejects non-sidecar JSON", () => {
    expect(parseSidecar("{}")).toBeNull();
    expect(parseSidecar("not json")).toBeNull();
  });
});
