"use client";
import type { LatLngBoundsExpression } from "leaflet";
import { CircleMarker, MapContainer, TileLayer } from "react-leaflet";

export interface Pin {
  lat: number;
  lon: number;
}

export default function TripMap({ pins, zoom = 10, className = "h-48" }: { pins: Pin[]; zoom?: number; className?: string }) {
  if (!pins.length) return null;
  const c: [number, number] = [
    pins.reduce((s, p) => s + p.lat, 0) / pins.length,
    pins.reduce((s, p) => s + p.lon, 0) / pins.length,
  ];
  // Several pins: fit them all in view rather than centring on their average.
  const bounds: LatLngBoundsExpression | undefined =
    pins.length > 1 ? pins.map((p) => [p.lat, p.lon] as [number, number]) : undefined;
  return (
    <MapContainer
      {...(bounds ? { bounds, boundsOptions: { padding: [24, 24] } } : { center: c, zoom })}
      scrollWheelZoom={false}
      className={`${className} w-full rounded-xl`}
    >
      <TileLayer attribution="&copy; OpenStreetMap contributors" url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
      {pins.map((p, i) => (
        <CircleMarker key={i} center={[p.lat, p.lon]} radius={7} pathOptions={{ color: "#e4572e", fillOpacity: 0.8 }} />
      ))}
    </MapContainer>
  );
}
