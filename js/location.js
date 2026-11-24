// Last-location storage. Storage failures are ignored: the app still works,
// it just won't remember the place next time.

const STORAGE_KEY = 'tg.lastLocation';

export function loadLastLocation() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const p = JSON.parse(raw);
    if (p && typeof p.name === 'string' && Number.isFinite(p.lat) && Number.isFinite(p.lon)) {
      return { name: p.name, admin1: p.admin1 || '', country: p.country || '', lat: p.lat, lon: p.lon };
    }
  } catch {
    // Unreadable or blocked storage: behave as if nothing was saved.
  }
  return null;
}

export function saveLastLocation({ name, admin1, country, lat, lon }) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ name, admin1, country, lat, lon }));
  } catch {
    // Storage full or blocked: skip remembering.
  }
}
