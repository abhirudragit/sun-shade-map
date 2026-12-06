# Sun & Shade Map

See which side of the street is sunny or shaded at any hour in Melbourne's CBD, with 3D buildings from OpenStreetMap.

**Live site:** https://abhirudragit.github.io/sun-shade-map/

- Drag the time slider or press play to watch shadows move through the day
- Pick any date to compare summer and winter
- Hourly cloud cover from Open-Meteo: forecast up to 16 days ahead, past weather for earlier dates
- Search popular CBD spots (Degraves St, Fed Square, State Library…) or any CBD street
- Tap a spot to see when it gets sun or shade, and how many hours of sun to expect
- Fold the panel away to give the map the whole screen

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

## Project layout

```
index.html               Page markup only; loads the CSS, libraries and js/main.js
css/
  base.css               Design tokens (colours), reset, full-screen map
  panel.css              Control panel shell, fold/unfold, phone bottom sheet
  controls.css           Search, sun read-out, time slider, date, weather line, legend
  spot.css               Tapped-spot card, timeline, map pin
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
- Street search: [Nominatim](https://nominatim.org/)
