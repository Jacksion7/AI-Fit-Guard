import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { listTrainingSessions } from '../services/trainingApi';
import { me, logout } from '../services/authApi';

const History = () => {
  const [user, setUser] = useState(null);
  const [sessions, setSessions] = useState([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let mounted = true;
    const run = async () => {
      setLoading(true);
      setError('');
      try {
        const u = await me();
        const s = await listTrainingSessions({ limit: 30 });
        if (!mounted) return;
        setUser(u);
        setSessions(Array.isArray(s) ? s : []);
      } catch (err) {
        if (!mounted) return;
        setError(err?.data?.error || err?.message || 'failed');
      } finally {
        if (mounted) setLoading(false);
      }
    };
    run();
    return () => {
      mounted = false;
    };
  }, []);

  const sorted = useMemo(() => sessions.slice(), [sessions]);

  const handleLogout = () => {
    logout();
    window.location.href = '/login';
  };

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
        <Link to="/login" className="text-blue-600 hover:text-blue-800 font-semibold">
          Go to login
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <header className="border-b pb-4 flex items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-gray-800">Training History</h1>
          <p className="text-gray-500 mt-2">{user?.email || 'Account'}</p>
        </div>
        <div className="flex items-center gap-3">
          <Link to="/workout" className="text-sm font-semibold text-blue-600 hover:text-blue-800 transition">
            Start training
          </Link>
          <button
            type="button"
            onClick={handleLogout}
            className="text-sm font-semibold text-gray-600 hover:text-gray-900 transition"
          >
            Log out
          </button>
        </div>
      </header>

      {sorted.length === 0 ? (
        <div className="bg-white p-6 rounded-xl shadow border border-gray-100 text-gray-600">
          No sessions yet.
        </div>
      ) : (
        <div className="space-y-3">
          {sorted.map((s) => (
            <Link
              key={s.id}
              to={`/history/${s.id}`}
              className="bg-white p-5 rounded-xl shadow border border-gray-100 flex items-center justify-between gap-4"
            >
              <div>
                <div className="text-lg font-bold text-gray-800">{s.exerciseId}</div>
                <div className="text-sm text-gray-500 mt-1">
                  {s.startedAt ? new Date(s.startedAt).toLocaleString() : '—'}
                </div>
              </div>
              <div className="text-right">
                <div className="text-sm text-gray-500">Score</div>
                <div className="text-2xl font-bold text-emerald-600">
                  {typeof s.overallScore === 'number' ? Math.round(s.overallScore) : '—'}
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
};

export default History;
