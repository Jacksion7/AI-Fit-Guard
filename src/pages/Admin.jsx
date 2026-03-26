import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { me } from '../services/authApi';
import { fetchWorkoutGroups, fetchExercisesByGroupId, fetchExerciseById } from '../services/workoutApi';
import { apiFetch, getAdminKey, setAdminKey } from '../services/apiClient';
import { adminMe, deleteExercise, deleteMotionStandard, upsertExercise, upsertMotionStandard } from '../services/adminApi';
import { validateMotionStandard } from '../data/motions/standards';

const parseLines = (v) => {
  const s = typeof v === 'string' ? v : '';
  return s
    .split('\n')
    .map((x) => x.trim())
    .filter(Boolean);
};

const safeJsonStringify = (obj) => {
  try {
    return JSON.stringify(obj ?? null, null, 2);
  } catch {
    return '';
  }
};

const safeJsonParse = (text) => {
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
};

const Admin = () => {
  const [user, setUser] = useState(null);
  const [tab, setTab] = useState('exercises');
  const [error, setError] = useState('');
  const [adminStatus, setAdminStatus] = useState({ ok: false, method: null });
  const [adminKeyInput, setAdminKeyInput] = useState(getAdminKey() || '');
  const [standardValidation, setStandardValidation] = useState(null);
  const [groups, setGroups] = useState([]);
  const [selectedGroupId, setSelectedGroupId] = useState('chest');
  const [exercises, setExercises] = useState([]);
  const [selectedExerciseId, setSelectedExerciseId] = useState('');
  const [standardList, setStandardList] = useState([]);
  const [selectedStandardId, setSelectedStandardId] = useState('');

  const [exerciseForm, setExerciseForm] = useState({
    id: '',
    groupId: '',
    name: '',
    difficulty: 'beginner',
    summary: '',
    standardId: 'squat',
    equipmentText: '',
    targetMusclesText: '',
    tutorialStepsText: '',
    keyCuesText: '',
    commonMistakesText: '',
    demoVideoText: '',
  });

  const [standardForm, setStandardForm] = useState({
    id: '',
    name: '',
    dataText: '',
  });

  useEffect(() => {
    let mounted = true;
    me()
      .then((u) => {
        if (mounted) setUser(u);
      })
      .catch(() => {
        if (mounted) setUser(null);
      });
    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    let mounted = true;
    adminMe()
      .then((s) => {
        if (!mounted) return;
        setAdminStatus({ ok: true, method: s?.method || null });
      })
      .catch(() => {
        if (!mounted) return;
        setAdminStatus({ ok: false, method: null });
      });
    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    let mounted = true;
    fetchWorkoutGroups().then((g) => {
      if (mounted) setGroups(Array.isArray(g) ? g : []);
    });
    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    let mounted = true;
    if (!selectedGroupId) return undefined;
    fetchExercisesByGroupId(selectedGroupId).then((data) => {
      if (mounted) setExercises(Array.isArray(data) ? data : []);
    });
    return () => {
      mounted = false;
    };
  }, [selectedGroupId]);

  useEffect(() => {
    let mounted = true;
    if (tab !== 'standards') return undefined;
    setStandardValidation(null);
    apiFetch('/motion-standards')
      .then((data) => {
        if (mounted) setStandardList(Array.isArray(data) ? data : []);
      })
      .catch((e) => {
        if (mounted) setError(e?.data?.error || e?.message || 'failed');
      });
    return () => {
      mounted = false;
    };
  }, [tab]);

  const groupOptions = useMemo(() => groups.map((g) => ({ id: g.id, name: g.name })), [groups]);

  const loadExercise = async (id) => {
    setError('');
    const e = await fetchExerciseById(id);
    if (!e) return;
    setSelectedExerciseId(e.id);
    setExerciseForm({
      id: e.id,
      groupId: e.groupId || selectedGroupId,
      name: e.name || '',
      difficulty: e.difficulty || 'beginner',
      summary: e.summary || '',
      standardId: e.standardId || 'squat',
      equipmentText: Array.isArray(e.equipment) ? e.equipment.join('\n') : '',
      targetMusclesText: Array.isArray(e.targetMuscles) ? e.targetMuscles.join('\n') : '',
      tutorialStepsText: Array.isArray(e.tutorialSteps) ? e.tutorialSteps.join('\n') : '',
      keyCuesText: Array.isArray(e.keyCues) ? e.keyCues.join('\n') : '',
      commonMistakesText: Array.isArray(e.commonMistakes) ? e.commonMistakes.join('\n') : '',
      demoVideoText: safeJsonStringify(e.demoVideo),
    });
  };

  const newExercise = () => {
    const id = `exercise-${Date.now()}`;
    setSelectedExerciseId(id);
    setExerciseForm({
      id,
      groupId: selectedGroupId,
      name: '',
      difficulty: 'beginner',
      summary: '',
      standardId: 'squat',
      equipmentText: '',
      targetMusclesText: '',
      tutorialStepsText: '',
      keyCuesText: '',
      commonMistakesText: '',
      demoVideoText: '{\n  "type": "placeholder",\n  "title": "Standard Demo",\n  "credit": ""\n}\n',
    });
  };

  const saveExercise = async () => {
    setError('');
    if (!adminStatus.ok) {
      setError('admin_required');
      return;
    }
    const payload = {
      groupId: exerciseForm.groupId,
      name: exerciseForm.name,
      difficulty: exerciseForm.difficulty,
      summary: exerciseForm.summary,
      standardId: exerciseForm.standardId,
      equipment: parseLines(exerciseForm.equipmentText),
      targetMuscles: parseLines(exerciseForm.targetMusclesText),
      tutorialSteps: parseLines(exerciseForm.tutorialStepsText),
      keyCues: parseLines(exerciseForm.keyCuesText),
      commonMistakes: parseLines(exerciseForm.commonMistakesText),
      demoVideo: safeJsonParse(exerciseForm.demoVideoText) || { type: 'placeholder', title: 'Standard Demo' },
    };
    await upsertExercise(exerciseForm.id, payload);
    const list = await fetchExercisesByGroupId(selectedGroupId);
    setExercises(Array.isArray(list) ? list : []);
  };

  const removeExercise = async () => {
    setError('');
    if (!adminStatus.ok) {
      setError('admin_required');
      return;
    }
    await deleteExercise(exerciseForm.id);
    setSelectedExerciseId('');
    const list = await fetchExercisesByGroupId(selectedGroupId);
    setExercises(Array.isArray(list) ? list : []);
  };

  const loadStandard = (id) => {
    const s = standardList.find((x) => x.id === id) ?? null;
    if (!s) return;
    setSelectedStandardId(id);
    setStandardValidation(null);
    setStandardForm({
      id: s.id,
      name: s.name || '',
      dataText: safeJsonStringify(s.data),
    });
  };

  const newStandard = () => {
    const id = `standard-${Date.now()}`;
    setSelectedStandardId(id);
    setStandardValidation(null);
    setStandardForm({
      id,
      name: '',
      dataText: '{\n  "id": "",\n  "name": "",\n  "version": 1,\n  "model": { "poseModel": "movenet", "angleProvider": "poseFrame.v1" },\n  "metrics": {},\n  "phases": []\n}\n',
    });
  };

  const validateStandard = () => {
    setError('');
    const data = safeJsonParse(standardForm.dataText);
    if (!data || typeof data !== 'object') {
      setError('invalid_json');
      setStandardValidation(null);
      return;
    }
    const result = validateMotionStandard(data);
    setStandardValidation(result);
    if (!result.ok) setError('standard_invalid');
  };

  const saveStandard = async () => {
    setError('');
    if (!adminStatus.ok) {
      setError('admin_required');
      return;
    }
    const data = safeJsonParse(standardForm.dataText);
    if (!data || typeof data !== 'object') {
      setError('invalid_json');
      return;
    }
    const result = validateMotionStandard(data);
    setStandardValidation(result);
    if (!result.ok) {
      setError('standard_invalid');
      return;
    }
    await upsertMotionStandard(standardForm.id, { name: standardForm.name, data });
    const list = await apiFetch('/motion-standards');
    setStandardList(Array.isArray(list) ? list : []);
  };

  const removeStandard = async () => {
    setError('');
    if (!adminStatus.ok) {
      setError('admin_required');
      return;
    }
    await deleteMotionStandard(standardForm.id);
    setSelectedStandardId('');
    const list = await apiFetch('/motion-standards');
    setStandardList(Array.isArray(list) ? list : []);
  };

  const applyAdminKey = async () => {
    const key = adminKeyInput.trim();
    setAdminKey(key);
    setError('');
    try {
      const s = await adminMe();
      setAdminStatus({ ok: true, method: s?.method || null });
    } catch {
      setAdminStatus({ ok: false, method: null });
      setError('admin_key_invalid');
    }
  };

  const clearAdminKey = () => {
    setAdminKey(null);
    setAdminKeyInput('');
    setAdminStatus({ ok: false, method: null });
  };

  return (
    <div className="space-y-6">
      <header className="border-b pb-4 flex items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-gray-800">Admin</h1>
          <p className="text-gray-500 mt-2">{user?.email ? `Signed in as ${user.email}` : 'Sign in required'}</p>
        </div>
        <div className="flex items-center gap-3">
          <Link to="/login" className="text-sm font-semibold text-blue-600 hover:text-blue-800 transition">
            Log in
          </Link>
          <Link to="/history" className="text-sm font-semibold text-blue-600 hover:text-blue-800 transition">
            History
          </Link>
        </div>
      </header>

      <div className="bg-white p-4 rounded-xl shadow border border-gray-100 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div className="text-sm text-gray-700">
          <span className="font-semibold">Admin access:</span>{' '}
          {adminStatus.ok ? (
            <span className="text-emerald-700 font-semibold">enabled ({adminStatus.method})</span>
          ) : (
            <span className="text-amber-700 font-semibold">disabled</span>
          )}
        </div>
        <div className="flex items-center gap-2">
          <input
            className="border rounded-lg px-3 py-2 text-sm w-[min(320px,70vw)]"
            placeholder="ADMIN_API_KEY (optional)"
            value={adminKeyInput}
            onChange={(e) => setAdminKeyInput(e.target.value)}
            type="password"
            autoComplete="off"
          />
          <button
            type="button"
            onClick={applyAdminKey}
            className="bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded-lg px-3 py-2 transition"
          >
            Apply
          </button>
          <button
            type="button"
            onClick={clearAdminKey}
            className="bg-white border border-gray-200 hover:bg-gray-50 text-gray-700 font-semibold rounded-lg px-3 py-2 transition"
          >
            Clear
          </button>
        </div>
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-800 rounded-lg px-4 py-3 text-sm">
          {error}
        </div>
      )}

      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => setTab('exercises')}
          className={`px-4 py-2 rounded-lg font-semibold transition ${
            tab === 'exercises' ? 'bg-blue-600 text-white' : 'bg-white border border-gray-200 text-gray-700'
          }`}
        >
          Exercises
        </button>
        <button
          type="button"
          onClick={() => setTab('standards')}
          className={`px-4 py-2 rounded-lg font-semibold transition ${
            tab === 'standards' ? 'bg-blue-600 text-white' : 'bg-white border border-gray-200 text-gray-700'
          }`}
        >
          Standards
        </button>
      </div>

      {tab === 'exercises' ? (
        <div className="grid lg:grid-cols-3 gap-6">
          <div className="bg-white p-6 rounded-xl shadow border border-gray-100 space-y-4">
            <div className="flex items-center justify-between gap-3">
              <div className="font-bold text-gray-800">Groups</div>
              <select
                className="border rounded-lg px-3 py-2 text-sm"
                value={selectedGroupId}
                onChange={(e) => setSelectedGroupId(e.target.value)}
              >
                {groupOptions.map((g) => (
                  <option key={g.id} value={g.id}>
                    {g.name}
                  </option>
                ))}
              </select>
            </div>

            <button
              type="button"
              onClick={newExercise}
              className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-semibold rounded-lg px-4 py-2 transition"
            >
              New exercise
            </button>

            <div className="space-y-2 max-h-[520px] overflow-auto">
              {exercises.map((e) => (
                <button
                  key={e.id}
                  type="button"
                  onClick={() => loadExercise(e.id)}
                  className={`w-full text-left border rounded-lg px-3 py-2 transition ${
                    selectedExerciseId === e.id ? 'border-blue-500 bg-blue-50' : 'border-gray-200 hover:bg-gray-50'
                  }`}
                >
                  <div className="font-semibold text-gray-800">{e.name}</div>
                  <div className="text-xs text-gray-500 mt-1">{e.id}</div>
                </button>
              ))}
              {exercises.length === 0 && <div className="text-gray-500 text-sm">No exercises.</div>}
            </div>
          </div>

          <div className="lg:col-span-2 bg-white p-6 rounded-xl shadow border border-gray-100">
            <div className="flex items-center justify-between gap-3 mb-4">
              <div className="font-bold text-gray-800">Edit exercise</div>
              {exerciseForm.id && (
                <div className="text-xs text-gray-400">{exerciseForm.id}</div>
              )}
            </div>

            {!exerciseForm.id ? (
              <div className="text-gray-500">Select an exercise or create a new one.</div>
            ) : (
              <div className="space-y-4">
                <div className="grid md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-semibold text-gray-700">Name</label>
                    <input
                      className="mt-2 w-full border rounded-lg px-3 py-2"
                      value={exerciseForm.name}
                      onChange={(e) => setExerciseForm((s) => ({ ...s, name: e.target.value }))}
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-semibold text-gray-700">Group</label>
                    <select
                      className="mt-2 w-full border rounded-lg px-3 py-2"
                      value={exerciseForm.groupId}
                      onChange={(e) => setExerciseForm((s) => ({ ...s, groupId: e.target.value }))}
                    >
                      {groupOptions.map((g) => (
                        <option key={g.id} value={g.id}>
                          {g.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-semibold text-gray-700">Difficulty</label>
                    <select
                      className="mt-2 w-full border rounded-lg px-3 py-2"
                      value={exerciseForm.difficulty}
                      onChange={(e) => setExerciseForm((s) => ({ ...s, difficulty: e.target.value }))}
                    >
                      <option value="beginner">beginner</option>
                      <option value="intermediate">intermediate</option>
                      <option value="advanced">advanced</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-semibold text-gray-700">Standard</label>
                    <input
                      className="mt-2 w-full border rounded-lg px-3 py-2"
                      value={exerciseForm.standardId}
                      onChange={(e) => setExerciseForm((s) => ({ ...s, standardId: e.target.value }))}
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-semibold text-gray-700">Summary</label>
                  <textarea
                    className="mt-2 w-full border rounded-lg px-3 py-2 min-h-[70px]"
                    value={exerciseForm.summary}
                    onChange={(e) => setExerciseForm((s) => ({ ...s, summary: e.target.value }))}
                  />
                </div>

                <div className="grid md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-semibold text-gray-700">Equipment (one per line)</label>
                    <textarea
                      className="mt-2 w-full border rounded-lg px-3 py-2 min-h-[100px]"
                      value={exerciseForm.equipmentText}
                      onChange={(e) => setExerciseForm((s) => ({ ...s, equipmentText: e.target.value }))}
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-semibold text-gray-700">Target muscles (one per line)</label>
                    <textarea
                      className="mt-2 w-full border rounded-lg px-3 py-2 min-h-[100px]"
                      value={exerciseForm.targetMusclesText}
                      onChange={(e) => setExerciseForm((s) => ({ ...s, targetMusclesText: e.target.value }))}
                    />
                  </div>
                </div>

                <div className="grid md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-semibold text-gray-700">Tutorial steps (one per line)</label>
                    <textarea
                      className="mt-2 w-full border rounded-lg px-3 py-2 min-h-[120px]"
                      value={exerciseForm.tutorialStepsText}
                      onChange={(e) => setExerciseForm((s) => ({ ...s, tutorialStepsText: e.target.value }))}
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-semibold text-gray-700">Key cues (one per line)</label>
                    <textarea
                      className="mt-2 w-full border rounded-lg px-3 py-2 min-h-[120px]"
                      value={exerciseForm.keyCuesText}
                      onChange={(e) => setExerciseForm((s) => ({ ...s, keyCuesText: e.target.value }))}
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-semibold text-gray-700">Common mistakes (one per line)</label>
                  <textarea
                    className="mt-2 w-full border rounded-lg px-3 py-2 min-h-[120px]"
                    value={exerciseForm.commonMistakesText}
                    onChange={(e) => setExerciseForm((s) => ({ ...s, commonMistakesText: e.target.value }))}
                  />
                </div>

                <div>
                  <label className="block text-sm font-semibold text-gray-700">demoVideo (JSON)</label>
                  <textarea
                    className="mt-2 w-full border rounded-lg px-3 py-2 min-h-[130px] font-mono text-sm"
                    value={exerciseForm.demoVideoText}
                    onChange={(e) => setExerciseForm((s) => ({ ...s, demoVideoText: e.target.value }))}
                  />
                </div>

                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={saveExercise}
                    className="bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded-lg px-4 py-2 transition"
                  >
                    Save
                  </button>
                  <button
                    type="button"
                    onClick={removeExercise}
                    className="bg-white border border-red-200 hover:bg-red-50 text-red-700 font-semibold rounded-lg px-4 py-2 transition"
                  >
                    Delete
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      ) : (
        <div className="grid lg:grid-cols-3 gap-6">
          <div className="bg-white p-6 rounded-xl shadow border border-gray-100 space-y-4">
            <div className="flex items-center justify-between gap-3">
              <div className="font-bold text-gray-800">Standards</div>
              <button
                type="button"
                onClick={newStandard}
                className="bg-emerald-600 hover:bg-emerald-700 text-white font-semibold rounded-lg px-3 py-2 transition"
              >
                New
              </button>
            </div>
            <div className="space-y-2 max-h-[520px] overflow-auto">
              {standardList.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => loadStandard(s.id)}
                  className={`w-full text-left border rounded-lg px-3 py-2 transition ${
                    selectedStandardId === s.id ? 'border-blue-500 bg-blue-50' : 'border-gray-200 hover:bg-gray-50'
                  }`}
                >
                  <div className="font-semibold text-gray-800">{s.name}</div>
                  <div className="text-xs text-gray-500 mt-1">{s.id}</div>
                </button>
              ))}
              {standardList.length === 0 && <div className="text-gray-500 text-sm">No standards.</div>}
            </div>
          </div>

          <div className="lg:col-span-2 bg-white p-6 rounded-xl shadow border border-gray-100">
            <div className="flex items-center justify-between gap-3 mb-4">
              <div className="font-bold text-gray-800">Edit standard</div>
              {standardForm.id && <div className="text-xs text-gray-400">{standardForm.id}</div>}
            </div>

            {!standardForm.id ? (
              <div className="text-gray-500">Select a standard or create a new one.</div>
            ) : (
              <div className="space-y-4">
                <div className="grid md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-semibold text-gray-700">Name</label>
                    <input
                      className="mt-2 w-full border rounded-lg px-3 py-2"
                      value={standardForm.name}
                      onChange={(e) => setStandardForm((s) => ({ ...s, name: e.target.value }))}
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-semibold text-gray-700">ID</label>
                    <input className="mt-2 w-full border rounded-lg px-3 py-2 bg-gray-50" value={standardForm.id} readOnly />
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-semibold text-gray-700">Data (JSON)</label>
                  <textarea
                    className="mt-2 w-full border rounded-lg px-3 py-2 min-h-[420px] font-mono text-sm"
                    value={standardForm.dataText}
                    onChange={(e) => setStandardForm((s) => ({ ...s, dataText: e.target.value }))}
                  />
                </div>
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={validateStandard}
                    className="bg-white border border-gray-200 hover:bg-gray-50 text-gray-700 font-semibold rounded-lg px-4 py-2 transition"
                  >
                    Validate
                  </button>
                  <button
                    type="button"
                    onClick={saveStandard}
                    className="bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded-lg px-4 py-2 transition"
                  >
                    Publish
                  </button>
                  <button
                    type="button"
                    onClick={removeStandard}
                    className="bg-white border border-red-200 hover:bg-red-50 text-red-700 font-semibold rounded-lg px-4 py-2 transition"
                  >
                    Delete
                  </button>
                </div>
                <p className="text-xs text-gray-400">
                  Publish will auto-increment version on the server for existing ids.
                </p>
                {standardValidation && (
                  <div
                    className={`text-sm rounded-lg px-4 py-3 border ${
                      standardValidation.ok
                        ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                        : 'bg-amber-50 border-amber-200 text-amber-900'
                    }`}
                  >
                    {standardValidation.ok ? (
                      <div className="font-semibold">Validation OK</div>
                    ) : (
                      <div className="space-y-2">
                        <div className="font-semibold">Validation errors</div>
                        <ul className="list-disc pl-5 space-y-1">
                          {(standardValidation.errors || []).slice(0, 20).map((x, idx) => (
                            <li key={idx}>{x}</li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default Admin;
