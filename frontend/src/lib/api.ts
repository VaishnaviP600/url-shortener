import axios from 'axios';

const api = axios.create({
  baseURL: 'http://localhost:8000/api',
  headers: { 'Content-Type': 'application/json' },
});

// Attach JWT on every request
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Handle 401 globally
api.interceptors.response.use(
  (res) => res,
  (err) => {
    if (err.response?.status === 401) {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      window.location.href = '/login';
    }
    return Promise.reject(err);
  }
);

export default api;

// ── Auth ──────────────────────────────────────────────────────────
export const authApi = {
  register: (data: { email: string; username: string; password: string }) =>
    api.post('/auth/register', data),

  login: (data: { email: string; password: string }) =>
    api.post('/auth/login', data),
};

// ── URLs ──────────────────────────────────────────────────────────
export const urlsApi = {
  shorten: (data: {
    original_url: string;
    custom_code?: string;
    title?: string;
    expires_at?: string;
    click_limit?: number;
  }) => api.post('/urls/shorten', data),

  getMyUrls: () => api.get('/urls/my-urls'),

  getUrl: (id: string) => api.get(`/urls/${id}`),

  updateUrl: (id: string, data: {
    title?: string;
    is_active?: boolean;
    expires_at?: string;
    click_limit?: number;
  }) => api.patch(`/urls/${id}`, data),

  deleteUrl: (id: string) => api.delete(`/urls/${id}`),
};

// ── Analytics ─────────────────────────────────────────────────────
export const analyticsApi = {
  getUrlAnalytics: (id: string) => api.get(`/analytics/${id}`),
  getClicks: (id: string, limit = 100, offset = 0) =>
    api.get(`/analytics/${id}/clicks?limit=${limit}&offset=${offset}`),
  getDashboard: () => api.get('/analytics/dashboard/summary'),
};
