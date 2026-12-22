# ✈︎ Trip Postcards

**Every trip you've taken, as a postcard.** Bring in your photos; Trip Postcards groups them into
trips by place and date, turns each trip into a shareable postcard, and sums up your travel life.

**Live demo → [trip-postcards.vercel.app](https://trip-postcards.vercel.app)** — one click, no login.

<p>
  <img src="docs/screenshots/1-landing.png" width="200" alt="Landing page" />
  <img src="docs/screenshots/2-trips.png" width="200" alt="Trips grid" />
  <img src="docs/screenshots/3-postcard.png" width="200" alt="Trip postcard" />
  <img src="docs/screenshots/4-stats.png" width="200" alt="Travel stats" />
</p>

---

## The problem

People take hundreds of photos on every trip, then never look at them again. Photo apps organise
by date, not by *trip*, so reliving "that week in Kyoto" means scrolling through years of
screenshots and receipts. There's no single, delightful home for your travel history.

## What it does

| | |
|---|---|
| **Try instantly** | "Try with demo trips" loads 10 trips across 9 countries. No sign-up, no upload. |
| **Use your own photos** | Pick photos from your device. Date and GPS are read from each photo's EXIF data **in the browser**. No photos handy? The import page has a [sample photo pack](public/samples/trip-postcards-sample-photos.zip) (3 trips plus edge cases). |
| **Automatic trips** | Photos are clustered into trips and named after the nearest city. |
| **Trip postcards** | Cover photo, destination, dates, length, best shots, a map and an auto caption. Download as PNG or share. |
| **Travel stats** | Trips, countries, cities, days away, km travelled, most-visited place, longest trip, busiest year, world map, trips per year. |
| **Google Photos** | Pick a trip's photos with Google's Photos Picker. Google strips location from shared photos, so the app asks "Where was this trip?" once per batch. |
| **Google Takeout** | Add Takeout's `.json` files alongside photos to recover exact locations. |
| **Fix mistakes** | Rename, merge or split any trip. Adding more photos later keeps your edits. |

**Privacy is a feature:** photos from your device never leave it. There's no account and no database;
everything is stored in your browser (IndexedDB), and "Clear my data" deletes it. Google Photos imports
pass through a small server route (Google's image links can't be downloaded by the browser directly)
and are never stored.

## How trips are detected

1. Sort photos by time.
2. Start a new trip when the gap between photos is **more than 3 days**, or a photo is **more than 50 km**
   from the trip's centre.
3. Name the trip after the nearest city in a bundled offline list (no paid geocoding API).
4. Edge cases never disappear silently:
   - **No GPS, but dated** → joins the trip it falls within (±3 days)
   - **GPS, but no date** → grouped by place
   - **Neither** → goes to an "Unplaced photos" trip, and the import summary says how many

The rules are deliberately simple so users can predict them; rename / merge / split covers the cases
they get wrong.

## Key product decisions

Full log with options considered: [DECISIONS.md](DECISIONS.md).

- **Demo first, then device upload.** Since 31 March 2025 Google Photos no longer lets apps read a
  user's whole library, only photos the user picks. Rather than build around a login wall, the
  fastest path to the "aha" moment is a one-click demo. Reviewers see the product in seconds.
- **No backend.** Client-only storage makes "your photos never leave your device" true by
  construction, not by policy. Trade-off: no sync across devices.
- **Google Photos without GPS.** Testing showed Google strips location from picked photos. Instead of
  dropping the feature, the app asks "Where was this trip?" once per batch (seconds of effort), with
  Google Takeout files as an optional path to exact locations.
- **Offline geocoding.** A bundled list of ~125 popular destinations: free, instant, no API keys.
  Trade-off: small towns snap to the nearest listed city (users can rename).
- **Honest stats.** "Km travelled" is the straight-line distance between consecutive trips and is
  labelled "as the crow flies", rather than implying a route we can't know.
- **Testing the riskiest step.** A scripted browser test with generated photos of known GPS caught a
  bug where every uploaded photo looked location-less. Import is the top of the funnel, so it's
  tested with real files, not just unit tests.

## How I'd measure success

These are proposed metrics; the app doesn't collect analytics yet (no tracking, by design so far).

| Stage | Metric | Why it matters |
|---|---|---|
| Activation | % of visitors who open at least one postcard | Did they reach the "aha" moment? |
| Conversion | % of demo users who then import their own photos | Demo → real value |
| Import quality | % of imported photos that land in a named trip (not "Unplaced") | Grouping and EXIF reliability |
| Trust in grouping | Merges + splits per trip | High = the clustering rules need tuning |
| Sharing | Postcard downloads/shares per active user | The viral loop |

## Roadmap

- **Open Google sign-in to everyone.** It's in Google's "testing" mode (listed test users only) until
  the app passes Google's verification.
- Larger offline city list (GeoNames) for better naming of small towns.
- Better "best shots" selection (e.g. spread across days, skip near-duplicates).
- Out of scope for v1: video, social feed, friends, booking, paid AI captions, native app.

## Tech

Next.js (App Router) · TypeScript · Tailwind CSS · exifr (EXIF in the browser) · Leaflet + OpenStreetMap ·
html-to-image (PNG export) · idb-keyval (IndexedDB) · Vitest · deployed on Vercel from `main`.

```bash
npm install
npm run dev      # http://localhost:3000
npm test         # grouping and Takeout unit tests
npm run build
```

Google Photos import needs an OAuth client ID (Google Cloud → APIs & Services → Credentials,
"Web application", with the Photos Picker API enabled). Put it in `.env.local`, and in Vercel's
environment variables for the live site:

```bash
NEXT_PUBLIC_GOOGLE_CLIENT_ID=your-client-id.apps.googleusercontent.com
```

Key code: trip grouping in [`src/lib/grouping.ts`](src/lib/grouping.ts), EXIF import in
[`src/lib/import.ts`](src/lib/import.ts), stats in [`src/lib/stats.ts`](src/lib/stats.ts).
