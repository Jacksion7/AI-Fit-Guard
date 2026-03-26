export const API_BASE = (import.meta?.env?.VITE_API_BASE || '/api').replace(/\/$/, '');

export const getAuthToken = () => {
  try {
    return localStorage.getItem('auth_token');
  } catch {
    return null;
  }
};

export const setAuthToken = (token) => {
  try {
    if (!token) localStorage.removeItem('auth_token');
    else localStorage.setItem('auth_token', token);
  } catch {
    //
  }
};

export const getAdminKey = () => {
  try {
    return sessionStorage.getItem('admin_key');
  } catch {
    return null;
  }
};

export const setAdminKey = (key) => {
  try {
    if (!key) sessionStorage.removeItem('admin_key');
    else sessionStorage.setItem('admin_key', key);
  } catch {
    //
  }
};

export const apiFetch = async (path, options = {}) => {
  const token = getAuthToken();
  const adminKey = getAdminKey();
  const headers = new Headers(options.headers || {});
  if (!headers.has('Content-Type') && options.body != null && !(options.body instanceof FormData)) {
    headers.set('Content-Type', 'application/json');
  }
  if (token && !headers.has('Authorization')) {
    headers.set('Authorization', `Bearer ${token}`);
  }
  if (adminKey && !headers.has('x-admin-key')) {
    headers.set('x-admin-key', adminKey);
  }
  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
    credentials: 'include',
  });
  if (res.status === 204) return null;
  const text = await res.text();
  const data = text ? JSON.parse(text) : null;
  if (!res.ok) {
    const err = new Error(data?.error || 'api_error');
    err.status = res.status;
    err.data = data;
    throw err;
  }
  return data;
};
