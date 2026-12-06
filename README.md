# Sun & Shade Map

See which side of the street is sunny or shaded at any hour in Melbourne's CBD, with 3D buildings from OpenStreetMap.

**Live site:** https://abhirudragit.github.io/sun-shade-map/

- Drag the time slider or press play to watch shadows move through the day
- Pick any date to compare summer and winter
- Hourly cloud cover from Open-Meteo: forecast up to 16 days ahead, past weather for earlier dates
- Search popular CBD spots (Degraves St, Fed Square, State Library…) or any CBD street
- Tap a spot to see when it gets sun or shade, and how many hours of sun to expect
- Fold the panel away to give the map the whole screen
- Switch between the map and **satellite photos** (needs a free ArcGIS key, see below)

## Run it locally

The app is plain HTML, CSS and JavaScript modules, with no build step. Browsers block
JavaScript modules on `file://` pages, so serve the folder instead of double-clicking `index.html`:

```bash
npm start                    # serves on http://localhost:8080
# or, without Node:
python3 -m http.server 8080
```

Run the unit tests (Node 18 or newer):

```bash
npm install
npm test
```

## Satellite view

The **Satellite** button on the map shows Esri World Imagery under the shadows. Esri requires a
free key (2 million map tiles a month at no cost):

1. Create a free account at [location.arcgis.com](https://location.arcgis.com/).
2. [Create an API key](https://developers.arcgis.com/documentation/security-and-authentication/api-key-authentication/tutorials/create-an-api-key/location-platform/) with the **Basemaps** privilege.
3. Either paste it into the app (tap **Satellite**; right-click the button later to change it), which
   keeps it in that browser only, **or** put it in `SATELLITE.apiKey` in `js/config.js` to turn
   satellite on for everyone. Anything in this repo is public, so if you do that, restrict
   the key to your site's address (`https://abhirudragit.github.io`) in the ArcGIS portal.

Satellite photos have their own shadows from when they were taken, so the photo's shadows and the
calculated shadows won't always line up.

## Project layout

```
index.html               Page markup only; loads the CSS, libraries and js/main.js
css/
  base.css               Design tokens (colours), reset, full-screen map
  panel.css              Control panel shell, fold/unfold, phone bottom sheet
  controls.css           Search, sun read-out, time slider, date, weather line, legend
  spot.css               Tapped-spot card, timeline, map pin
  basemap.css            Map/Satellite button and the satellite key dialog
  error.css              Error overlay
js/
  main.js                Entry point: creates the map and wires everything together
  config.js              Area bounds, data sources, tuning constants, popular places
  state.js               Selected day/time, and a small event bus (render, day-change, …)
  error-overlay.js       Shows a readable error instead of a blank page (classic script)
  lib/
    geo.js               Mercator projection, point-in-polygon, segment tests
    format.js            Time/duration formatting, escaping, debounce
  core/                  Logic with no DOM, unit-tested
    sun.js               Sun position and shadow direction (SunCalc)
    weather.js           Hourly cloud cover from Open-Meteo
    buildings.js         Collects building footprints and heights from map tiles
    shadows.js           Paints building shadows onto a canvas
    spot-analysis.js     Sun/shade for one point across the day
  map/
    create-map.js        MapLibre setup, CBD camera limits, 3D building layer
    shade-layer.js       The shadow canvas as a map layer; matches lighting to the sun
    basemap.js           Map / Satellite switch, Esri imagery layer, key dialog
  ui/                    One module per part of the panel
    labels.js            Time, date, sun read-out, sunrise/sunset, slider colouring
    weather-line.js      Cloud-cover line and the cloud band under the slider
    sun-dial.js          The round sun-path dial
    spot-card.js         Map pin and the tapped-spot card
    time-controls.js     Slider, date picker, Now, play/pause, keyboard
    search.js            Place suggestions and CBD street search
    panel.js             Folding the panel and its one-line summary
    dom.js               $() shortcut
tests/                   Unit tests (node --test)
docs/ARCHITECTURE.md     How the pieces fit together, and how the shadow maths works
```

Start with [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) for how data flows through the app.

## Data and credits

- Map data © [OpenStreetMap](https://www.openstreetmap.org/copyright) contributors, tiles by [OpenFreeMap](https://openfreemap.org/)
- Map rendering: [MapLibre GL JS](https://maplibre.org/)
- Sun position: [SunCalc](https://github.com/mourner/suncalc)
- Weather data by [Open-Meteo.com](https://open-meteo.com/) (CC BY 4.0)
- Satellite imagery: Powered by Esri. Source: Esri, Maxar, Earthstar Geographics, and the GIS User Community
- Street search: [Nominatim](https://nominatim.org/)
