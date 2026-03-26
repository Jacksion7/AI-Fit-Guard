import { workoutGroups, workoutGroupsById, workoutExercisesById, getExercisesByGroupId } from '../data/workouts';
import { getBackendStatus } from './backendStatus';
import { API_BASE } from './apiClient';

const FORCE_LOCAL = import.meta?.env?.VITE_USE_LOCAL_DB === 'true';

const safeJson = async (res) => {
  if (!res.ok) return null;
  return await res.json();
};

export const fetchWorkoutGroups = async () => {
  if (FORCE_LOCAL) return workoutGroups;
  const status = await getBackendStatus();
  if (status?.ok === false || status?.dbOk === false) return workoutGroups;
  try {
    const res = await fetch(`${API_BASE}/workout-groups`, { credentials: 'include' });
    const data = await safeJson(res);
    if (Array.isArray(data) && data.length > 0) return data;
  } catch {
    //
  }
  return workoutGroups;
};

export const fetchExercisesByGroupId = async (groupId) => {
  if (FORCE_LOCAL) return getExercisesByGroupId(groupId);
  const status = await getBackendStatus();
  if (status?.ok === false || status?.dbOk === false) return getExercisesByGroupId(groupId);
  try {
    const url = new URL(`${API_BASE}/exercises`, window.location.origin);
    url.searchParams.set('groupId', groupId);
    const res = await fetch(url.toString(), { credentials: 'include' });
    const data = await safeJson(res);
    if (Array.isArray(data)) return data;
  } catch {
    //
  }
  return getExercisesByGroupId(groupId);
};

export const fetchExerciseById = async (exerciseId) => {
  if (FORCE_LOCAL) return workoutExercisesById[exerciseId] ?? null;
  const status = await getBackendStatus();
  if (status?.ok === false || status?.dbOk === false) return workoutExercisesById[exerciseId] ?? null;
  try {
    const res = await fetch(`${API_BASE}/exercises/${encodeURIComponent(exerciseId)}`, { credentials: 'include' });
    const data = await safeJson(res);
    if (data && typeof data === 'object') return data;
  } catch {
    //
  }
  return workoutExercisesById[exerciseId] ?? null;
};

export const getGroupByIdFallback = (groupId) => workoutGroupsById[groupId] ?? null;
