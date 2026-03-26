import React, { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { fetchExercisesByGroupId, getGroupByIdFallback } from '../services/workoutApi';
import { workoutGroups, getExercisesByGroupId } from '../data/workouts';

const WorkoutCatalog = () => {
  const { groupId } = useParams();
  const group = getGroupByIdFallback(groupId) ?? null;
  const [exercises, setExercises] = useState([]);
  const fallbackGroupId = workoutGroups[0]?.id ?? null;
  const resolvedGroupId = group?.id ?? fallbackGroupId;

  useEffect(() => {
    let mounted = true;
    if (!resolvedGroupId) return undefined;
    fetchExercisesByGroupId(resolvedGroupId).then((data) => {
      if (mounted) setExercises(Array.isArray(data) ? data : []);
    });
    return () => {
      mounted = false;
    };
  }, [resolvedGroupId]);
  const safeGroupId = useMemo(() => resolvedGroupId || 'workout', [resolvedGroupId]);
  const isInvalidGroup = !!groupId && !group;
  const fallbackExercises = useMemo(() => getExercisesByGroupId(resolvedGroupId), [resolvedGroupId]);

  return (
    <div className="space-y-6">
      <header className="border-b pb-4 flex items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-gray-800">{group?.name ?? 'Workouts'}</h1>
          <p className="text-gray-500 mt-2">{group?.description ?? 'Choose an exercise to start training.'}</p>
        </div>
        <Link
          to="/workout"
          className="text-sm font-semibold text-blue-600 hover:text-blue-800 transition"
        >
          Back to Body Areas
        </Link>
      </header>

      {isInvalidGroup && (
        <div className="bg-yellow-50 border border-yellow-200 text-yellow-800 rounded-lg px-4 py-3 text-sm">
          This group does not exist. Showing the first available group instead.
        </div>
      )}

      {exercises.length === 0 ? (
        <div className="bg-white p-6 rounded-xl shadow border border-gray-100 text-gray-500">
          No exercises found for this group yet.
        </div>
      ) : (
        <div className="grid md:grid-cols-2 gap-6">
          {(exercises.length ? exercises : fallbackExercises).map((e) => (
            <Link
              key={e.id}
              to={`/workout/${safeGroupId}/${e.id}`}
              className="bg-white p-6 rounded-xl shadow-lg border border-gray-100 hover:shadow-xl transition"
            >
              <div className="flex items-start justify-between gap-4">
                <div>
                  <h2 className="text-xl font-bold text-gray-800">{e.name}</h2>
                  <p className="text-gray-500 mt-2">{e.summary}</p>
                </div>
                <span className="text-gray-300 text-2xl">→</span>
              </div>

              <div className="mt-4 flex flex-wrap gap-2">
                <span className="text-xs bg-slate-100 text-slate-700 px-2 py-1 rounded-full">
                  {e.difficulty}
                </span>
                {e.movementPattern && (
                  <span className="text-xs bg-emerald-50 text-emerald-700 px-2 py-1 rounded-full">
                    {e.movementPattern}
                  </span>
                )}
                {(e.equipment || []).slice(0, 3).map((x) => (
                  <span
                    key={x}
                    className="text-xs bg-gray-100 text-gray-700 px-2 py-1 rounded-full"
                  >
                    {x}
                  </span>
                ))}
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
};

export default WorkoutCatalog;
