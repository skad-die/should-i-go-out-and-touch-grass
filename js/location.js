// Geolocation wrapper and last-location storage. Storage failures are ignored:
// the app still works, it just won't remember the place next time.

const STORAGE_KEY = 'tg.lastLocation';

// Geolocation needs the API and a secure context (HTTPS or localhost).
export function canGeolocate() {
  return 'geolocation' in navigator && window.isSecureContext !== false;
}

// Only call this from a user click. Rejects with the GeolocationPositionError
// (code 1 denied, 2 unavailable, 3 timeout).
export function getPosition() {
  return new Promise((resolve, reject) => {
    navigator.geolocation.getCurrentPosition(
      (pos) => resolve({ lat: pos.coords.latitude, lon: pos.coords.longitude }),
      reject,
      { timeout: 10000, maximumAge: 600000 },
    );
  });
}

// Geocoding is search-only, so a device position gets a generic name.
// The detail line falls back to the coordinates when admin1/country are empty.
export function placeFromCoords(lat, lon) {
  return { name: 'Your location', admin1: '', country: '', lat, lon };
}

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
