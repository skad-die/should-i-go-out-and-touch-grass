# CLAUDE.md — Should I Go Out and Touch Grass?

A one-page weather site that answers one question fast: **is it a good time to run or hike right now, and if not, when today?**

Plain HTML, CSS and JavaScript. No framework, no build step, no backend, no API keys.

---

## Hard rules

1. **Not a fitness tracker.** Never add pace, distance, route tracking, workout history, fitness profiles, accounts, or anything like them. If a request drifts there, stop and ask.
2. **No hardcoded city.** Every location comes from the user: a search result, browser geolocation, or the last place they used.
3. **Never assume geolocation permission.** Only call `navigator.geolocation` when the user clicks "Use my location". Manual search must always work on its own.
4. **No rounded corners anywhere.** `border-radius: 0` on everything, including inputs, buttons and selects (reset `appearance` so iOS/Safari doesn't add its own rounding).
5. **No horizontal page scroll** at any width from 320px up.
6. **Hiking always shows the safety note** (see Copy), whatever the rating is.
7. **Show where the data comes from.** The footer says "Weather data by Open-Meteo.com" with a link (Open-Meteo's license requires attribution).

---

## Stack and running locally

- Vanilla ES modules (`<script type="module">`), one stylesheet, no npm dependencies.
- ES modules don't load from `file://`, so serve the folder:
  ```
  python3 -m http.server 8000
  ```
  then open http://localhost:8000. Geolocation works on `localhost`; anywhere else it needs HTTPS.
- **Hosting:** not decided yet. Keep everything static and use relative paths so it can drop onto any static host later.
- **Tests:** no automated tests, by choice. Keep `ratings.js` pure (no DOM, no fetch) so it stays easy to check by hand, and walk through the manual checklist below before committing changes to ratings.

## File layout

```
index.html
css/styles.css
js/main.js       # startup: reads storage, wires events, calls the rest
js/api.js        # Open-Meteo geocoding + forecast requests, error mapping
js/location.js   # geolocation wrapper, last-location storage
js/ratings.js    # PURE: weather hour -> { level, reasons[] } for running and hiking
js/units.js      # locale detection, metric<->imperial conversion, unit storage
js/ui.js         # all DOM rendering and state screens
```

Keep modules small. If a file passes about 200 lines, split it.

---

## Weather data (Open-Meteo)

Free and keyless. Two endpoints:

**Geocoding (location search)**
```
https://geocoding-api.open-meteo.com/v1/search?name={query}&count=5&language=en&format=json
```
Show name, admin1 (province/state) and country so places with the same name can be told apart. Debounce input by about 300 ms; don't search under 2 characters.

**Forecast**
```
https://api.open-meteo.com/v1/forecast
  ?latitude={lat}&longitude={lon}
  &timezone=auto
  &forecast_days=1
  &current=temperature_2m,apparent_temperature,relative_humidity_2m,precipitation,weather_code,wind_speed_10m,wind_gusts_10m,uv_index,is_day
  &hourly=temperature_2m,apparent_temperature,precipitation_probability,precipitation,weather_code,wind_speed_10m,wind_gusts_10m,uv_index,is_day
```

Rules:
- **Always request metric** (the defaults: °C, km/h, mm). Convert only for display in `units.js`. Rating thresholds are written in metric only.
- **Use the location's time, not the device's.** With `timezone=auto`, `current.time` and `hourly.time` are local to the searched place. "Rest of today" means hourly entries from the current hour through 23:00 in that place. Someone in Manila checking Denver must see Denver's day.
- Weather codes are WMO codes. Thunderstorm = 95, 96, 99. Rain/showers = 51–67, 80–82. Snow = 71–77, 85–86. Fog = 45, 48.
- Show an "Updated HH:MM" stamp and a Refresh button. Don't auto-poll.

---

## Ratings

Each factor gives Good, Fair or Poor. **The overall rating is the worst factor.** The explanation lists the factors that pulled it down (at most 3, worst first). If everything is Good, give a one-line summary of the conditions, e.g. "Feels like 27°C, dry, light wind."

The thresholds below are **starting values**. They live as named constants at the top of `ratings.js` so they're easy to tune.

### Running

| Factor | Good | Fair | Poor |
|---|---|---|---|
| Feels-like (`apparent_temperature`) | 5–28°C | 29–34°C, or −5 to 4°C | ≥ 35°C or < −5°C |
| Thunderstorm (code 95/96/99) | none | — | any |
| Rain (`precipitation` mm/h) | < 0.5 | 0.5–4 | > 4 |
| Rain chance (`precipitation_probability`) | < 40% | 40–69% | ≥ 70% (only if rain amount is also ≥ 0.5) |
| Wind gusts | < 35 km/h | 35–54 | ≥ 55 |
| UV index | < 8 | ≥ 8 (daytime only) | — |

### Hiking (stricter on storms, wind and sun, because you're out longer and farther from shelter)

| Factor | Good | Fair | Poor |
|---|---|---|---|
| Feels-like | 5–29°C | 30–34°C, or −5 to 4°C | ≥ 35°C or < −5°C |
| Thunderstorm | none in remaining hours | — | any in current or next 3 hours |
| Rain chance | < 30% | 30–59% | ≥ 60% |
| Rain amount | < 0.2 mm/h | 0.2–2 | > 2 |
| Wind gusts | < 30 km/h | 30–49 | ≥ 50 |
| UV index | < 6 | 6–10 | ≥ 11 |

`current` has no `precipitation_probability`, so use the matching hourly entry for the current hour.

### Output shape
```js
rateRunning(hour)          // -> { level: 'good'|'fair'|'poor', reasons: ['Feels like 36°C', ...] }
rateHiking(hour, nextHours)
```
Reasons hold raw metric values; `ui.js` formats them in the chosen units.

### Manual check before committing rating changes
Run these through the functions in the browser console and confirm the result:
- 26°C feels-like, dry, 10 km/h → Good / Good
- 36°C feels-like, dry → Poor / Poor (heat)
- 25°C, code 95 → Poor / Poor (thunderstorm)
- 25°C, 1 mm/h rain, 50% → Fair / Fair
- 25°C, dry, gusts 40 km/h → Fair / Fair
- 25°C, dry, UV 9 → Fair (running) / Fair (hiking)

---

## Page structure

One page, sections reached by anchor links:

1. **Header**: site name, location search, "Use my location" button, units toggle, nav.
2. **#now**: place name, current conditions (feels-like big, then temp, rain, wind, UV), updated time.
3. **#running**: headline rating for the current hour + reasons, then the hourly strip.
4. **#hiking**: same, plus the safety note.
5. **#about**: what the ratings mean, how they're calculated (short), data attribution.

**Hourly strip:** one cell per remaining hour today: time, Good/Fair/Poor, feels-like. Cells **wrap** onto new rows; never make the strip scroll sideways. Show both running and hiking for each hour (two rows, or a small label in each cell).

**Nav:** inline links on tablet and desktop. Below 640px, a hamburger button (`aria-expanded`, `aria-controls`) toggles the menu. Links close the menu on click; Esc closes it. It must work with keyboard alone.

---

## Location and first load

On load:
1. If a last location is stored (`localStorage` key `tg.lastLocation` = `{ name, admin1, country, lat, lon }`), fetch and show it.
2. Otherwise show the empty state: a big search box and a "Use my location" button. **Don't** request geolocation on load.

"Use my location" → `getCurrentPosition` with `timeout: 10000`, `maximumAge: 600000`. Then label the place with a coordinate-based name ("Your location") since geocoding is search-only.

Wrap all `localStorage` access in try/catch; if storage fails, the app still works, it just won't remember.

### Every error state has a message and a way forward

| Case | What the user sees |
|---|---|
| Browser has no geolocation / not HTTPS | Hide or disable the button, with "Location isn't available here — search instead." |
| Permission denied (code 1) | "Location access is off. Search for a place instead." Focus the search box. Don't ask again by itself. |
| Position unavailable (code 2) / timeout (code 3) | "Couldn't get your location. Try again or search." with a retry button |
| Search returns nothing | "No places match '{query}'." |
| Network or API error | "Couldn't load the weather." with a Retry button. Keep any data already on screen, marked as out of date. |
| Slow request | Loading state in the relevant section only; no full-page spinner |

---

## Units

- Default from locale: imperial (°F, mph, in) if the region of `navigator.language` is US, LR or MM; metric otherwise.
- A toggle in the header switches between them. Save the choice in `localStorage` key `tg.units`; a saved choice beats the locale.
- Switching units re-renders from data already loaded; no new fetch.

---

## Design

- **Mobile first.** Breakpoints: base (single column) → `min-width: 640px` (tablet: Running and Hiking side by side, more spacing) → `min-width: 1024px` (desktop: centered container, `max-width: 72rem`, `margin-inline: auto`).
- **Type: big, readable, scalable.** System font stack. Sizes in `rem` with `clamp()` so they grow with the screen and respect browser zoom:
  - body: `clamp(1.125rem, 1rem + 0.5vw, 1.375rem)`, line-height 1.5
  - rating word (GOOD / FAIR / POOR): `clamp(3rem, 2rem + 8vw, 7rem)`
  - feels-like number: `clamp(2.5rem, 1.5rem + 6vw, 5.5rem)`
  - Never set `font-size` in `px`. Never disable zoom in the viewport meta.
- **Square everything:** `*, *::before, *::after { border-radius: 0; }` plus `appearance: none` on form controls.
- **Simple:** solid colors, thick borders, no shadows, no gradients, no icon fonts. Weather icons are optional; if used, inline SVG or text.
- **Rating colors** (e.g. green / amber / red) are always paired with the word. Never rely on color alone. Text must meet WCAG AA contrast.
- **No horizontal overflow:** `box-sizing: border-box` globally; `max-width: 100%` on media; `min-width: 0` on grid/flex children; `overflow-wrap: anywhere` on place names. Check at 320, 375, 768, 1024 and 1440px.
- Tap targets at least 44×44px. Visible focus outline on everything you can interact with.

## Copy

Playful headline, plain details. The headline is fun; the reasons, errors and safety note are straightforward.

| Level | Headline (example) |
|---|---|
| Good | "Go touch grass." |
| Fair | "Grass is touchable. With caveats." |
| Poor | "Stay in. The grass will wait." |

The hiking safety note shows every time, in plain language:
> A good rating isn't a safety guarantee. Check official weather warnings and local trail conditions before you go.

---

## Git

- If the folder isn't a repo yet, `git init` before the first commit.
- **Commit after each working unit**: one feature, fix or cleanup that works on its own. Never commit broken code; never bundle unrelated changes.
- Format: `type: brief message`. Lowercase, imperative, under about 50 characters, no trailing period.
- Allowed types only:
  - `feat:` new user-facing behavior
  - `fix:` bug fix
  - `refactor:` code change with no behavior change
  - `chore:` setup, config, files, housekeeping
- Examples: `feat: add location search`, `fix: handle denied geolocation`, `refactor: move thresholds to constants`, `chore: scaffold project files`.

---

## Build plan

Do these in order; each step ends in one or more commits.

1. `chore: scaffold project files`: folders, empty modules, `index.html` linking CSS/JS, footer attribution.
2. `feat: add responsive layout and nav`: sections, breakpoints, type scale, square styling, hamburger menu. Check for horizontal overflow.
3. `feat: add location search`: geocoding, debounced results list, keyboard selection, saving last location.
4. `feat: add geolocation with fallbacks`: button, every error state from the table.
5. `feat: show current conditions`: forecast fetch, #now section, updated stamp, refresh, API error state.
6. `feat: add running rating`: `ratings.js` running rules, headline + reasons. Run the manual checklist.
7. `feat: add hiking rating and safety note`
8. `feat: add hourly strip for rest of today`: location-local time, wrapping cells.
9. `feat: add unit detection and toggle`
10. Polish as needed (`fix:` / `refactor:`): keyboard pass, contrast check, 320px check, empty and loading states.

## Out of scope

Fitness tracking of any kind (see Hard rules), user accounts, a backend, push notifications, maps, multi-day forecasts, analytics, frameworks and build tools, API keys.
