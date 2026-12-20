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

## 8. Google Photos Picker GPS question (open, phase 3)
- To verify: do Picker media items or their downloads keep GPS? Record result here.
