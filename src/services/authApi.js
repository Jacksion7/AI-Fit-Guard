import { apiFetch, setAuthToken } from './apiClient';

export const register = async ({ email, password }) => {
  const res = await apiFetch('/auth/register', {
    method: 'POST',
    body: JSON.stringify({ email, password }),
  });
  if (res?.token) setAuthToken(res.token);
  return res;
};

export const login = async ({ email, password }) => {
  const res = await apiFetch('/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email, password }),
  });
  if (res?.token) setAuthToken(res.token);
  return res;
};

export const me = async () => {
  return await apiFetch('/auth/me');
};

export const logout = () => {
  setAuthToken(null);
};

