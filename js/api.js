// Open-Meteo requests and error mapping.

const GEOCODE_URL = 'https://geocoding-api.open-meteo.com/v1/search';
const FORECAST_URL = 'https://api.open-meteo.com/v1/forecast';

// Always the metric defaults (°C, km/h, mm). units.js converts for display.
const CURRENT_FIELDS = [
  'temperature_2m', 'apparent_temperature', 'relative_humidity_2m', 'precipitation',
  'weather_code', 'wind_speed_10m', 'wind_gusts_10m', 'uv_index', 'is_day',
];
const HOURLY_FIELDS = [
  'temperature_2m', 'apparent_temperature', 'precipitation_probability', 'precipitation',
  'weather_code', 'wind_speed_10m', 'wind_gusts_10m', 'uv_index', 'is_day',
];

export class ApiError extends Error {
  constructor(kind, message) {
    super(message);
    this.name = 'ApiError';
    this.kind = kind; // 'network' | 'http' | 'parse'
  }
}

async function getJson(url, signal) {
  let res;
  try {
    res = await fetch(url, { signal });
  } catch (err) {
    if (err.name === 'AbortError') throw err;
    throw new ApiError('network', 'Network request failed');
  }
  if (!res.ok) throw new ApiError('http', `HTTP ${res.status}`);
  try {
    return await res.json();
  } catch {
    throw new ApiError('parse', 'Response was not valid JSON');
  }
}

export async function searchPlaces(query, signal) {
  const params = new URLSearchParams({ name: query, count: '5', language: 'en', format: 'json' });
  const data = await getJson(`${GEOCODE_URL}?${params}`, signal);
  return (data.results || []).map((r) => ({
    name: r.name,
    admin1: r.admin1 || '',
    country: r.country || '',
    lat: r.latitude,
    lon: r.longitude,
  }));
}

export async function fetchForecast(lat, lon, signal) {
  const params = new URLSearchParams({
    latitude: String(lat),
    longitude: String(lon),
    timezone: 'auto',
    forecast_days: '1',
    current: CURRENT_FIELDS.join(','),
    hourly: HOURLY_FIELDS.join(','),
  });
  const data = await getJson(`${FORECAST_URL}?${params}`, signal);
  if (!data.current?.time || !Array.isArray(data.hourly?.time)) {
    throw new ApiError('parse', 'Forecast response is missing data');
  }
  return shapeForecast(data);
}

// Times from Open-Meteo (timezone=auto) are local to the place, e.g.
// "2026-11-24T14:15". `hours` runs from the place's current hour to 23:00.
// `now` is the current conditions plus that hour's rain chance, which
// `current` doesn't provide.
function shapeForecast(data) {
  const { current, hourly } = data;
  const all = hourly.time.map((time, i) => {
    const hour = { time };
    for (const field of HOURLY_FIELDS) hour[field] = hourly[field]?.[i] ?? null;
    return hour;
  });

  const currentHour = current.time.slice(0, 13);
  let start = all.findIndex((h) => h.time.slice(0, 13) >= currentHour);
  if (start === -1) start = all.length - 1;
  const hours = all.slice(start);

  const now = { ...hours[0], time: current.time };
  for (const field of CURRENT_FIELDS) {
    if (current[field] !== null && current[field] !== undefined) now[field] = current[field];
  }

  return {
    now,
    hours,
    utcOffset: Number(data.utc_offset_seconds) || 0,
    fetchedAt: Date.now(),
  };
}
