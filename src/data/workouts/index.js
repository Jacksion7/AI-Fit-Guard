import { workoutGroups as manualGroups, workoutExercises as manualExercises } from './catalog.js';
import { freeExerciseExercises } from './freeExerciseCatalog.js';

const mergeExercises = (primary, secondary) => {
  const byId = new Map();
  for (const ex of primary) byId.set(ex.id, ex);
  for (const ex of secondary) {
    if (!byId.has(ex.id)) byId.set(ex.id, ex);
  }
  return Array.from(byId.values());
};

const workoutGroups = manualGroups;
const workoutExercises = mergeExercises(
  manualExercises,
  Array.isArray(freeExerciseExercises) ? freeExerciseExercises : [],
);

export { workoutGroups, workoutExercises };

export const workoutGroupsById = workoutGroups.reduce((acc, g) => {
  acc[g.id] = g;
  return acc;
}, {});

export const workoutExercisesById = workoutExercises.reduce((acc, e) => {
  acc[e.id] = e;
  return acc;
}, {});

export const getExercisesByGroupId = (groupId) =>
  workoutExercises.filter((e) => e.groupId === groupId);

export * from './catalog.js';
