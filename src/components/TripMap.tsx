"use client";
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
  return (
    <MapContainer center={c} zoom={zoom} scrollWheelZoom={false} className={`${className} w-full rounded-xl`}>
      <TileLayer attribution="&copy; OpenStreetMap contributors" url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
      {pins.map((p, i) => (
        <CircleMarker key={i} center={[p.lat, p.lon]} radius={7} pathOptions={{ color: "#e4572e", fillOpacity: 0.8 }} />
      ))}
    </MapContainer>
  );
}
