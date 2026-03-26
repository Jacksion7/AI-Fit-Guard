import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import PoseDetector from '../components/ai/PoseDetector';
import { createMotionComparator, evaluateRule } from '../components/ai/motionCompare';
import { motionStandards, motionStandardsById } from '../data/motions';
import { workoutExercisesById } from '../data/workouts';
import { getAuthToken } from '../services/apiClient';
import { finishTrainingSession, startTrainingSession } from '../services/trainingApi';

const Workout = () => {
  const { exerciseId } = useParams();
  const [sessionKey, setSessionKey] = useState(0);
  const [stats, setStats] = useState({
    count: 0,
    angle: 180,
    feedback: "Ready",
    stage: "up"
  });
  const [standardId, setStandardId] = useState('squat');
  const [comparison, setComparison] = useState({
    overallScore: null,
    currentPhaseId: null,
    currentPhaseName: null,
    highlights: [],
    jointDeltas: [],
    targetDetails: [],
  });

  const comparatorRef = useRef(null);
  const standardRef = useRef(null);
  const lastUiUpdateAtRef = useRef(0);
  const highlightLimit = 5;
  const sessionIdRef = useRef(null);
  const sessionFramesRef = useRef(0);
  const latestSnapshotRef = useRef(null);
  const [liveAngles, setLiveAngles] = useState({
    kneeAvgDeg: null,
    leftKneeDeg: null,
    rightKneeDeg: null,
    hipAvgDeg: null,
    elbowAvgDeg: null,
    torsoInclineAbsDeg: null,
  });

  const handleStatsUpdate = (newStats) => {
    setStats(newStats);
  };

  const selectedExercise = useMemo(() => {
    if (!exerciseId) return null;
    return workoutExercisesById[exerciseId] ?? null;
  }, [exerciseId]);

  useEffect(() => {
    const fallback = selectedExercise?.standardId ?? null;
    if (!fallback) return;
    if (motionStandardsById[fallback]) setStandardId(fallback);
  }, [selectedExercise]);

  const standard = useMemo(() => motionStandardsById[standardId] ?? motionStandardsById.squat, [standardId]);

  useEffect(() => {
    standardRef.current = standard;
    comparatorRef.current = createMotionComparator(standard, { allowSkipPhases: true });
    lastUiUpdateAtRef.current = 0;
    sessionFramesRef.current = 0;
    latestSnapshotRef.current = null;
    setComparison({
      overallScore: null,
      currentPhaseId: comparatorRef.current.getCurrentPhaseId(),
      currentPhaseName: comparatorRef.current.getPhases()[0]?.name ?? null,
      highlights: [],
      jointDeltas: [],
      targetDetails: [],
    });
  }, [standard]);

  useEffect(() => {
    let mounted = true;
    const token = getAuthToken();
    if (!token || !exerciseId) return undefined;
    const run = async () => {
      try {
        const res = await startTrainingSession({ exerciseId, standardId });
        if (!mounted) return;
        sessionIdRef.current = res?.id || null;
      } catch {
        if (!mounted) return;
        sessionIdRef.current = null;
      }
    };
    run();
    return () => {
      mounted = false;
    };
  }, [exerciseId, standardId]);

  useEffect(() => {
    return () => {
      const id = sessionIdRef.current;
      const token = getAuthToken();
      if (!id || !token) return;
      const payload = latestSnapshotRef.current;
      const framesCount = sessionFramesRef.current;
      finishTrainingSession(id, {
        endedAt: new Date().toISOString(),
        overallScore: typeof payload?.overallScore === 'number' ? payload.overallScore : null,
        highlights: payload?.highlights || [],
        jointDeltas: payload?.jointDeltas || [],
        framesCount,
      }).catch(() => {});
    };
  }, []);

  const metricToKeypoints = useCallback((metricId) => {
    if (!metricId) return [];
    if (metricId === 'kneeAvgDeg') {
      return ['left_hip', 'left_knee', 'left_ankle', 'right_hip', 'right_knee', 'right_ankle'];
    }
    if (metricId === 'leftKneeDeg') return ['left_hip', 'left_knee', 'left_ankle'];
    if (metricId === 'rightKneeDeg') return ['right_hip', 'right_knee', 'right_ankle'];
    if (metricId === 'hipAvgDeg') {
      return ['left_shoulder', 'left_hip', 'left_knee', 'right_shoulder', 'right_hip', 'right_knee'];
    }
    if (metricId === 'torsoInclineAbsDeg') return ['left_shoulder', 'right_shoulder', 'left_hip', 'right_hip'];
    if (metricId === 'symmetryScore') {
      return ['left_shoulder', 'right_shoulder', 'left_hip', 'right_hip', 'left_knee', 'right_knee'];
    }
    if (metricId === 'elbowAvgDeg') return ['left_shoulder', 'left_elbow', 'left_wrist', 'right_shoulder', 'right_elbow', 'right_wrist'];
    if (metricId === 'shoulderAvgDeg') return ['left_elbow', 'left_shoulder', 'left_hip', 'right_elbow', 'right_shoulder', 'right_hip'];
    return [];
  }, []);

  const highlightKeypoints = useMemo(() => {
    const set = new Set();
    for (const h of comparison.highlights || []) {
      for (const metricId of h.metricIds || []) {
        for (const kp of metricToKeypoints(metricId)) set.add(kp);
      }
    }
    return Array.from(set);
  }, [comparison.highlights, metricToKeypoints]);

  const handlePoseFrame = useCallback((frame) => {
    if (!frame) return;
    const comparator = comparatorRef.current;
    const activeStandard = standardRef.current;
    if (!comparator || !activeStandard) return;

    sessionFramesRef.current += 1;

    const phaseId = comparator.pushFrame(frame);
    const phases = comparator.getPhases();
    const currentPhase = phases.find((p) => p.id === phaseId) ?? null;

    let shouldReset = false;
    const lastPhase = phases.length ? phases[phases.length - 1] : null;
    if (lastPhase && phaseId === lastPhase.id && lastPhase.exit) {
      const exitOk = !!evaluateRule(lastPhase.exit, frame, activeStandard, { allowSkipPhases: true }).ok;
      if (exitOk) shouldReset = true;
    }

    const now = Date.now();
    if (!shouldReset && now - lastUiUpdateAtRef.current < 200) return;
    lastUiUpdateAtRef.current = now;

    setLiveAngles({
      kneeAvgDeg: frame.angles?.kneeAvgDeg ?? null,
      leftKneeDeg: frame.angles?.leftKneeDeg ?? null,
      rightKneeDeg: frame.angles?.rightKneeDeg ?? null,
      hipAvgDeg: frame.angles?.hipAvgDeg ?? null,
      elbowAvgDeg: frame.angles?.elbowAvgDeg ?? null,
      torsoInclineAbsDeg: frame.torso?.inclineAbsDeg ?? null,
    });

    const snapshot = comparator.finalize({ highlights: { limit: highlightLimit } });
    latestSnapshotRef.current = snapshot;
    setComparison({
      overallScore: snapshot.overallScore,
      currentPhaseId: phaseId,
      currentPhaseName: currentPhase?.name ?? phaseId,
      highlights: snapshot.highlights || [],
      jointDeltas: snapshot.jointDeltas || [],
      targetDetails: snapshot.targetDetails || [],
    });

    if (shouldReset) comparator.reset();
  }, [highlightLimit]);

  const resetSession = useCallback(() => {
    setSessionKey((x) => x + 1);
    setStats({
      count: 0,
      angle: 180,
      feedback: "Ready",
      stage: "up"
    });
    setLiveAngles({
      kneeAvgDeg: null,
      leftKneeDeg: null,
      rightKneeDeg: null,
      hipAvgDeg: null,
      elbowAvgDeg: null,
      torsoInclineAbsDeg: null,
    });
    lastUiUpdateAtRef.current = 0;
    if (comparatorRef.current) comparatorRef.current.reset();
    setComparison({
      overallScore: null,
      currentPhaseId: comparatorRef.current?.getCurrentPhaseId?.() ?? null,
      currentPhaseName: comparatorRef.current?.getPhases?.()?.[0]?.name ?? null,
      highlights: [],
      jointDeltas: [],
      targetDetails: [],
    });
  }, []);

  const sessionAngle = useMemo(() => {
    if (standardId === 'pushup') return { label: 'Elbow Angle', value: liveAngles.elbowAvgDeg };
    if (standardId === 'lunge') {
      const left = liveAngles.leftKneeDeg;
      const right = liveAngles.rightKneeDeg;
      const v = typeof left === 'number' && typeof right === 'number' ? Math.min(left, right) : (left ?? right ?? null);
      return { label: 'Front Knee Angle', value: v };
    }
    return { label: 'Knee Angle', value: stats.angle };
  }, [liveAngles.elbowAvgDeg, liveAngles.leftKneeDeg, liveAngles.rightKneeDeg, standardId, stats.angle]);

  const coachingText = useMemo(() => {
    const top = comparison.highlights?.[0]?.message;
    if (typeof top === 'string' && top.trim()) return top;
    return 'Waiting for motion data…';
  }, [comparison.highlights]);

  // Simple calorie estimation: 1 squat ≈ 0.32 kcal
  const caloriesBurned = (stats.count * 0.32).toFixed(1);
  const topDeltas = useMemo(() => {
    const deltas = Array.isArray(comparison.jointDeltas) ? comparison.jointDeltas.slice() : [];
    deltas.sort((a, b) => (b?.maxDelta ?? 0) - (a?.maxDelta ?? 0));
    return deltas.slice(0, 5);
  }, [comparison.jointDeltas]);

  const phaseTargetDetails = useMemo(() => {
    const list = Array.isArray(comparison.targetDetails) ? comparison.targetDetails : [];
    const phase = list.find((p) => p.phaseId === comparison.currentPhaseId) || list[0];
    return phase?.targets || [];
  }, [comparison.currentPhaseId, comparison.targetDetails]);

  const formatExpected = useCallback((metric) => {
    const exp = metric?.expected;
    if (!exp) return '--';
    if (typeof exp.min === 'number' && typeof exp.max === 'number') {
      return `${exp.min.toFixed(1)}–${exp.max.toFixed(1)}`;
    }
    if (typeof exp.value === 'number' && typeof exp.tolerance === 'number') {
      return `${exp.value.toFixed(1)} ± ${exp.tolerance.toFixed(1)}`;
    }
    if (typeof exp.value === 'number') {
      return `${exp.value.toFixed(1)}`;
    }
    return '--';
  }, []);

  const buildCorrectionHint = useCallback((metric) => {
    if (!metric) return { text: '—', tone: 'neutral', icon: '•' };
    if (metric.direction === 'ok') return { text: 'On target', tone: 'good', icon: 'OK' };
    const delta = typeof metric.delta === 'number' ? metric.delta : null;
    const unit = metric.unit ? ` ${metric.unit}` : '';
    const magnitude = delta != null ? `${delta.toFixed(1)}${unit}` : '';
    if (metric.direction === 'increase') {
      return { text: `Increase by ${magnitude || 'a bit'} toward target`, tone: 'warn', icon: '▲' };
    }
    if (metric.direction === 'decrease') {
      return { text: `Decrease by ${magnitude || 'a bit'} toward target`, tone: 'warn', icon: '▼' };
    }
    return { text: '—', tone: 'neutral', icon: '•' };
  }, []);

  return (
    <div className="space-y-6">
      <header className="border-b pb-4 flex justify-between items-end">
        <div>
            <h1 className="text-3xl font-bold text-gray-800">Motion Correction Training</h1>
            <p className="text-gray-500 mt-2">
              {selectedExercise
                ? `Selected: ${selectedExercise.name}`
                : 'Detect squats in real time and compute knee angle and reps.'}
            </p>
            {exerciseId && !selectedExercise && (
              <div className="mt-3 text-sm bg-yellow-50 border border-yellow-200 text-yellow-800 rounded-lg px-4 py-3">
                This exercise id is not in the catalog.{' '}
                <Link to="/workout" className="font-semibold underline">
                  Choose an exercise
                </Link>
                .
              </div>
            )}
        </div>
        <div className="text-right hidden md:block">
            <p className="text-sm text-gray-400">Calories burned</p>
            <p className="text-2xl font-bold text-orange-500">{caloriesBurned} kcal</p>
        </div>
      </header>
      
      <div className="grid lg:grid-cols-3 gap-6">
          {/* Main Camera View - Takes up 2 columns on large screens */}
          <div className="lg:col-span-2 bg-black rounded-xl overflow-hidden shadow-2xl min-h-[500px] flex justify-center items-center relative border-4 border-gray-800">
             <PoseDetector key={sessionKey} onStatsUpdate={handleStatsUpdate} onPoseFrame={handlePoseFrame} highlightKeypoints={highlightKeypoints} />
          </div>

          {/* Side Dashboard - Takes up 1 column */}
          <div className="space-y-6">
              <div className="bg-white p-6 rounded-xl shadow-lg border-t-4 border-emerald-500">
                  <div className="flex items-center justify-between gap-4 mb-4">
                      <h3 className="text-gray-500 font-bold uppercase tracking-wider">Action Standard</h3>
                      <div className="flex items-center gap-3">
                        <Link
                          to="/workout"
                          className="text-sm font-semibold text-blue-600 hover:text-blue-800 transition"
                        >
                          Change Exercise
                        </Link>
                        {selectedExercise && (
                          <Link
                            to={`/workout/${selectedExercise.groupId}/${selectedExercise.id}`}
                            className="text-sm font-semibold text-blue-600 hover:text-blue-800 transition"
                          >
                            Back to Detail
                          </Link>
                        )}
                        <button
                          type="button"
                          onClick={resetSession}
                          className="text-sm font-semibold text-gray-600 hover:text-gray-900 transition"
                        >
                          Reset
                        </button>
                        <select
                          className="border rounded-lg px-3 py-2 text-sm font-medium text-gray-700 bg-white"
                          value={standardId}
                          onChange={(e) => setStandardId(e.target.value)}
                        >
                          {motionStandards.map((s) => (
                            <option key={s.id} value={s.id}>
                              {s.name}
                            </option>
                          ))}
                        </select>
                      </div>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                      <div className="bg-emerald-50 rounded-lg p-4">
                          <p className="text-xs text-emerald-700 font-semibold uppercase tracking-wider">Overall Score</p>
                          <p className="text-3xl font-extrabold text-emerald-700 font-mono mt-2">
                              {typeof comparison.overallScore === 'number' ? comparison.overallScore.toFixed(0) : '--'}
                          </p>
                      </div>
                      <div className="bg-slate-50 rounded-lg p-4">
                          <p className="text-xs text-slate-600 font-semibold uppercase tracking-wider">Phase</p>
                          <p className="text-xl font-bold text-slate-800 mt-2">
                              {comparison.currentPhaseName ?? '--'}
                          </p>
                      </div>
                  </div>

                  <div className="mt-5">
                      <h4 className="text-gray-500 font-bold uppercase tracking-wider text-xs mb-2">Top Highlights</h4>
                      <div className="space-y-2">
                          {(comparison.highlights || []).slice(0, highlightLimit).map((h) => (
                            <div key={`${h.phaseId}-${h.targetId}`} className="p-3 rounded-lg bg-gray-50 border border-gray-100">
                                <div className="flex items-center justify-between gap-3">
                                    <p className="text-sm font-bold text-gray-800">{h.label ?? h.targetId}</p>
                                    <span className={`text-xs font-mono px-2 py-1 rounded-full ${
                                      h.severity === 'error' ? 'bg-red-100 text-red-700' :
                                      h.severity === 'warn' ? 'bg-amber-100 text-amber-800' :
                                      'bg-blue-100 text-blue-700'
                                    }`}>
                                      {typeof h.score === 'number' ? `${h.score.toFixed(0)}` : '--'}
                                    </span>
                                </div>
                                <p className="text-xs text-gray-600 mt-1">{h.message ?? ''}</p>
                                <p className="text-[11px] text-gray-400 mt-1">{h.phaseName ?? h.phaseId}</p>
                            </div>
                          ))}
                          {(!comparison.highlights || comparison.highlights.length === 0) && (
                            <div className="text-sm text-gray-400">Waiting for motion data…</div>
                          )}
                      </div>
                  </div>

                  <div className="mt-5">
                      <h4 className="text-gray-500 font-bold uppercase tracking-wider text-xs mb-2">Top Differences</h4>
                      <div className="space-y-2">
                          {topDeltas.map((d) => (
                            <div key={d.metricId} className="flex items-center justify-between gap-3 p-3 rounded-lg bg-white border border-gray-100">
                                <div>
                                  <p className="text-sm font-semibold text-gray-800">{d.label ?? d.metricId}</p>
                                  <p className="text-xs text-gray-500">
                                    {typeof d.observedAvg === 'number' ? `${d.observedAvg.toFixed(1)}${d.unit ? ` ${d.unit}` : ''}` : '--'}
                                  </p>
                                </div>
                                <div className="text-right">
                                  <p className="text-xs text-gray-400">max Δ</p>
                                  <p className="text-sm font-mono font-bold text-rose-600">
                                    {typeof d.maxDelta === 'number' ? d.maxDelta.toFixed(2) : '--'}
                                  </p>
                                </div>
                            </div>
                          ))}
                          {topDeltas.length === 0 && (
                            <div className="text-sm text-gray-400">Waiting for motion data…</div>
                          )}
                      </div>
                  </div>

                  <div className="mt-5">
                      <h4 className="text-gray-500 font-bold uppercase tracking-wider text-xs mb-2">Live Difference vs Standard</h4>
                      <div className="space-y-2">
                        {phaseTargetDetails.map((t) => (
                          <div key={t.targetId} className="p-3 rounded-lg bg-white border border-gray-100">
                            <div className="flex items-center justify-between gap-3">
                              <p className="text-sm font-semibold text-gray-800">{t.label ?? t.targetId}</p>
                              <span className={`text-xs font-mono px-2 py-1 rounded-full ${
                                t.severity === 'error' ? 'bg-red-100 text-red-700' :
                                t.severity === 'warn' ? 'bg-amber-100 text-amber-800' :
                                'bg-blue-100 text-blue-700'
                              }`}>
                                {t.severity || 'info'}
                              </span>
                            </div>
                            <div className="mt-2 space-y-2">
                              {(t.metrics || []).map((m) => (
                                <div key={`${t.targetId}-${m.metricId}`} className="flex items-start justify-between gap-3 text-xs">
                                  <div className="text-gray-600">
                                    <div className="font-semibold text-gray-700">{m.label ?? m.metricId}{m.unit ? ` · ${m.unit}` : ''}</div>
                                    <div className="text-gray-500">
                                      You: {typeof m.lastValue === 'number' ? m.lastValue.toFixed(1) : '--'} | Target: {formatExpected(m)}
                                    </div>
                                  </div>
                                  {(() => {
                                    const hint = buildCorrectionHint(m);
                                    const toneClass =
                                      hint.tone === 'good'
                                        ? 'bg-emerald-50 text-emerald-700'
                                        : hint.tone === 'warn'
                                          ? 'bg-amber-50 text-amber-800'
                                          : 'bg-gray-50 text-gray-500';
                                    return (
                                      <div className={`shrink-0 px-2 py-1 rounded-full text-[11px] font-semibold ${toneClass}`}>
                                        <span className="mr-1">{hint.icon}</span>{hint.text}
                                      </div>
                                    );
                                  })()}
                                </div>
                              ))}
                              {(!t.metrics || t.metrics.length === 0) && (
                                <div className="text-xs text-gray-400">Waiting for metric data…</div>
                              )}
                            </div>
                            {t.message && (
                              <div className="mt-2 text-[11px] text-gray-500">{t.message}</div>
                            )}
                          </div>
                        ))}
                        {phaseTargetDetails.length === 0 && (
                          <div className="text-sm text-gray-400">Waiting for motion data…</div>
                        )}
                      </div>
                  </div>
              </div>

              {/* Counter Card */}
              <div className="bg-white p-6 rounded-xl shadow-lg border-t-4 border-blue-500 flex flex-col items-center justify-center min-h-[160px]">
                  <h3 className="text-gray-500 font-bold uppercase tracking-wider mb-2">Reps</h3>
                  <div className="text-7xl font-mono font-extrabold text-blue-600">
                      {standardId === 'squat' ? stats.count : '--'}
                  </div>
                  <p className="text-sm text-gray-400 mt-2">
                    {standardId === 'squat' ? 'Sets: 1' : 'Rep counting is available for Squat only'}
                  </p>
              </div>

              {/* Angle Meter */}
              <div className="bg-white p-6 rounded-xl shadow-lg border-t-4 border-purple-500">
                  <h3 className="text-gray-500 font-bold uppercase tracking-wider mb-4 flex justify-between">
                      <span>{sessionAngle.label}</span>
                      <span className="text-purple-600 font-mono">
                        {typeof sessionAngle.value === 'number' ? `${Math.round(sessionAngle.value)}°` : '--'}
                      </span>
                  </h3>
                  
                  {/* Visual Angle Meter */}
                  <div className="w-full h-4 bg-gray-200 rounded-full overflow-hidden mb-2">
                      <div 
                        className={`h-full transition-all duration-300 ${
                          typeof sessionAngle.value === 'number' && sessionAngle.value < 90 ? 'bg-green-500' : 'bg-purple-500'
                        }`}
                        style={{
                          width: `${
                            typeof sessionAngle.value === 'number' ? Math.min((sessionAngle.value / 180) * 100, 100) : 0
                          }%`
                        }}
                      ></div>
                  </div>
                  <div className="flex justify-between text-xs text-gray-400">
                      <span>0° (flexed)</span>
                      <span>90° (target)</span>
                      <span>180° (standing)</span>
                  </div>
              </div>

              {/* Feedback Card */}
              {standardId === 'squat' ? (
                <div className={`p-6 rounded-xl shadow-lg border-t-4 transition-colors duration-300 ${
                    stats.feedback === 'Squat' ? 'bg-yellow-50 border-yellow-500' : 
                    stats.feedback === 'Stand' ? 'bg-green-50 border-green-500' : 
                    'bg-white border-gray-300'
                }`}>
                    <h3 className="text-gray-500 font-bold uppercase tracking-wider mb-2">Live Coaching</h3>
                    <div className="flex items-center gap-3">
                        <span className="text-3xl">
                            {stats.feedback === 'Squat' ? '⬇️' : stats.feedback === 'Stand' ? '⬆️' : '🧘'}
                        </span>
                        <p className={`text-2xl font-bold ${
                            stats.feedback === 'Squat' ? 'text-yellow-700' : 
                            stats.feedback === 'Stand' ? 'text-green-700' : 
                            'text-gray-700'
                        }`}>
                            {stats.feedback}
                        </p>
                    </div>
                    <p className="text-sm text-gray-500 mt-2">
                        {stats.feedback === 'Ready' ? 'Stand in the center of the frame. A side view works best.' : 
                         stats.feedback === 'Squat' ? 'Keep your back straight and avoid letting your knees go past your toes.' : 
                         'Nice! Keep this pace.'}
                    </p>
                </div>
              ) : (
                <div className="p-6 rounded-xl shadow-lg border-t-4 bg-white border-gray-300">
                  <h3 className="text-gray-500 font-bold uppercase tracking-wider mb-2">Coaching</h3>
                  <p className="text-sm text-gray-600">{coachingText}</p>
                  <p className="text-xs text-gray-400 mt-2">This guidance is based on the selected action standard.</p>
                </div>
              )}
          </div>
      </div>
    </div>
  );
};

export default Workout;
