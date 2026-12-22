import type { Metadata, Viewport } from "next";
import { Geist } from "next/font/google";
import Link from "next/link";
import "./globals.css";
import ClearDataButton from "@/components/ClearDataButton";
import { StoreProvider } from "@/lib/store";

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });

export const metadata: Metadata = {
  title: "Trip Postcards",
  description: "Every trip you've taken, as a postcard. Your photos never leave your device.",
};
export const viewport: Viewport = { width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${geistSans.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col">
        <StoreProvider>
          <header className="mx-auto flex w-full max-w-5xl items-center justify-between px-4 py-4">
            <Link href="/" className="font-semibold tracking-tight">✈︎ Trip Postcards</Link>
            <nav className="flex gap-4 text-sm">
              <Link href="/trips" className="hover:text-accent">Trips</Link>
              <Link href="/stats" className="hover:text-accent">Stats</Link>
              <Link href="/import" className="hover:text-accent">Add photos</Link>
            </nav>
          </header>
          <main className="mx-auto w-full max-w-5xl flex-1 px-4 pb-16">{children}</main>
          <footer className="mx-auto flex w-full max-w-5xl flex-wrap justify-between gap-2 px-4 py-6 text-xs text-foreground/60">
            <span>🔒 Your photos stay in this browser. Nothing is uploaded.</span>
            <ClearDataButton />
          </footer>
        </StoreProvider>
      </body>
    </html>
  );
}
