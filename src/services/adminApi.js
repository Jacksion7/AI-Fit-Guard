import { apiFetch } from './apiClient';

export const adminMe = async () => {
  return await apiFetch('/admin/me');
};

export const upsertWorkoutGroup = async (id, payload) => {
  return await apiFetch(`/admin/workout-groups/${encodeURIComponent(id)}`, {
    method: 'PUT',
    body: JSON.stringify(payload),
  });
};

export const deleteWorkoutGroup = async (id) => {
  return await apiFetch(`/admin/workout-groups/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  });
};

export const upsertExercise = async (id, payload) => {
  return await apiFetch(`/admin/exercises/${encodeURIComponent(id)}`, {
    method: 'PUT',
    body: JSON.stringify(payload),
  });
};

export const deleteExercise = async (id) => {
  return await apiFetch(`/admin/exercises/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  });
};

export const upsertMotionStandard = async (id, payload) => {
  return await apiFetch(`/admin/motion-standards/${encodeURIComponent(id)}`, {
    method: 'PUT',
    body: JSON.stringify(payload),
  });
};

export const deleteMotionStandard = async (id) => {
  return await apiFetch(`/admin/motion-standards/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  });
};
