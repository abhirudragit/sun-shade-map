# Architecture

Sun & Shade is a static site: one HTML page, five stylesheets and a set of native
JavaScript modules. There is no framework and no build step, so what's in the repo is
exactly what GitHub Pages serves.

## Layers

```
            ┌──────────────────────────── js/main.js ────────────────────────────┐
            │  creates the map, initialises the UI, connects events to redraws   │
            └───────┬───────────────────────┬──────────────────────────┬─────────┘
                    │                       │                          │
              js/ui/*                  js/map/*                    js/core/*
     panel, labels, dial, search,   MapLibre setup, the        sun, weather, buildings,
     spot card, time controls       shadow layer               shadow painting, spot analysis
                    │                       │                          │
                    └───────────────┬───────┴──────────────────────────┘
                                    │
                    js/state.js · js/config.js · js/lib/*
           shared state + event bus · settings · pure helpers
```

Rules that keep it understandable:

- **`core/` and `lib/` never touch the DOM or the map.** They take data in and return data,
  which is why they can be unit-tested in Node (`tests/`).
- **`ui/` modules each own one part of the panel** and only read from `core/` and `state.js`.
- **Only `main.js` knows how everything connects.** Modules talk through events, not by
  calling each other's redraw functions.
- **Settings live in `config.js`** (area bounds, data URLs, tuning numbers, popular places).

## State and events

`js/state.js` holds the selected day and time (`state.day`, `state.min`) plus a few flags,
and a small event bus:

| Event | Emitted when | Handled in `main.js` by |
|---|---|---|
| `render` | once per animation frame after `requestRender()` | every view redraws |
| `day-change` | the date changes (`setDay`) | re-analyse the tapped spot, fetch that day's weather |
| `weather-change` | cloud data arrives or finishes loading | redraw |
| `buildings-change` | new buildings were collected from tiles | re-analyse the spot, redraw |

`requestRender()` batches: dragging the slider fires many input events, but the views
redraw at most once per frame.

## Data sources

| What | From | Module |
|---|---|---|
| Map tiles, building outlines and heights | OpenFreeMap (OpenStreetMap data) | `map/create-map.js`, `core/buildings.js` |
| Sun position, sunrise/sunset | SunCalc (calculated locally, no network) | `core/sun.js` |
| Hourly cloud cover | Open-Meteo forecast API (last 92 days + next 16) and archive API (older) | `core/weather.js` |
| Street search | Nominatim, limited to the CBD | `ui/search.js` |
| Satellite photos (optional) | Esri World Imagery via ArcGIS Location Platform | `map/basemap.js` |

All are free. Only the satellite view needs a key (a free ArcGIS one). Without it, the app
works the same, just with the flat map.

## Map layers, bottom to top

1. OpenFreeMap "positron" base map (its own flat buildings are hidden)
2. `satellite`: Esri imagery, only visible in satellite mode
3. `shade`: the shadow canvas
4. `buildings-3d`: extruded buildings, paler and see-through in satellite mode
5. The base map's labels

## How shadows are calculated

All geometry is done in **Web Mercator units** (x and y run 0..1 across the world, y grows
southwards), the same projection as the map and its tiles. See `lib/geo.js`.

1. **Sun direction** (`core/sun.js`). SunCalc gives the sun's altitude and azimuth. A shadow
   points directly away from the sun, and its length is `height / tan(altitude)`. This is capped at
   `MAX_SHADOW_RATIO` (25×) so sunrise and sunset shadows don't stretch for kilometres.
   `shadowVector()` returns that offset per metre of height.

2. **Buildings** (`core/buildings.js`). When the map is idle, footprints and heights
   (`render_height`, `render_min_height`) are read from the loaded vector tiles and kept.
   The area is fixed, so they're never thrown away.

3. **Painting shadows** (`core/shadows.js`). A building is a prism, so its shadow is the union of
   its roof outline pushed along the shadow vector, and one quad per wall swept from base
   to top. Everything goes into a single canvas path wound one way and filled `nonzero`,
   so overlapping shadows merge instead of darkening.

4. **Showing them** (`map/shade-layer.js`). One canvas, about 2 m per pixel, covers
   `SHADE_BOUNDS` and is added to the map as a raster layer. It's redrawn only when time,
   date, weather or buildings change. Panning and zooming cost nothing extra. It fades
   under heavy cloud, and the 3D buildings' light is turned to match the sun.

5. **One spot** (`core/spot-analysis.js`). A point is shaded if the segment from it, back
   towards the sun between a building's base and top heights, crosses that building's
   footprint. `dayTimeline()` samples this every 5 minutes. The card combines that with
   cloud cover to estimate the hours of sun to expect.

## Known limits

- Only buildings cast shadows. Trees, awnings, bridges and terrain are not included.
- Buildings without a height in OpenStreetMap are treated as 8 m tall.
- Courtyards inside a building are treated as solid.
- Cloud cover is per weather-model grid cell (roughly 10–25 km), not per street.
- Times are shown in the viewer's time zone.
- Satellite photos contain the shadows from when they were taken, which won't match the calculated ones.

## Adding something

- **A new panel section:** add markup to `index.html`, styles to a file in `css/`, a module
  in `js/ui/`, and call its update function from the `render` handler in `main.js`.
- **New data:** put the fetching and caching in `js/core/`, emit an event when it arrives,
  and handle the event in `main.js`.
- **A different area:** change `CBD`, `CAMERA_BOUNDS`, `SHADE_BOUNDS` and `PLACES` in `config.js`.
