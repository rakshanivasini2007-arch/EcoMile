const { geocodeLocations, getDirections } = require('../utils/openRouteService');
const { calculateForTrip } = require('../utils/emissions');

async function searchLocations(req, res, next) {
  try {
    const { q, limit, country, focusLat, focusLon } = req.query;
    const locations = await geocodeLocations({
      query: q,
      limit,
      country,
      focusLat,
      focusLon,
    });

    return res.status(200).json({
      success: true,
      data: {
        query: q,
        count: locations.length,
        locations,
      },
    });
  } catch (err) {
    return next(err);
  }
}

async function calculateRoute(req, res, next) {
  try {
    const { origin, destination, mode, profile } = req.body;
    const route = await getDirections({
      origin,
      destination,
      mode,
      profile,
    });

    let metrics = null;
    if (route.distanceKm > 0 && mode) {
      try {
        metrics = await calculateForTrip(route.distanceKm, mode);
      } catch {
        metrics = null;
      }
    }

    return res.status(200).json({
      success: true,
      data: {
        route,
        metrics,
      },
    });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  searchLocations,
  calculateRoute,
};
