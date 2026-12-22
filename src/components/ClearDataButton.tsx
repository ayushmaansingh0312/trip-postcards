"use client";
import { useRouter } from "next/navigation";
import { useStore } from "@/lib/store";

export default function ClearDataButton() {
  const { mode, reset } = useStore();
  const router = useRouter();
  if (!mode) return null;
  return (
    <button
      onClick={() => {
        const what = mode === "demo" ? "the demo trips" : "all your photos and trips";
        if (!confirm(`Delete ${what} from this browser? This can't be undone.`)) return;
        reset();
        router.push("/");
      }}
      className="underline hover:text-accent"
    >
      Clear my data
    </button>
  );
}
