// All DOM rendering and state screens.
import { formatTemp, formatSpeed, formatRain, formatPercent, formatUv } from './units.js';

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
  $('now-error').hidden = !stale;
  $('refresh').disabled = loading;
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
      <div><dt>Temperature</dt><dd>${formatTemp(n.temperature_2m, units)}</dd></div>
      <div><dt>Rain</dt><dd>${formatRain(n.precipitation, units)}, ${formatPercent(n.precipitation_probability)} chance</dd></div>
      <div><dt>Wind</dt><dd>${formatSpeed(n.wind_speed_10m, units)}, gusts ${formatSpeed(n.wind_gusts_10m, units)}</dd></div>
      <div><dt>UV index</dt><dd>${formatUv(n.uv_index)}</dd></div>
    </dl>`;

  let stamp = `Updated ${placeClock(forecast)} local time`;
  if (loading) stamp = 'Refreshing…';
  else if (stale) stamp += ' (out of date)';
  $('now-updated').textContent = stamp;
  $('refresh').hidden = false;
}

export function render(state) {
  const { place } = state;
  document.body.classList.toggle('is-empty', !place);
  $('intro').hidden = Boolean(place);
  $('now').hidden = !place;
  if (!place) return;

  $('now-place').textContent = place.name;
  $('now-detail').textContent = placeDetail(place);
  renderNow(state);
}
