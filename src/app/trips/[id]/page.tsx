"use client";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useParams } from "next/navigation";
import { Suspense, useState } from "react";
import { PostcardFace } from "@/components/Postcard";
import { useStore } from "@/lib/store";

const TripMap = dynamic(() => import("@/components/TripMap"), {
  ssr: false,
  loading: () => <div className="h-48 rounded-xl bg-foreground/10" />,
});

function TripView() {
  const { id } = useParams<{ id: string }>();
  const { ready, trips, photos, rename } = useStore();
  const trip = trips.find((t) => t.id === decodeURIComponent(id));
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState("");

  if (!ready) return <p className="pt-10 text-foreground/60">Loading…</p>;
  if (!trip)
    return (
      <div className="pt-16 text-center">
        <p className="font-medium">Trip not found</p>
        <Link href="/trips" className="text-sm underline">
          Back to trips
        </Link>
      </div>
    );

  return (
    <div className="mx-auto max-w-md">
      <Link href="/trips" className="text-sm text-foreground/60 hover:text-accent">
        ← All trips
      </Link>
      <div className="mt-3">
        <PostcardFace trip={trip} photos={photos} id="postcard" />
      </div>
      {trip.lat != null && trip.lon != null ? (
        <div className="mt-4">
          <TripMap pins={[{ lat: trip.lat, lon: trip.lon }]} />
        </div>
      ) : (
        <p className="mt-4 rounded-xl bg-foreground/5 p-3 text-sm text-foreground/60">
          No location data in these photos, so there&apos;s no map.
        </p>
      )}
      <div className="mt-4 flex gap-2">
        {editing ? (
          <>
            <input
              aria-label="Trip name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="flex-1 rounded-full border border-foreground/20 px-4 py-2 text-sm"
            />
            <button
              onClick={() => {
                rename(trip.id, name);
                setEditing(false);
              }}
              className="rounded-full bg-accent px-4 py-2 text-sm text-white"
            >
              Save
            </button>
          </>
        ) : (
          <button
            onClick={() => {
              setName(trip.name);
              setEditing(true);
            }}
            className="rounded-full border border-foreground/20 px-4 py-2 text-sm"
          >
            Rename
          </button>
        )}
      </div>
    </div>
  );
}

export default function TripPage() {
  return (
    <Suspense fallback={<p className="pt-10 text-foreground/60">Loading…</p>}>
      <TripView />
    </Suspense>
  );
}
