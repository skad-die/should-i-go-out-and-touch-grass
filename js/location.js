const STORAGE_KEY = 'tg.lastLocation';

export function canGeolocate() {
  return 'geolocation' in navigator && window.isSecureContext !== false;
}

// Call only from a user click.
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
    // storage blocked or corrupt
  }
  return null;
}

export function saveLastLocation({ name, admin1, country, lat, lon }) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ name, admin1, country, lat, lon }));
  } catch {
    // storage blocked
  }
}
