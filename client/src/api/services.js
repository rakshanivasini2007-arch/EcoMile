import { apiRequest, downloadCsv } from './client';

export const authApi = {
  register: (payload) =>
    apiRequest('/auth/register', { method: 'POST', body: JSON.stringify(payload) }),
  login: (payload) =>
    apiRequest('/auth/login', { method: 'POST', body: JSON.stringify(payload) }),
  logout: () => apiRequest('/auth/logout', { method: 'POST' }),
  me: () => apiRequest('/auth/me'),
};

export const factorApi = {
  list: () => apiRequest('/emission-factors'),
  compare: (distanceKm) =>
    apiRequest('/emission-factors/compare', {
      method: 'POST',
      body: JSON.stringify({ distanceKm }),
    }),
};

export const dashboardApi = {
  summary: () => apiRequest('/dashboard/summary'),
  analytics: (range = 'weekly') => apiRequest(`/dashboard/analytics?range=${range}`),
};

export const tripApi = {
  list: (params = {}) => {
    const qs = new URLSearchParams();
    Object.entries(params).forEach(([key, val]) => {
      if (val !== undefined && val !== null && val !== '') {
        qs.set(key, String(val));
      }
    });
    return apiRequest(`/trips?${qs.toString()}`);
  },
  get: (id) => apiRequest(`/trips/${id}`),
  create: (payload) =>
    apiRequest('/trips', { method: 'POST', body: JSON.stringify(payload) }),
  update: (id, payload) =>
    apiRequest(`/trips/${id}`, { method: 'PUT', body: JSON.stringify(payload) }),
  remove: (id) => apiRequest(`/trips/${id}`, { method: 'DELETE' }),
  exportCsv: (params = {}) => {
    const qs = new URLSearchParams();
    Object.entries(params).forEach(([key, val]) => {
      if (val !== undefined && val !== null && val !== '') {
        qs.set(key, String(val));
      }
    });
    const suffix = qs.toString() ? `?${qs.toString()}` : '';
    return downloadCsv(`/trips/export${suffix}`);
  },
};

export const rewardApi = {
  overview: () => apiRequest('/rewards'),
  leaderboard: () => apiRequest('/rewards/leaderboard'),
  redeem: (id) => apiRequest(`/rewards/${id}/redeem`, { method: 'POST' }),
};

export const userApi = {
  profile: () => apiRequest('/users/profile'),
  updateProfile: (payload) =>
    apiRequest('/users/profile', { method: 'PUT', body: JSON.stringify(payload) }),
  changePassword: (payload) =>
    apiRequest('/users/password', { method: 'PUT', body: JSON.stringify(payload) }),
  clearTrips: () => apiRequest('/users/trips', { method: 'DELETE' }),
};

export const adminApi = {
  stats: () => apiRequest('/admin/stats'),
  users: () => apiRequest('/admin/users'),
  updateFactor: (id, payload) =>
    apiRequest(`/admin/emission-factors/${id}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),
};

export const routingApi = {
  geocode: (q, params = {}) => {
    const qs = new URLSearchParams({ q: String(q) });
    Object.entries(params).forEach(([key, val]) => {
      if (val !== undefined && val !== null && val !== '') {
        qs.set(key, String(val));
      }
    });
    return apiRequest(`/routing/geocode?${qs.toString()}`);
  },
  directions: (payload) =>
    apiRequest('/routing/directions', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
};
