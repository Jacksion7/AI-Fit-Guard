import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { fetchWorkoutGroups } from '../services/workoutApi';

const WorkoutSelect = () => {
  const [groups, setGroups] = useState([]);

  useEffect(() => {
    let mounted = true;
    fetchWorkoutGroups().then((data) => {
      if (mounted) setGroups(Array.isArray(data) ? data : []);
    });
    return () => {
      mounted = false;
    };
  }, []);

  return (
    <div className="space-y-6">
      <header className="border-b pb-4">
        <h1 className="text-3xl font-bold text-gray-800">Choose a Body Area</h1>
        <p className="text-gray-500 mt-2">Select a primary muscle group to browse workouts.</p>
      </header>

      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
        {groups.map((g) => (
          <Link
            key={g.id}
            to={`/workout/${g.id}`}
            className="bg-white p-6 rounded-xl shadow-lg border border-gray-100 hover:shadow-xl transition flex flex-col"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-xl font-bold text-gray-800">{g.name}</h2>
              <span className="text-gray-300 text-2xl">→</span>
            </div>
            <p className="text-gray-500 mt-3">{g.description}</p>
          </Link>
        ))}
      </div>
    </div>
  );
};

export default WorkoutSelect;
