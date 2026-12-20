"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useStore } from "@/lib/store";

export default function Landing() {
  const { loadDemo, mode } = useStore();
  const router = useRouter();
  return (
    <section className="flex flex-col items-center gap-6 pt-12 text-center sm:pt-24">
      <h1 className="max-w-xl text-4xl font-bold leading-tight tracking-tight sm:text-5xl">
        Every trip you&apos;ve taken, as a postcard.
      </h1>
      <p className="max-w-md text-foreground/70">
        Bring in your photos. We group them into trips by place and date, and turn each one into a
        postcard you can relive and share.
      </p>
      <div className="flex w-full max-w-xs flex-col gap-3">
        <button
          onClick={() => {
            loadDemo();
            router.push("/trips");
          }}
          className="rounded-full bg-accent px-6 py-3 font-medium text-white shadow hover:opacity-90"
        >
          Try with demo trips
        </button>
        <Link href="/import" className="rounded-full border border-foreground/20 px-6 py-3 font-medium hover:bg-foreground/5">
          Use my photos
        </Link>
        {mode && (
          <Link href="/trips" className="text-sm underline">
            Continue to my trips
          </Link>
        )}
      </div>
      <p className="text-xs text-foreground/60">
        🔒 Private by design: photos are read on your device and never uploaded.
      </p>
    </section>
  );
}
