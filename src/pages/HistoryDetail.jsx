import React, { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { getTrainingSession } from '../services/trainingApi';
import { fetchExerciseById } from '../services/workoutApi';

const HistoryDetail = () => {
  const { id } = useParams();
  const [session, setSession] = useState(null);
  const [exercise, setExercise] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let mounted = true;
    const run = async () => {
      setLoading(true);
      setError('');
      try {
        const s = await getTrainingSession(id);
        if (!mounted) return;
        setSession(s);
        if (s?.exerciseId) {
          fetchExerciseById(s.exerciseId).then((e) => {
            if (mounted) setExercise(e);
          });
        }
      } catch (err) {
        if (!mounted) return;
        setError(err?.data?.error || err?.message || 'failed');
      } finally {
        if (mounted) setLoading(false);
      }
    };
    if (id) run();
    return () => {
      mounted = false;
    };
  }, [id]);

  const score = useMemo(() => {
    const v = session?.overallScore;
    return typeof v === 'number' ? Math.round(v) : null;
  }, [session?.overallScore]);

  const highlights = useMemo(() => {
    const h = session?.highlights;
    return Array.isArray(h) ? h : [];
  }, [session?.highlights]);

  const deltas = useMemo(() => {
    const d = session?.jointDeltas;
    return Array.isArray(d) ? d : [];
  }, [session?.jointDeltas]);

  if (loading) {
    return (
      <div className="bg-white p-6 rounded-xl shadow border border-gray-100 text-gray-600">
        Loading…
      </div>
    );
  }

  if (error) {
    return (
      <div className="space-y-4">
        <div className="bg-red-50 border border-red-200 text-red-800 rounded-lg px-4 py-3 text-sm">
          {error}
        </div>
        <Link to="/history" className="text-blue-600 hover:text-blue-800 font-semibold">
          Back to history
        </Link>
      </div>
    );
  }

  if (!session) {
    return (
      <div className="space-y-4">
        <div className="bg-white p-6 rounded-xl shadow border border-gray-100 text-gray-600">
          Session not found.
        </div>
        <Link to="/history" className="text-blue-600 hover:text-blue-800 font-semibold">
          Back to history
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <header className="border-b pb-4 flex items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-gray-800">Session Detail</h1>
          <p className="text-gray-500 mt-2">
            {exercise?.name ? exercise.name : session.exerciseId}{' '}
            {session.startedAt ? `· ${new Date(session.startedAt).toLocaleString()}` : ''}
          </p>
        </div>
        <div className="flex items-center gap-3">
          <Link to="/history" className="text-sm font-semibold text-blue-600 hover:text-blue-800 transition">
            Back
          </Link>
          {session.exerciseId && (
            <Link
              to={`/workout/session/${session.exerciseId}`}
              className="bg-emerald-600 hover:bg-emerald-700 text-white px-4 py-2 rounded-lg font-semibold transition"
            >
              Train again
            </Link>
          )}
        </div>
      </header>

      <div className="grid lg:grid-cols-3 gap-6">
        <div className="bg-white p-6 rounded-xl shadow-lg border border-gray-100">
          <h3 className="text-sm font-bold uppercase tracking-wider text-gray-500 mb-3">Summary</h3>
          <div className="space-y-3 text-sm">
            <div className="flex justify-between">
              <span className="text-gray-500">Score</span>
              <span className="font-semibold text-gray-800">{score ?? '—'}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-500">Standard</span>
              <span className="font-semibold text-gray-800">{session.standardId ?? '—'}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-500">Frames</span>
              <span className="font-semibold text-gray-800">{session.framesCount ?? '—'}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-500">Ended</span>
              <span className="font-semibold text-gray-800">
                {session.endedAt ? new Date(session.endedAt).toLocaleString() : '—'}
              </span>
            </div>
          </div>
        </div>

        <div className="lg:col-span-2 space-y-6">
          <div className="bg-white p-6 rounded-xl shadow-lg border border-gray-100">
            <h2 className="text-xl font-bold text-gray-800 mb-3">Top Highlights</h2>
            {highlights.length === 0 ? (
              <p className="text-gray-500">No highlights recorded.</p>
            ) : (
              <div className="space-y-3">
                {highlights.map((h, idx) => (
                  <div key={idx} className="border rounded-lg p-4">
                    <div className="flex items-center justify-between gap-4">
                      <div className="font-semibold text-gray-800">{h.title || 'Highlight'}</div>
                      {h.severity && (
                        <span className="text-xs bg-gray-100 text-gray-700 px-2 py-1 rounded-full">
                          {h.severity}
                        </span>
                      )}
                    </div>
                    {h.message && <div className="text-sm text-gray-600 mt-2">{h.message}</div>}
                    {Array.isArray(h.metricIds) && h.metricIds.length > 0 && (
                      <div className="text-xs text-gray-400 mt-2">{h.metricIds.join(', ')}</div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="bg-white p-6 rounded-xl shadow-lg border border-gray-100">
            <h2 className="text-xl font-bold text-gray-800 mb-3">Joint Deltas</h2>
            {deltas.length === 0 ? (
              <p className="text-gray-500">No deltas recorded.</p>
            ) : (
              <div className="space-y-2">
                {deltas.slice(0, 12).map((d, idx) => (
                  <div key={idx} className="flex items-center justify-between text-sm border rounded-lg px-3 py-2">
                    <span className="text-gray-700 font-semibold">{d.metricId}</span>
                    <span className="text-gray-600">{typeof d.delta === 'number' ? d.delta.toFixed(2) : '—'}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default HistoryDetail;

