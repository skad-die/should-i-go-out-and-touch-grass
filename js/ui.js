// All DOM rendering and state screens.
import { formatTemp, formatSpeed, formatRain, formatPercent, formatUv } from './units.js';
import { rateRunning, rateHiking, LEVEL_WORD } from './ratings.js';
import { renderHours } from './hours.js';
import { enter, countTo } from './motion.js';

const $ = (id) => document.getElementById(id);

const ESCAPES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
export function esc(value) {
  return String(value).replace(/[&<>"']/g, (c) => ESCAPES[c]);
}

export function placeDetail(place) {
  const parts = [place.admin1, place.country].filter(Boolean);
  if (parts.length) return parts.join(', ');
  return `${place.lat.toFixed(2)}°, ${place.lon.toFixed(2)}°`;
}

// Clock time at the place itself, not on the device.
function placeClock(forecast) {
  const d = new Date(forecast.fetchedAt + forecast.utcOffset * 1000);
  const pad = (n) => String(n).padStart(2, '0');
  return `${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())}`;
}

export function locateMessage(text, { retry = false } = {}) {
  $('locate-status').textContent = text;
  $('locate-retry').hidden = !retry;
}

function renderNow({ forecast, units, loading, stale }) {
  const body = $('now-body');
  const error = $('now-error');
  const focusInError = error.contains(document.activeElement);
  error.hidden = !stale;
  // aria-disabled keeps keyboard focus on the button; main.js ignores clicks while loading.
  $('refresh').setAttribute('aria-disabled', String(loading));
  $('now').setAttribute('aria-busy', String(loading));

  if (!forecast) {
    body.innerHTML = loading ? '<p class="loading">Loading the weather…</p>' : '';
    $('now-updated').textContent = '';
    $('refresh').hidden = loading || stale;
    return;
  }

  const n = forecast.now;
  body.innerHTML = `
    <p class="feels">
      <span class="feels-num">${formatTemp(n.apparent_temperature, units)}</span>
      <span class="feels-label">feels like</span>
    </p>
    <dl class="conds">
      <div><dt><span class="material-symbols-outlined cond-icon" aria-hidden="true">device_thermostat</span>Temperature</dt><dd>${formatTemp(n.temperature_2m, units)}</dd></div>
      <div><dt><span class="material-symbols-outlined cond-icon" aria-hidden="true">rainy</span>Rain</dt><dd>${formatRain(n.precipitation, units)}, ${formatPercent(n.precipitation_probability)} chance</dd></div>
      <div><dt><span class="material-symbols-outlined cond-icon" aria-hidden="true">air</span>Wind</dt><dd>${formatSpeed(n.wind_speed_10m, units)}, gusts ${formatSpeed(n.wind_gusts_10m, units)}</dd></div>
      <div><dt><span class="material-symbols-outlined cond-icon" aria-hidden="true">nest_sunblock</span>UV index</dt><dd>${formatUv(n.uv_index)}</dd></div>
    </dl>`;

  let stamp = `Updated ${placeClock(forecast)} local time`;
  if (loading) stamp = 'Refreshing…';
  else if (stale) stamp += ' (out of date)';
  $('now-updated').textContent = stamp;
  $('refresh').hidden = false;
  // Retry worked and its banner is gone: don't drop keyboard focus on <body>.
  if (focusInError && !stale) $('refresh').focus();
}

// ---------- Ratings ----------

const HEADLINES = {
  good: 'Go touch grass.',
  fair: 'Grass is touchable. With caveats.',
  poor: 'Stay in. The grass will wait.',
};

export function formatReason({ factor, value }, units) {
  switch (factor) {
    case 'storm':
      if (value === 0) return 'Thunderstorm right now';
      return `Thunderstorm expected in ${value} ${value === 1 ? 'hour' : 'hours'}`;
    case 'feels': return `Feels like ${formatTemp(value, units)}`;
    case 'rain': return `Rain ${formatRain(value, units)}`;
    case 'chance': return `${formatPercent(value)} chance of rain`;
    case 'gust': return `Gusts up to ${formatSpeed(value, units)}`;
    case 'uv': return `UV index ${formatUv(value)}`;
    default: return '';
  }
}

// One-line summary for when every factor is good.
function goodSummary(hour, units) {
  const rain = hour.precipitation ?? 0;
  const gust = hour.wind_gusts_10m ?? 0;
  const wet = rain < 0.1 ? 'dry' : `light rain (${formatRain(rain, units)})`;
  const wind = gust < 20 ? 'light wind' : 'a bit breezy';
  return `Feels like ${formatTemp(hour.apparent_temperature, units)}, ${wet}, ${wind}.`;
}

function renderActivity(id, result, hour, { units, loading }) {
  const body = $(`${id}-body`);
  $(id).setAttribute('aria-busy', String(loading));
  if (!result) {
    body.innerHTML = loading
      ? '<p class="loading">Loading the rating…</p>'
      : '<p>No rating yet. The weather didn\'t load.</p>';
    return;
  }
  const items = result.reasons.length
    ? result.reasons.map((r) => `<li>${esc(formatReason(r, units))}</li>`).join('')
    : `<li>${esc(goodSummary(hour, units))}</li>`;
  body.innerHTML = `
    <p class="rating"><span class="rating-word level-${result.level}">${LEVEL_WORD[result.level]}</span></p>
    <p class="headline">${HEADLINES[result.level]}</p>
    <ul class="reasons">${items}</ul>`;
}

// ---------- Hourly strip ----------

// ---------- Page ----------

// The forecast object last drawn. A different object means new weather arrived (load or refresh);
// the same object means a re-render (units, loading flag), which must not replay the animations.
let shownForecast = null;

function animateArrival(forecast, previous, units) {
  const num = document.querySelector('#now .feels-num');
  const from = previous?.now.apparent_temperature;
  if (from == null) enter(num, { y: 6 });
  else countTo(num, from, forecast.now.apparent_temperature, (c) => formatTemp(c, units));
  document.querySelectorAll('.rating-word').forEach((word) => enter(word, { scale: 0.92, duration: 220 }));
}

export function render(state) {
  const { place, forecast } = state;
  const previous = shownForecast;
  const arrived = Boolean(forecast) && forecast !== previous;
  shownForecast = forecast;
  document.querySelectorAll('[data-units]').forEach((button) => {
    button.setAttribute('aria-pressed', String(button.dataset.units === state.units));
  });
  document.body.classList.toggle('is-empty', !place);
  $('intro').hidden = Boolean(place);
  $('now').hidden = !place;
  $('activities').hidden = !place;
  $('today').hidden = !place;
  if (!place) return;

  $('now-place').textContent = place.name;
  $('now-detail').textContent = placeDetail(place);
  renderNow(state);

  const now = forecast?.now;
  renderActivity('running', now && rateRunning(now), now, state);
  renderActivity('hiking', now && rateHiking(now, forecast.hours.slice(1)), now, state);
  renderHours(state, { arrived });
  if (arrived) animateArrival(forecast, previous, state.units);
}
