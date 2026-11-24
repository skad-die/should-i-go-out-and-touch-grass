// All DOM rendering and state screens.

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

export function locateMessage(text, { retry = false } = {}) {
  $('locate-status').textContent = text;
  $('locate-retry').hidden = !retry;
}

export function render(state) {
  const { place } = state;
  document.body.classList.toggle('is-empty', !place);
  $('intro').hidden = Boolean(place);
  $('now').hidden = !place;
  if (!place) return;

  $('now-place').textContent = place.name;
  $('now-detail').textContent = placeDetail(place);
}
