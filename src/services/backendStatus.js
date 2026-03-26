import { API_BASE } from './apiClient';

let cached = null;
let cachedAt = 0;

export const getBackendStatus = async () => {
  const now = Date.now();
  if (cached && now - cachedAt < 5000) return cached;

  try {
    const res = await fetch(`${API_BASE}/health`, { credentials: 'include' });
    if (!res.ok) {
      cached = { ok: false, dbOk: false };
      cachedAt = now;
      return cached;
    }
    const data = await res.json();
    cached = data;
    cachedAt = now;
    return data;
  } catch {
    cached = { ok: false, dbOk: false };
    cachedAt = now;
    return cached;
  }
};
