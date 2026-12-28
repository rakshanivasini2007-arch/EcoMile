const dotenv = require('dotenv');
dotenv.config();

const clientUrls = (process.env.CLIENT_URL || 'http://localhost:5173')
  .split(',')
  .map((url) => url.trim())
  .filter(Boolean);

const env = {
  port: Number(process.env.PORT) || 5000,
  nodeEnv: process.env.NODE_ENV || 'development',
  jwtSecret: process.env.JWT_SECRET || 'ecomile-fallback-dev-secret-change-me',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  clientUrls,
  orsApiKey: (process.env.ORS_API_KEY || '').trim(),
  orsBaseUrl: (process.env.ORS_BASE_URL || 'https://api.openrouteservice.org').replace(
    /\/+$/,
    ''
  ),
};

module.exports = env;
