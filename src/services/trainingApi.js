import { apiFetch } from './apiClient';

export const startTrainingSession = async ({ exerciseId, standardId }) => {
  return await apiFetch('/training/sessions', {
    method: 'POST',
    body: JSON.stringify({ exerciseId, standardId }),
  });
};

export const finishTrainingSession = async (id, payload) => {
  return await apiFetch(`/training/sessions/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  });
};

export const listTrainingSessions = async ({ limit = 20 } = {}) => {
  const qs = new URLSearchParams();
  qs.set('limit', String(limit));
  return await apiFetch(`/training/sessions?${qs.toString()}`);
};

export const getTrainingSession = async (id) => {
  return await apiFetch(`/training/sessions/${encodeURIComponent(id)}`);
};

