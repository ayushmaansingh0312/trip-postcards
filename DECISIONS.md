# Decisions log

Each entry: decision, options considered, why.

## 1. Import via demo data first, then device upload
- Options: Google Photos library scan, Picker API, device upload, demo data.
- Chosen: demo data (one click, no login) and device upload first. Google removed whole-library
  read scopes on 31 Mar 2025, so a silent scan is impossible; Picker is phase 3.
- Why: reviewers must see the product in seconds without logging in.

## 2. Everything client-side, IndexedDB persistence
- Options: Postgres + auth, localStorage, IndexedDB.
- Chosen: IndexedDB via `idb-keyval`. localStorage is too small for thumbnails.
- Why: no backend to run, and "your photos never leave your device" becomes a real, visible
  privacy feature rather than a policy promise. Trade-off: data is per-browser, no sync.

## 3. Offline reverse geocoding from a bundled city list
- Options: paid geocoding API, Nominatim, bundled gazetteer.
- Chosen: bundled list of ~125 well-known destinations (`src/lib/cities.ts`), nearest-city match.
- Why: free, instant, works offline, no keys. Trade-off: small towns snap to the nearest listed
  city, which users can fix by renaming. Next step: swap in GeoNames cities15000 if accuracy matters.

## 4. Trip grouping rules
- New trip when the gap between photos exceeds 3 days, or a photo is more than 50 km from the
  running trip centroid. Photos without GPS join a dated trip if they fall within ±3 days of it,
  otherwise land in an "Unplaced photos" trip. Located but undated photos cluster by place only.
- Why: simple rules a user can predict; every edge case ends somewhere visible instead of being
  dropped. Rename / merge / split cover the cases the rules get wrong.

## 5. Demo images are self-generated SVG art
- Options: Unsplash hotlinks, bundled stock photos, generated art.
- Chosen: generated gradient art (no text: the postcard already shows the place name).
- Why: no licensing risk, no network dependency, tiny. Trade-off: less "real" feel in screenshots.

## 6. Map markers use Leaflet circle markers
- Why: default marker icons break under bundlers (asset paths); circles avoid the problem.

## 7. EXIF parsing reads full GPS block (bug found in browser testing)
- exifr's `pick` option filtered out the raw GPS tags it needs to compute latitude/longitude,
  so every uploaded photo looked location-less. Found with a scripted browser test using
  generated JPEGs with known GPS; fixed by parsing TIFF/EXIF/GPS blocks without `pick`.
- Lesson for the PRD: the import step is the riskiest part of the funnel; test it with real files.

## 8. Google Photos Picker: photos arrive without GPS (phase 3 finding)
- Question: do Picker media items or their downloads keep GPS?
- Finding: no. Picker item metadata has no location, and Google's docs say the full download
  (`baseUrl=d`) keeps EXIF *except location*
  (https://developers.google.com/photos/picker/guides/media-items). Developers also report the
  download parameter misbehaving. Picked photos do keep their capture time (`createTime`).
- Options for location: (a) ask the user where the trip was, (b) Google Takeout JSON sidecars,
  which hold Google's stored location, (c) both.
- Chosen: both. After picking, the user types the city once per batch (search over the bundled
  city list); dates still split the batch into trips. An optional Takeout step gives exact
  locations by matching sidecar titles to picked file names. "Skip" adds photos without a place;
  dated ones still join existing trips by date.
- Why: asking once per trip is a few seconds of effort and works for everyone; Takeout is
  accurate but slow and technical, so it's optional. Coaching users to "pick one trip at a time"
  makes the single-city question accurate.
- Still to verify with a real account: the `=d` download, in case location survives in practice.

## 11. Server pass-through for Google images only
- Problem: developers report Google's image URLs don't send CORS headers, so the browser may not
  be able to download picked photos directly.
- Chosen: try a direct browser download first; on failure, fall back to `/api/google-photo`, which
  fetches the image with the user's token and streams it back. It stores and logs nothing, only
  proxies `https://*.googleusercontent.com`, and requires a bearer token (no open proxy).
- Privacy wording changes only for Google imports ("pass through our server, never stored");
  device upload stays fully on-device.

## 12. Takeout sidecars also work in device upload
- Selecting Takeout photos together with their `.json` files fills in location/date that EXIF
  lacks (Takeout's `0,0` means "no location"). No new screen needed.

## 13. Google sign-in stays in "testing" mode for now
- Google OAuth apps need verification before the public can sign in; in testing mode only listed
  test users can. Reviewers still get the full experience via the demo and device upload.

## 9. New imports add to existing trips instead of regrouping everything
- Options: regroup all photos on every import (simple) vs. merge new photos into existing trips.
- Chosen: merge. New photos join an existing trip when within 50 km and 3 days of it (keeping its
  id, name and link); otherwise they form new trips. Splits also keep the user's trip name.
- Why: regrouping silently undid users' renames, merges and splits. Edits are effort; losing them
  breaks trust. Trade-off: if grouping rules change later, old trips aren't re-evaluated.

## 10. "Clear my data" in the footer
- Deletes all photos and trips from this browser after a confirmation.
- Why: "photos never leave your device" is only half a privacy promise; users also need to be able
  to remove them. Shown only when there's data, so the empty state stays clean.
