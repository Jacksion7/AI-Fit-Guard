import React, { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { getGroupByIdFallback } from '../services/workoutApi';
import { fetchExerciseById } from '../services/workoutApi';

const DemoVideo = ({ demoVideo }) => {
  if (!demoVideo || demoVideo.type === 'placeholder') {
    return (
      <div className="bg-gray-50 border border-gray-200 rounded-xl overflow-hidden">
        <div className="w-full aspect-video flex items-center justify-center">
          <div className="text-center px-6">
            <p className="text-gray-700 font-semibold">Standard demo video</p>
            <p className="text-gray-500 text-sm mt-1">Add a video source in the exercise database to enable playback.</p>
          </div>
        </div>
      </div>
    );
  }

  if (demoVideo.type === 'youtube' && demoVideo.embedUrl) {
    return (
      <div className="bg-black rounded-xl overflow-hidden shadow border border-gray-100">
        <iframe
          className="w-full aspect-video"
          src={demoVideo.embedUrl}
          title={demoVideo.title || 'Standard demo video'}
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
          referrerPolicy="strict-origin-when-cross-origin"
          allowFullScreen
        />
      </div>
    );
  }

  if ((demoVideo.type === 'url' || demoVideo.type === 'file') && demoVideo.src) {
    return (
      <div className="bg-black rounded-xl overflow-hidden shadow border border-gray-100">
        <video
          className="w-full aspect-video"
          controls
          preload="metadata"
          src={demoVideo.src}
          poster={demoVideo.poster || undefined}
        />
      </div>
    );
  }

  return (
    <div className="bg-gray-50 border border-gray-200 rounded-xl overflow-hidden">
      <div className="w-full aspect-video flex items-center justify-center">
        <div className="text-center px-6">
          <p className="text-gray-700 font-semibold">Standard demo video</p>
          <p className="text-gray-500 text-sm mt-1">This exercise has a demoVideo field, but no valid source is set.</p>
        </div>
      </div>
    </div>
  );
};

const BulletList = ({ items }) => {
  if (!Array.isArray(items) || items.length === 0) return null;
  return (
    <ul className="list-disc pl-5 space-y-1 text-gray-600">
      {items.map((x, idx) => (
        <li key={`${idx}-${x}`}>{x}</li>
      ))}
    </ul>
  );
};

const InfoPills = ({ items }) => {
  if (!Array.isArray(items) || items.length === 0) return null;
  return (
    <div className="flex flex-wrap gap-2">
      {items.map((x) => (
        <span key={x} className="text-xs bg-slate-100 text-slate-700 px-2 py-1 rounded-full">
          {x}
        </span>
      ))}
    </div>
  );
};

const WorkoutExerciseDetail = () => {
  const { groupId, exerciseId } = useParams();
  const group = getGroupByIdFallback(groupId) ?? null;
  const [exercise, setExercise] = useState(null);

  const safeGroupId = useMemo(() => {
    if (!exercise?.groupId) return groupId;
    return exercise.groupId;
  }, [exercise, groupId]);

  useEffect(() => {
    let mounted = true;
    if (!exerciseId) return undefined;
    fetchExerciseById(exerciseId).then((data) => {
      if (mounted) setExercise(data || null);
    });
    return () => {
      mounted = false;
    };
  }, [exerciseId]);

  if (!exercise) {
    return (
      <div className="space-y-6">
        <header className="border-b pb-4">
          <h1 className="text-3xl font-bold text-gray-800">Exercise not found</h1>
          <p className="text-gray-500 mt-2">The requested exercise does not exist in the catalog.</p>
        </header>
        <Link to="/workout" className="text-blue-600 hover:text-blue-800 font-semibold">
          Back to Body Areas
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <header className="border-b pb-4 flex items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-gray-800">{exercise.name}</h1>
          <p className="text-gray-500 mt-2">{exercise.summary}</p>
        </div>
        <div className="flex items-center gap-3">
          <Link
            to={`/workout/${safeGroupId}`}
            className="text-sm font-semibold text-blue-600 hover:text-blue-800 transition"
          >
            Back to {group?.name ?? 'Catalog'}
          </Link>
          <Link
            to={`/workout/session/${exercise.id}`}
            className="bg-emerald-600 hover:bg-emerald-700 text-white px-4 py-2 rounded-lg font-semibold transition"
          >
            Start
          </Link>
        </div>
      </header>

      <div className="bg-white p-6 rounded-xl shadow-lg border border-gray-100">
        <div className="flex items-center justify-between gap-4 mb-4">
          <h2 className="text-xl font-bold text-gray-800">Quick Facts</h2>
          <span className="text-xs text-gray-400">Use these as starting guidelines</span>
        </div>
        <div className="grid md:grid-cols-2 gap-4">
          <div>
            <p className="text-xs uppercase tracking-wider text-gray-400">Difficulty</p>
            <p className="text-sm font-semibold text-gray-800 mt-1">{exercise.difficulty ?? '—'}</p>
          </div>
          <div>
            <p className="text-xs uppercase tracking-wider text-gray-400">Movement Pattern</p>
            <p className="text-sm font-semibold text-gray-800 mt-1">{exercise.movementPattern ?? '—'}</p>
          </div>
          <div>
            <p className="text-xs uppercase tracking-wider text-gray-400">Sets × Reps</p>
            <p className="text-sm font-semibold text-gray-800 mt-1">
              {exercise.recommendedSets ?? '—'} × {exercise.recommendedReps ?? '—'}
            </p>
          </div>
          <div>
            <p className="text-xs uppercase tracking-wider text-gray-400">Rest</p>
            <p className="text-sm font-semibold text-gray-800 mt-1">
              {typeof exercise.restSeconds === 'number' ? `${exercise.restSeconds} sec` : '—'}
            </p>
          </div>
          <div>
            <p className="text-xs uppercase tracking-wider text-gray-400">Tempo</p>
            <p className="text-sm font-semibold text-gray-800 mt-1">{exercise.tempo ?? '—'}</p>
          </div>
          <div>
            <p className="text-xs uppercase tracking-wider text-gray-400">Equipment</p>
            <div className="mt-2">
              <InfoPills items={exercise.equipment || []} />
            </div>
          </div>
        </div>
      </div>

      <div className="bg-white p-6 rounded-xl shadow-lg border border-gray-100">
        <div className="flex items-center justify-between gap-4 mb-3">
          <h2 className="text-xl font-bold text-gray-800">Standard Demo Video</h2>
          {exercise.demoVideo?.credit && (
            <span className="text-xs text-gray-400">{exercise.demoVideo.credit}</span>
          )}
        </div>
        <DemoVideo demoVideo={exercise.demoVideo} />
      </div>

      <div className="grid lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          <div className="bg-white p-6 rounded-xl shadow-lg border border-gray-100">
            <h2 className="text-xl font-bold text-gray-800 mb-3">Tutorial</h2>
            <BulletList items={exercise.tutorialSteps} />
            {(!exercise.tutorialSteps || exercise.tutorialSteps.length === 0) && (
              <p className="text-gray-500">Tutorial steps will be added soon.</p>
            )}
          </div>

          <div className="bg-white p-6 rounded-xl shadow-lg border border-gray-100">
            <h2 className="text-xl font-bold text-gray-800 mb-3">Key Cues</h2>
            <BulletList items={exercise.keyCues} />
            {(!exercise.keyCues || exercise.keyCues.length === 0) && (
              <p className="text-gray-500">Key cues will be added soon.</p>
            )}
          </div>

          {Array.isArray(exercise.setup) && exercise.setup.length > 0 && (
            <div className="bg-white p-6 rounded-xl shadow-lg border border-gray-100">
              <h2 className="text-xl font-bold text-gray-800 mb-3">Setup</h2>
              <BulletList items={exercise.setup} />
            </div>
          )}

          <div className="bg-white p-6 rounded-xl shadow-lg border border-gray-100">
            <h2 className="text-xl font-bold text-gray-800 mb-3">Common Mistakes</h2>
            <BulletList items={exercise.commonMistakes} />
            {(!exercise.commonMistakes || exercise.commonMistakes.length === 0) && (
              <p className="text-gray-500">Common mistakes will be added soon.</p>
            )}
          </div>

          {Array.isArray(exercise.variations) && exercise.variations.length > 0 && (
            <div className="bg-white p-6 rounded-xl shadow-lg border border-gray-100">
              <h2 className="text-xl font-bold text-gray-800 mb-3">Variations</h2>
              <BulletList items={exercise.variations} />
            </div>
          )}

          {Array.isArray(exercise.progressions) && exercise.progressions.length > 0 && (
            <div className="bg-white p-6 rounded-xl shadow-lg border border-gray-100">
              <h2 className="text-xl font-bold text-gray-800 mb-3">Progressions</h2>
              <BulletList items={exercise.progressions} />
            </div>
          )}

          {Array.isArray(exercise.regressions) && exercise.regressions.length > 0 && (
            <div className="bg-white p-6 rounded-xl shadow-lg border border-gray-100">
              <h2 className="text-xl font-bold text-gray-800 mb-3">Regressions</h2>
              <BulletList items={exercise.regressions} />
            </div>
          )}

          {Array.isArray(exercise.cautions) && exercise.cautions.length > 0 && (
            <div className="bg-white p-6 rounded-xl shadow-lg border border-gray-100">
              <h2 className="text-xl font-bold text-gray-800 mb-3">Cautions</h2>
              <BulletList items={exercise.cautions} />
            </div>
          )}
        </div>

        <aside className="space-y-6">
          <div className="bg-white p-6 rounded-xl shadow-lg border border-gray-100">
            <h3 className="text-sm font-bold uppercase tracking-wider text-gray-500 mb-3">Overview</h3>
            <div className="space-y-3 text-sm">
              <div className="flex justify-between">
                <span className="text-gray-500">Body area</span>
                <span className="font-semibold text-gray-800">{group?.name ?? exercise.groupId}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">Difficulty</span>
                <span className="font-semibold text-gray-800">{exercise.difficulty ?? 'unknown'}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">Recommended standard</span>
                <span className="font-semibold text-gray-800">{exercise.standardId ?? 'squat'}</span>
              </div>
            </div>
          </div>

          <div className="bg-white p-6 rounded-xl shadow-lg border border-gray-100">
            <h3 className="text-sm font-bold uppercase tracking-wider text-gray-500 mb-3">Target Muscles</h3>
            {Array.isArray(exercise.primaryMuscles) && exercise.primaryMuscles.length > 0 && (
              <>
                <p className="text-xs uppercase tracking-wider text-gray-400 mb-2">Primary</p>
                <InfoPills items={exercise.primaryMuscles} />
              </>
            )}
            {Array.isArray(exercise.secondaryMuscles) && exercise.secondaryMuscles.length > 0 && (
              <>
                <p className="text-xs uppercase tracking-wider text-gray-400 mt-4 mb-2">Secondary</p>
                <InfoPills items={exercise.secondaryMuscles} />
              </>
            )}
            {(!exercise.primaryMuscles || exercise.primaryMuscles.length === 0) &&
              (!exercise.secondaryMuscles || exercise.secondaryMuscles.length === 0) && (
                <p className="text-gray-500 text-sm">Targets will be added soon.</p>
              )}
          </div>

          <div className="bg-white p-6 rounded-xl shadow-lg border border-gray-100">
            <h3 className="text-sm font-bold uppercase tracking-wider text-gray-500 mb-3">Equipment</h3>
            <div className="flex flex-wrap gap-2">
              {(exercise.equipment || []).map((x) => (
                <span key={x} className="text-xs bg-gray-100 text-gray-700 px-2 py-1 rounded-full">
                  {x}
                </span>
              ))}
              {(!exercise.equipment || exercise.equipment.length === 0) && (
                <p className="text-gray-500 text-sm">No equipment listed.</p>
              )}
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
};

export default WorkoutExerciseDetail;
