// Open-Meteo requests and error mapping.

const GEOCODE_URL = 'https://geocoding-api.open-meteo.com/v1/search';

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
