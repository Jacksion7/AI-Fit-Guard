import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { register } from '../services/authApi';

const Register = () => {
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const onSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (password.length < 8) {
      setError('password_too_short');
      return;
    }
    if (password !== confirm) {
      setError('password_mismatch');
      return;
    }
    setLoading(true);
    try {
      await register({ email, password });
      navigate('/history');
    } catch (err) {
      setError(err?.data?.error || err?.message || 'register_failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-md mx-auto bg-white p-8 rounded-xl shadow-lg border border-gray-100">
      <h1 className="text-2xl font-bold text-gray-800">Create account</h1>
      <p className="text-gray-500 mt-2">Save your training history across devices.</p>

      {error && (
        <div className="mt-4 bg-red-50 border border-red-200 text-red-800 rounded-lg px-4 py-3 text-sm">
          {error}
        </div>
      )}

      <form className="mt-6 space-y-4" onSubmit={onSubmit}>
        <div>
          <label className="block text-sm font-semibold text-gray-700">Email</label>
          <input
            className="mt-2 w-full border rounded-lg px-3 py-2"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            type="email"
            autoComplete="email"
            required
          />
        </div>
        <div>
          <label className="block text-sm font-semibold text-gray-700">Password</label>
          <input
            className="mt-2 w-full border rounded-lg px-3 py-2"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            type="password"
            autoComplete="new-password"
            required
          />
          <p className="text-xs text-gray-400 mt-2">Minimum 8 characters.</p>
        </div>
        <div>
          <label className="block text-sm font-semibold text-gray-700">Confirm password</label>
          <input
            className="mt-2 w-full border rounded-lg px-3 py-2"
            value={confirm}
            onChange={(e) => setConfirm(e.target.value)}
            type="password"
            autoComplete="new-password"
            required
          />
        </div>
        <button
          type="submit"
          disabled={loading}
          className="w-full bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded-lg px-4 py-2 transition disabled:opacity-60"
        >
          {loading ? 'Creating…' : 'Create account'}
        </button>
      </form>

      <div className="mt-6 text-sm text-gray-500">
        Already have an account?{' '}
        <Link to="/login" className="font-semibold text-blue-600 hover:text-blue-800">
          Log in
        </Link>
        .
      </div>
    </div>
  );
};

export default Register;

