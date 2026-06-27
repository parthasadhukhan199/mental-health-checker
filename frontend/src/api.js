// src/api.js — Centralized API client
const API_BASE = 'http://127.0.0.1:8000'; // Changed from localhost to 127.0.0.1 since IPv6 can cause issues on windows

function getToken() {
  return localStorage.getItem('mindpulse_token');
}

async function request(path, options = {}) {
  const token = getToken();
  const headers = {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...(options.headers || {}),
  };

  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
  });

  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: res.statusText }));
    throw new Error(err.detail || 'Request failed');
  }

  return res.json();
}

export const api = {
  // Auth
  register: (data) => request('/api/auth/register', { method: 'POST', body: JSON.stringify(data) }),
  login: (data) => request('/api/auth/login', { method: 'POST', body: JSON.stringify(data) }),
  anonymous: () => request('/api/auth/anonymous', { method: 'POST' }),

  // Tests
  submitTest1: (data) => request('/api/checkin/test1', { method: 'POST', body: JSON.stringify(data) }),
  submitTest2: (data) => request('/api/checkin/test2', { method: 'POST', body: JSON.stringify(data) }),
  analyzeface: (imageBase64) => request('/api/analyze/face', { method: 'POST', body: JSON.stringify({ image_base64: imageBase64 }) }),

  // Daily Score
  computeDailyScore: () => request('/api/daily-score', { method: 'POST' }),
  getTodayStatus: () => request('/api/today-status'),

  // Reports
  getReport30Day: () => request('/api/report/30day'),
  getProgress: () => request('/api/report/progress'),

  // Dashboard
  getDashboard: () => request('/api/dashboard'),
};
