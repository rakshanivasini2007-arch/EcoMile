const env = require('../config/env');
const { AppError } = require('../middleware/errorHandler');
const { roundTo } = require('./emissions');

const ORS_TIMEOUT_MS = 10000;

const MODE_TO_ORS_PROFILE = {
  car: 'driving-car',
  ev: 'driving-car',
  bike: 'driving-car',
  bus: 'driving-car',
  metro: 'driving-car',
  cycle: 'cycling-regular',
  walk: 'foot-walking',
};

const ALLOWED_PROFILES = new Set([
  'driving-car',
  'cycling-regular',
  'foot-walking',
]);

function resolveProfile(mode, explicitProfile) {
  if (explicitProfile && ALLOWED_PROFILES.has(explicitProfile)) {
    return explicitProfile;
  }
  return MODE_TO_ORS_PROFILE[mode] || 'driving-car';
}

function formatDuration(totalSeconds) {
  const secs = Math.max(0, Math.round(Number(totalSeconds) || 0));
  const hours = Math.floor(secs / 3600);
  const minutes = Math.round((secs % 3600) / 60);

  if (hours > 0) {
    return minutes > 0 ? `${hours} hr ${minutes} min` : `${hours} hr`;
  }
  if (minutes > 0) {
    return `${minutes} min`;
  }
  return '< 1 min';
}

function requireOrsKey() {
  if (!env.orsApiKey) {
    throw new AppError(
      'OpenRouteService API key is not configured on the server.',
      503
    );
  }
  return env.orsApiKey;
}

async function fetchOrs(url, options = {}) {
  const apiKey = requireOrsKey();
  let response;

  try {
    response = await fetch(url, {
      ...options,
      headers: {
        Authorization: apiKey,
        Accept: 'application/json, application/geo+json;charset=UTF-8',
        ...(options.headers || {}),
      },
      signal: AbortSignal.timeout(ORS_TIMEOUT_MS),
    });
  } catch (err) {
    if (err.name === 'TimeoutError' || err.name === 'AbortError') {
      throw new AppError(
        'Location/routing service timed out. Please try again.',
        504
      );
    }
    throw new AppError(
      'Unable to reach OpenRouteService. Please check your network or try manual entry.',
      502
    );
  }

  let data = null;
  try {
    data = await response.json();
  } catch {
    data = null;
  }

  if (!response.ok) {
    const upstreamMsg =
      data?.error?.message ||
      data?.geocoding?.errors?.[0] ||
      (typeof data?.error === 'string' ? data.error : null);

    if (response.status === 410) {
      return { features: [] };
    }
    if (response.status === 401 || response.status === 403) {
      throw new AppError(
        'Routing service authentication failed. Please verify ORS_API_KEY on the server.',
        502
      );
    }
    if (response.status === 429) {
      throw new AppError(
        'Routing API rate limit reached. Please wait a moment and try again.',
        429
      );
    }
    if (response.status === 404) {
      throw new AppError(
        upstreamMsg || 'No route could be found between the selected locations.',
        404
      );
    }
    if (response.status === 400) {
      throw new AppError(
        upstreamMsg || 'Invalid location or routing parameters.',
        400
      );
    }
    throw new AppError(
      upstreamMsg || `Routing service error (status ${response.status}).`,
      502
    );
  }

  return data;
}

async function geocodeLocations({
  query,
  limit = 6,
  country = 'IN',
  focusLat,
  focusLon,
}) {
  const params = new URLSearchParams({
    text: query.trim(),
    size: String(Math.min(10, Math.max(1, Number(limit) || 6))),
  });

  if (country && country.trim() && country.trim().toUpperCase() !== 'ALL') {
    params.set('boundary.country', country.trim().toUpperCase());
  }

  if (Number.isFinite(focusLat) && Number.isFinite(focusLon)) {
    params.set('focus.point.lat', String(focusLat));
    params.set('focus.point.lon', String(focusLon));
  }

  const url = `${env.orsBaseUrl}/geocode/search?${params.toString()}`;
  const data = await fetchOrs(url, { method: 'GET' });
  const features = Array.isArray(data?.features) ? data.features : [];

  return features
    .filter(
      (f) =>
        Array.isArray(f?.geometry?.coordinates) &&
        f.geometry.coordinates.length >= 2
    )
    .map((f) => {
      const [lon, lat] = f.geometry.coordinates;
      const props = f.properties || {};
      return {
        id: props.id || props.gid || `${lat},${lon}`,
        name: props.name || props.label || query.trim(),
        label: props.label || props.name || query.trim(),
        locality: props.locality || props.county || props.localadmin || '',
        region: props.region || props.macroregion || '',
        country: props.country || '',
        layer: props.layer || '',
        lon: roundTo(lon, 6),
        lat: roundTo(lat, 6),
      };
    });
}

async function getDirections({ origin, destination, mode = 'car', profile }) {
  const resolvedProfile = resolveProfile(mode, profile);
  const url = `${env.orsBaseUrl}/v2/directions/${resolvedProfile}`;

  const data = await fetchOrs(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      coordinates: [
        [origin.lon, origin.lat],
        [destination.lon, destination.lat],
      ],
      instructions: false,
      units: 'm',
    }),
  });

  const route = data?.routes?.[0];
  const summary = route?.summary;

  if (!summary || !Number.isFinite(summary.distance)) {
    throw new AppError(
      'No drivable/walkable route was found between those two locations.',
      404
    );
  }

  const distanceMeters = Math.round(summary.distance);
  const distanceKm = roundTo(distanceMeters / 1000, 2);
  const durationSeconds = Math.round(summary.duration || 0);
  const durationMinutes = Math.max(1, Math.round(durationSeconds / 60));

  return {
    profile: resolvedProfile,
    mode,
    isProxyProfile:
      resolvedProfile === 'driving-car' &&
      ['bus', 'metro', 'bike'].includes(mode),
    distanceMeters,
    distanceKm,
    durationSeconds,
    durationMinutes,
    durationText: formatDuration(durationSeconds),
    bbox: route.bbox || null,
  };
}

module.exports = {
  MODE_TO_ORS_PROFILE,
  geocodeLocations,
  getDirections,
  formatDuration,
};