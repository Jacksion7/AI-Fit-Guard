import React, { useRef, useEffect, useState, useCallback } from 'react';
import Webcam from 'react-webcam';
import * as tf from '@tensorflow/tfjs';
import * as poseDetection from '@tensorflow-models/pose-detection';
import '@tensorflow/tfjs-backend-webgl';
import { SquatCounter } from './correctionLogic';
import { buildPoseFrame } from './poseFrame';
import { KEYPOINT_SCORE_THRESHOLD } from './poseConstants';

const SETTINGS_STORAGE_KEY = 'ai_fitguard_camera_settings_v1';

const MODEL_TYPE_OPTIONS = [
  { value: 'SINGLEPOSE_LIGHTNING', label: 'Lightning (fast)' },
  { value: 'SINGLEPOSE_THUNDER', label: 'Thunder (accurate)' },
];

const BACKEND_OPTIONS = [
  { value: 'webgl', label: 'WebGL' },
  { value: 'cpu', label: 'CPU' },
];

const PRESET_OPTIONS = [
  {
    id: 'balanced',
    label: 'Balanced',
    desc: 'Stable and smooth',
    values: {
      modelType: 'SINGLEPOSE_LIGHTNING',
      backend: 'webgl',
      targetFps: 12,
      keypointThreshold: 0.3,
      minPoseScore: 0.2,
      smoothingEnabled: true,
      smoothingAlpha: 0.4,
      stabilityEnabled: true,
      stabilityWindow: 5,
    },
  },
  {
    id: 'precision',
    label: 'Precision',
    desc: 'Higher accuracy',
    values: {
      modelType: 'SINGLEPOSE_THUNDER',
      backend: 'webgl',
      targetFps: 10,
      keypointThreshold: 0.35,
      minPoseScore: 0.25,
      smoothingEnabled: true,
      smoothingAlpha: 0.5,
      stabilityEnabled: true,
      stabilityWindow: 5,
    },
  },
  {
    id: 'performance',
    label: 'Performance',
    desc: 'Lower latency',
    values: {
      modelType: 'SINGLEPOSE_LIGHTNING',
      backend: 'webgl',
      targetFps: 18,
      keypointThreshold: 0.25,
      minPoseScore: 0.15,
      smoothingEnabled: false,
      smoothingAlpha: 0.4,
      stabilityEnabled: false,
      stabilityWindow: 3,
    },
  },
];

const PoseDetector = ({ onStatsUpdate, onPoseFrame, highlightKeypoints }) => {
  const webcamRef = useRef(null);
  const canvasRef = useRef(null);
  const rafRef = useRef(null);
  const runningRef = useRef(false);
  const detectorRef = useRef(null);
  const inFlightRef = useRef(false);
  const lastInferAtRef = useRef(0);
  const lastPoseFrameRef = useRef(null);
  const perfRef = useRef({ lastTs: 0, fps: null, inferMs: null, lastUiUpdate: 0 });
  const isPausedRef = useRef(false);
  const targetFpsRef = useRef(12);
  const highlightKeypointsRef = useRef([]);
  const onStatsUpdateRef = useRef(null);
  const onPoseFrameRef = useRef(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  const [devices, setDevices] = useState([]);
  const [selectedDeviceId, setSelectedDeviceId] = useState('');
  const [activeDeviceId, setActiveDeviceId] = useState('');
  const [webcamKey, setWebcamKey] = useState(0);
  const [zoom, setZoom] = useState(1);
  const [isMirrored, setIsMirrored] = useState(true);
  const [trackZoomSupported, setTrackZoomSupported] = useState(false);
  const [perfStats, setPerfStats] = useState({ fps: null, inferMs: null });
  const [isPaused, setIsPaused] = useState(false);
  const [modelType, setModelType] = useState('SINGLEPOSE_LIGHTNING');
  const [backend, setBackend] = useState('webgl');
  const [activeBackend, setActiveBackend] = useState(null);
  const [backendWarning, setBackendWarning] = useState(null);
  const [targetFps, setTargetFps] = useState(12);
  const [keypointThreshold, setKeypointThreshold] = useState(Math.max(KEYPOINT_SCORE_THRESHOLD, 0.35));
  const [minPoseScore, setMinPoseScore] = useState(0.25);
  const [smoothingEnabled, setSmoothingEnabled] = useState(true);
  const [smoothingAlpha, setSmoothingAlpha] = useState(0.5);
  const [stabilityEnabled, setStabilityEnabled] = useState(true);
  const [stabilityWindow, setStabilityWindow] = useState(5);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [sheetOffset, setSheetOffset] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const dragStartRef = useRef({ y: 0, offset: 0 });
  const keypointHistoryRef = useRef([]);
  
  // Logic state
  const squatCounter = useRef(new SquatCounter({ keypointScoreThreshold: KEYPOINT_SCORE_THRESHOLD }));
  const [currentFeedback, setCurrentFeedback] = useState("Ready");

  useEffect(() => {
    highlightKeypointsRef.current = Array.isArray(highlightKeypoints) ? highlightKeypoints : [];
  }, [highlightKeypoints]);

  useEffect(() => {
    onStatsUpdateRef.current = typeof onStatsUpdate === 'function' ? onStatsUpdate : null;
  }, [onStatsUpdate]);

  useEffect(() => {
    onPoseFrameRef.current = typeof onPoseFrame === 'function' ? onPoseFrame : null;
  }, [onPoseFrame]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    try {
      const raw = window.localStorage.getItem(SETTINGS_STORAGE_KEY);
      if (!raw) return;
      const saved = JSON.parse(raw);
      if (saved?.modelType) setModelType(saved.modelType);
      if (saved?.backend) setBackend(saved.backend);
      if (typeof saved?.targetFps === 'number') setTargetFps(saved.targetFps);
      if (typeof saved?.keypointThreshold === 'number') setKeypointThreshold(saved.keypointThreshold);
      if (typeof saved?.minPoseScore === 'number') setMinPoseScore(saved.minPoseScore);
      if (typeof saved?.smoothingEnabled === 'boolean') setSmoothingEnabled(saved.smoothingEnabled);
      if (typeof saved?.smoothingAlpha === 'number') setSmoothingAlpha(saved.smoothingAlpha);
      if (typeof saved?.stabilityEnabled === 'boolean') setStabilityEnabled(saved.stabilityEnabled);
      if (typeof saved?.stabilityWindow === 'number') setStabilityWindow(saved.stabilityWindow);
      if (typeof saved?.isMirrored === 'boolean') setIsMirrored(saved.isMirrored);
      if (typeof saved?.zoom === 'number') setZoom(saved.zoom);
      if (saved?.selectedDeviceId) setSelectedDeviceId(saved.selectedDeviceId);
    } catch {
      //
    }
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const payload = {
      modelType,
      backend,
      targetFps,
      keypointThreshold,
      minPoseScore,
      smoothingEnabled,
      smoothingAlpha,
      stabilityEnabled,
      stabilityWindow,
      isMirrored,
      zoom,
      selectedDeviceId,
    };
    try {
      window.localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(payload));
    } catch {
      //
    }
  }, [
    modelType,
    backend,
    targetFps,
    keypointThreshold,
    minPoseScore,
    smoothingEnabled,
    smoothingAlpha,
    stabilityEnabled,
    stabilityWindow,
    isMirrored,
    zoom,
    selectedDeviceId,
  ]);

  useEffect(() => {
    if (!settingsOpen) return;
    setSheetOffset(0);
    setIsDragging(false);
    const handler = (e) => {
      if (e.key === 'Escape') setSettingsOpen(false);
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [settingsOpen]);

  useEffect(() => {
    isPausedRef.current = isPaused;
  }, [isPaused]);

  useEffect(() => {
    targetFpsRef.current = targetFps;
  }, [targetFps]);
  useEffect(() => {
    squatCounter.current.setKeypointScoreThreshold(keypointThreshold);
  }, [keypointThreshold]);

  const refreshDevices = useCallback(async () => {
    const media = navigator.mediaDevices;
    if (!media?.enumerateDevices) return;
    const list = await media.enumerateDevices();
    const cams = list.filter((d) => d.kind === 'videoinput');
    setDevices(cams);
    if (selectedDeviceId && !cams.some((d) => d.deviceId === selectedDeviceId)) {
      setSelectedDeviceId('');
      setWebcamKey((x) => x + 1);
    }
  }, [selectedDeviceId]);

  useEffect(() => {
    refreshDevices();
  }, [refreshDevices]);

  useEffect(() => {
    const media = navigator.mediaDevices;
    if (!media?.addEventListener) return;
    const handler = () => refreshDevices();
    media.addEventListener('devicechange', handler);
    return () => media.removeEventListener('devicechange', handler);
  }, [refreshDevices]);

  const applyTrackZoom = useCallback(async (nextZoom) => {
    const track = webcamRef.current?.stream?.getVideoTracks?.()?.[0];
    if (!track?.getCapabilities || !track?.applyConstraints) {
      setTrackZoomSupported(false);
      return;
    }
    const caps = track.getCapabilities();
    if (!caps || typeof caps.zoom !== 'object' || caps.zoom == null) {
      setTrackZoomSupported(false);
      return;
    }
    const min = typeof caps.zoom.min === 'number' ? caps.zoom.min : 1;
    const max = typeof caps.zoom.max === 'number' ? caps.zoom.max : min;
    const z = Math.max(min, Math.min(max, nextZoom));
    try {
      await track.applyConstraints({ advanced: [{ zoom: z }] });
      setTrackZoomSupported(true);
    } catch {
      setTrackZoomSupported(false);
    }
  }, []);

  useEffect(() => {
    applyTrackZoom(zoom);
  }, [applyTrackZoom, zoom]);

  const drawCanvas = useCallback((poses, video, videoWidth, videoHeight, canvas, analysisResult) => {
    const ctx = canvas.getContext("2d");
    ctx.clearRect(0, 0, videoWidth, videoHeight);
    
    if (poses && poses.length > 0) {
        const keypoints = poses[0].keypoints;
        const highlightSet = new Set(highlightKeypointsRef.current);
        
        let skeletonColor = "aqua";
        if (analysisResult) {
            if (analysisResult.feedback === "Stand" && analysisResult.isCorrect) {
                skeletonColor = "#4ade80";
            } else if (analysisResult.feedback === "Squat") {
                skeletonColor = "#fbbf24";
            }
        }

        keypoints.forEach((keypoint) => {
             if (keypoint.score > keypointThreshold) {
                 const { x, y } = keypoint;
                 const isHighlighted = !!keypoint.name && highlightSet.has(keypoint.name);
                 const pointColor = isHighlighted ? "#fb7185" : skeletonColor;
                 ctx.beginPath();
                 ctx.arc(x, y, 6, 0, 2 * Math.PI);
                 ctx.fillStyle = pointColor;
                 ctx.fill();
                 ctx.strokeStyle = "white";
                 ctx.lineWidth = 2;
                 ctx.stroke();
             }
        });
        
        const adjacentKeyPoints = poseDetection.util.getAdjacentPairs(poseDetection.SupportedModels.MoveNet);
        adjacentKeyPoints.forEach(([i, j]) => {
            const kp1 = keypoints[i];
            const kp2 = keypoints[j];
            if (kp1.score > keypointThreshold && kp2.score > keypointThreshold) {
                const isHighlighted =
                  (!!kp1.name && highlightSet.has(kp1.name)) && (!!kp2.name && highlightSet.has(kp2.name));
                ctx.beginPath();
                ctx.moveTo(kp1.x, kp1.y);
                ctx.lineTo(kp2.x, kp2.y);
                ctx.lineWidth = isHighlighted ? 6 : 4;
                ctx.strokeStyle = isHighlighted ? "#fb7185" : skeletonColor;
                ctx.stroke();
            }
        });

        if (analysisResult) {
            ctx.font = "bold 24px Arial";
            ctx.fillStyle = skeletonColor;
            ctx.fillText(`Angle: ${analysisResult.angle}°`, 20, 40);
        }
    }
  }, [keypointThreshold]);

  const stopLoop = useCallback(() => {
    runningRef.current = false;
    if (rafRef.current) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
  }, []);

  const detect = useCallback(async () => {
    const detector = detectorRef.current;
    if (!detector) return;
    if (inFlightRef.current) return;
    if (
      typeof webcamRef.current !== "undefined" &&
      webcamRef.current !== null &&
      webcamRef.current.video &&
      webcamRef.current.video.readyState === 4 &&
      canvasRef.current
    ) {
      inFlightRef.current = true;
      try {
        const video = webcamRef.current.video;
        if (video.paused || video.ended) return;
        const videoWidth = video.videoWidth;
        const videoHeight = video.videoHeight;
        if (!videoWidth || !videoHeight) return;

        webcamRef.current.video.width = videoWidth;
        webcamRef.current.video.height = videoHeight;
        canvasRef.current.width = videoWidth;
        canvasRef.current.height = videoHeight;

        const inferStart = performance.now();
        let poses = [];
        try {
          poses = await detector.estimatePoses(video, {
            maxPoses: 1,
            flipHorizontal: isMirrored,
          });
        } catch (e) {
          const msg = String(e?.message || '');
          if (msg.includes('importExternalTexture') || msg.includes('back resource')) {
            setError('Camera frame cannot be imported by GPU right now. Please reload and allow camera access again.');
            setIsLoading(false);
            stopLoop();
            return;
          }
          throw e;
        }
        
        const inferEnd = performance.now();
        const perf = perfRef.current;
        if (perf.lastTs) {
          const fpsInst = 1000 / Math.max(1, inferEnd - perf.lastTs);
          perf.fps = perf.fps == null ? fpsInst : perf.fps * 0.8 + fpsInst * 0.2;
        }
        const inferMs = inferEnd - inferStart;
        perf.inferMs = perf.inferMs == null ? inferMs : perf.inferMs * 0.8 + inferMs * 0.2;
        perf.lastTs = inferEnd;
        if (inferEnd - perf.lastUiUpdate > 500) {
          perf.lastUiUpdate = inferEnd;
          setPerfStats({
            fps: perf.fps == null ? null : Math.round(perf.fps),
            inferMs: perf.inferMs == null ? null : Math.round(perf.inferMs),
          });
        }

        if (poses.length > 0) {
            const pose = poses[0];
            if (typeof pose.score === 'number' && pose.score < minPoseScore) {
              if (onPoseFrameRef.current) onPoseFrameRef.current(null);
              const ctx = canvasRef.current.getContext("2d");
              ctx.clearRect(0, 0, videoWidth, videoHeight);
              return;
            }
            const history = keypointHistoryRef.current;
            if (stabilityEnabled && Array.isArray(pose.keypoints)) {
              history.push(pose.keypoints);
              const maxWindow = Math.max(2, Math.min(9, Math.round(stabilityWindow)));
              while (history.length > maxWindow) history.shift();
            } else {
              history.length = 0;
            }

            let stablePose = pose;
            if (stabilityEnabled && history.length >= 2) {
              const latest = history[history.length - 1] || [];
              const count = latest.length;
              const stableKeypoints = [];
              for (let i = 0; i < count; i += 1) {
                const samples = history
                  .map((frame) => frame[i])
                  .filter((kp) => kp && typeof kp.x === 'number' && typeof kp.y === 'number' && (kp.score ?? 0) >= keypointThreshold);
                if (samples.length === 0) {
                  stableKeypoints.push(latest[i]);
                  continue;
                }
                const xs = samples.map((kp) => kp.x).sort((a, b) => a - b);
                const ys = samples.map((kp) => kp.y).sort((a, b) => a - b);
                const mid = Math.floor(xs.length / 2);
                const x = xs[mid];
                const y = ys[mid];
                const scoreAvg = samples.reduce((s, kp) => s + (kp.score ?? 0), 0) / samples.length;
                stableKeypoints.push({ ...latest[i], x, y, score: scoreAvg });
              }
              stablePose = { ...pose, keypoints: stableKeypoints };
            }
            let frame = null;
            if (onPoseFrameRef.current) {
                frame = buildPoseFrame(stablePose, videoWidth, videoHeight, {
                  keypointScoreThreshold: keypointThreshold,
                  prevFrame: lastPoseFrameRef.current,
                  smoothing: smoothingEnabled ? { enabled: true, alpha: smoothingAlpha } : null,
                });
                onPoseFrameRef.current(frame);
            }
            if (frame) lastPoseFrameRef.current = frame;
            const result = frame
              ? squatCounter.current.analyzeFrame(frame)
              : squatCounter.current.analyze(stablePose.keypoints);
            if (result) {
                setCurrentFeedback(result.feedback);
                if (onStatsUpdateRef.current) onStatsUpdateRef.current(result);
            }
            drawCanvas([stablePose], video, videoWidth, videoHeight, canvasRef.current, result);
        } else {
            if (onPoseFrameRef.current) onPoseFrameRef.current(null);
            const ctx = canvasRef.current.getContext("2d");
            ctx.clearRect(0, 0, videoWidth, videoHeight);
        }
      } finally {
        inFlightRef.current = false;
      }
    }
  }, [drawCanvas, isMirrored, keypointThreshold, minPoseScore, smoothingAlpha, smoothingEnabled, stabilityEnabled, stabilityWindow, stopLoop]);

  const runMovenet = useCallback(async () => {
    try {
      setIsLoading(true);
      setError(null);
      setBackendWarning(null);
      setPerfStats({ fps: null, inferMs: null });
      perfRef.current = { lastTs: 0, fps: null, inferMs: null, lastUiUpdate: 0 };
      lastPoseFrameRef.current = null;
      lastInferAtRef.current = 0;

      let didTimeout = false;
      const timeoutId = setTimeout(() => {
        didTimeout = true;
        setError("Model loading is taking too long. Please check your network connection (Google servers).");
      }, 15000);

      try {
        await tf.setBackend(backend);
        setActiveBackend(backend);
        setBackendWarning(null);
      } catch {
        try {
          await tf.setBackend('cpu');
          setActiveBackend('cpu');
          setBackendWarning(`Backend "${backend}" unavailable, fell back to CPU.`);
        } catch {
          setBackendWarning(`Backend "${backend}" unavailable. Please refresh and try again.`);
        }
      }
      await tf.ready();
      
      const modelTypeEnum =
        poseDetection.movenet.modelType[modelType] ??
        poseDetection.movenet.modelType.SINGLEPOSE_LIGHTNING;
      const modelUrl =
        modelType === 'SINGLEPOSE_THUNDER'
          ? 'https://tfhub.dev/google/tfjs-model/movenet/singlepose/thunder/4'
          : 'https://tfhub.dev/google/tfjs-model/movenet/singlepose/lightning/4';
      const detectorConfig = { 
          modelType: modelTypeEnum,
          modelUrl,
      };
      const detector = await poseDetection.createDetector(poseDetection.SupportedModels.MoveNet, detectorConfig);
      detectorRef.current = detector;
      
      clearTimeout(timeoutId);
      if (didTimeout) setError(null);
      setIsLoading(false);
      runningRef.current = true;
      const loop = () => {
        if (!runningRef.current) return;
        const now = performance.now();
        const clampedFps = Math.max(1, Math.min(60, targetFpsRef.current || 12));
        const targetInterval = 1000 / clampedFps;
        if (!document.hidden && !isPausedRef.current && now - lastInferAtRef.current >= targetInterval) {
          lastInferAtRef.current = now;
          detect();
        }
        rafRef.current = requestAnimationFrame(loop);
      };
      rafRef.current = requestAnimationFrame(loop);
    } catch (err) {
      console.error("MoveNet load error:", err);
      setError(`Load failed: ${err.message || "Please check your network"}`);
      setIsLoading(false);
      stopLoop();
    }
  }, [backend, detect, modelType, stopLoop]);

  useEffect(() => {
    runMovenet();
    return () => {
      runningRef.current = false;
      if (rafRef.current) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
      if (detectorRef.current && typeof detectorRef.current.dispose === 'function') {
        detectorRef.current.dispose();
      }
      detectorRef.current = null;
      lastPoseFrameRef.current = null;
    };
  }, [runMovenet]);

  useEffect(() => {
    const webcam = webcamRef.current;
    return () => {
      const stream = webcam?.stream;
      if (stream && typeof stream.getTracks === 'function') {
        for (const t of stream.getTracks()) t.stop();
      }
    };
  }, []);

  if (error) {
      return (
        <div className="text-white text-center p-10 bg-gray-800 rounded-lg">
            <p className="text-red-400 font-bold mb-2">❌ Error</p>
            <p>{error}</p>
            <button 
                onClick={() => window.location.reload()} 
                className="mt-4 bg-blue-600 px-4 py-2 rounded text-white hover:bg-blue-700"
            >
                Retry
            </button>
        </div>
      );
  }

  const idealFps = Math.min(30, Math.max(5, Math.round(targetFps * 2)));
  const videoConstraints = selectedDeviceId
    ? { deviceId: { exact: selectedDeviceId }, width: { ideal: 1280 }, height: { ideal: 720 }, frameRate: { ideal: idealFps } }
    : { facingMode: 'user', width: { ideal: 1280 }, height: { ideal: 720 }, frameRate: { ideal: idealFps } };

  const handleCameraChange = (e) => {
    const id = e.target.value;
    setSelectedDeviceId(id);
    setWebcamKey((x) => x + 1);
  };

  const handleUserMedia = async () => {
    await refreshDevices();
    const track = webcamRef.current?.stream?.getVideoTracks?.()?.[0];
    const id = track?.getSettings?.()?.deviceId;
    if (id) setActiveDeviceId(id);
  };

  const handleUserMediaError = (e) => {
    const name = e?.name || '';
    if (name === 'NotAllowedError' || name === 'PermissionDeniedError') {
      setError('Camera permission denied. Please allow camera access and retry.');
      setIsLoading(false);
      stopLoop();
      return;
    }
    if (name === 'NotFoundError' || name === 'DevicesNotFoundError') {
      setError('No camera device found. Please connect a camera and retry.');
      setIsLoading(false);
      stopLoop();
      return;
    }
    if (name === 'NotReadableError' || name === 'TrackStartError') {
      setError('Camera is in use by another application. Close it and retry.');
      setIsLoading(false);
      stopLoop();
      return;
    }
    setError(`Camera error: ${name || 'unknown'}`);
    setIsLoading(false);
    stopLoop();
  };

  const viewportStyle = {
    width: '100%',
    height: '100%',
    transform: `${isMirrored ? 'scaleX(-1) ' : ''}scale(${zoom})`,
    transformOrigin: 'center center',
    objectFit: 'contain',
  };

  return (
    <div className="relative w-full aspect-video flex justify-center items-center">
      {isLoading && (
          <div className="absolute z-10 text-white font-bold text-xl animate-pulse flex flex-col items-center">
              <span>🚀 Loading model...</span>
              <span className="text-sm font-normal mt-2 text-gray-300">The first load may take a while</span>
          </div>
      )}
      
      {/* Visual Feedback Overlay */}
      {!isLoading && !error && (
          <div className="absolute top-4 left-4 z-20 bg-black/50 px-4 py-2 rounded-full text-white font-bold backdrop-blur-sm">
              {currentFeedback}
          </div>
      )}

      {!isLoading && !error && (
        <button
          type="button"
          className="absolute top-4 right-4 z-30 bg-white text-zinc-900 rounded-full px-4 py-2 text-sm font-semibold shadow-md border border-zinc-200"
          onClick={() => setSettingsOpen(true)}
        >
          Settings
        </button>
      )}

      {!isLoading && !error && settingsOpen && (
        <div
          className="absolute inset-0 z-40 flex items-end sm:items-center justify-center bg-black/40 backdrop-blur-sm"
          onClick={() => setSettingsOpen(false)}
        >
          <div
            className="w-full sm:w-[560px] max-h-[85vh] overflow-auto rounded-2xl bg-white text-zinc-900 p-5 border border-black/10 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
            style={{
              transform: `translateY(${sheetOffset}px)`,
              transition: isDragging ? 'none' : 'transform 200ms ease',
            }}
            onTouchStart={(e) => {
              const touch = e.touches[0];
              dragStartRef.current = { y: touch.clientY, offset: sheetOffset };
              setIsDragging(true);
            }}
            onTouchMove={(e) => {
              if (!isDragging) return;
              const touch = e.touches[0];
              const delta = touch.clientY - dragStartRef.current.y;
              setSheetOffset(Math.max(0, dragStartRef.current.offset + delta));
            }}
            onTouchEnd={() => {
              setIsDragging(false);
              if (sheetOffset > 120) {
                setSettingsOpen(false);
              }
              setSheetOffset(0);
            }}
          >
            <div className="sm:hidden flex justify-center pb-2">
              <div className="h-1.5 w-10 rounded-full bg-zinc-300" />
            </div>
            <div className="flex items-center justify-between">
              <div>
                <div className="text-lg font-semibold">Camera & Tracking</div>
                <div className="text-xs text-zinc-500">Tune detection and device behavior</div>
              </div>
              <button
                type="button"
                className="px-3 py-1 rounded bg-zinc-100 text-sm"
                onClick={() => setSettingsOpen(false)}
              >
                Close
              </button>
            </div>

            <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="rounded-xl bg-zinc-50 p-3 border border-zinc-200 sm:col-span-2">
                <div className="text-xs uppercase tracking-wider text-zinc-500">Presets</div>
                <div className="mt-3 grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {PRESET_OPTIONS.map((preset) => (
                    <button
                      key={preset.id}
                      type="button"
                      className="text-left rounded-xl border border-zinc-200 bg-white px-3 py-2 hover:border-zinc-300"
                      onClick={() => {
                        setModelType(preset.values.modelType);
                        setBackend(preset.values.backend);
                        setTargetFps(preset.values.targetFps);
                        setKeypointThreshold(preset.values.keypointThreshold);
                        setMinPoseScore(preset.values.minPoseScore);
                        setSmoothingEnabled(preset.values.smoothingEnabled);
                        setSmoothingAlpha(preset.values.smoothingAlpha);
                        setStabilityEnabled(preset.values.stabilityEnabled);
                        setStabilityWindow(preset.values.stabilityWindow);
                      }}
                    >
                      <div className="text-sm font-semibold text-zinc-800">{preset.label}</div>
                      <div className="text-xs text-zinc-500">{preset.desc}</div>
                    </button>
                  ))}
                </div>
              </div>
              <div className="rounded-xl bg-zinc-50 p-3 border border-zinc-200">
                <div className="text-xs uppercase tracking-wider text-zinc-500">Device</div>
                <select
                  className="mt-2 w-full bg-white border border-zinc-200 text-zinc-900 text-sm rounded-lg px-2 py-1"
                  value={selectedDeviceId || ''}
                  onChange={handleCameraChange}
                >
                  <option value="">{activeDeviceId ? 'Default (current)' : 'Default'}</option>
                  {devices.map((d) => (
                    <option key={d.deviceId} value={d.deviceId}>
                      {d.label || `Camera ${d.deviceId.slice(0, 6)}`}
                    </option>
                  ))}
                </select>
                <div className="mt-2 text-xs text-zinc-500">
                  Model: {modelType === 'SINGLEPOSE_THUNDER' ? 'Thunder' : 'Lightning'}
                </div>
                <div className="text-xs text-zinc-500">
                  Backend: {activeBackend || backend}
                </div>
                {backendWarning && <div className="mt-1 text-xs text-amber-600">{backendWarning}</div>}
              </div>

              <div className="rounded-xl bg-zinc-50 p-3 border border-zinc-200">
                <div className="text-xs uppercase tracking-wider text-zinc-500">Session</div>
                <div className="mt-2 flex items-center justify-between">
                  <div className="text-sm text-zinc-700">Mirror view</div>
                  <label className="flex items-center gap-2 text-sm">
                    <input
                      type="checkbox"
                      checked={isMirrored}
                      onChange={(e) => setIsMirrored(e.target.checked)}
                    />
                    <span className="text-zinc-700">{isMirrored ? 'On' : 'Off'}</span>
                  </label>
                </div>
                <div className="mt-3 flex items-center justify-between">
                  <div className="text-sm text-zinc-700">Detection</div>
                  <button
                    type="button"
                    className="px-2 py-1 rounded bg-white border border-zinc-200 text-xs"
                    onClick={() => setIsPaused((v) => !v)}
                  >
                    {isPaused ? 'Resume' : 'Pause'}
                  </button>
                </div>
                <div className="mt-3 text-xs text-zinc-500">
                  Perf: {perfStats.fps ?? '--'} FPS · {perfStats.inferMs ?? '--'} ms
                </div>
              </div>
            </div>

            <div className="mt-4 rounded-xl bg-zinc-50 p-3 border border-zinc-200">
              <div className="text-xs uppercase tracking-wider text-zinc-500">Zoom</div>
              <div className="mt-2 flex items-center justify-between text-xs text-zinc-500">
                <span>{trackZoomSupported ? 'optical' : 'digital'} · {zoom.toFixed(1)}x</span>
                <div className="flex gap-2">
                  <button
                    type="button"
                    className="px-2 py-1 rounded bg-white border border-zinc-200"
                    onClick={() => setZoom((z) => Math.max(1, Math.round((z - 0.1) * 10) / 10))}
                  >
                    -
                  </button>
                  <button
                    type="button"
                    className="px-3 py-1 rounded bg-white border border-zinc-200"
                    onClick={() => setZoom(1)}
                  >
                    Reset
                  </button>
                  <button
                    type="button"
                    className="px-2 py-1 rounded bg-white border border-zinc-200"
                    onClick={() => setZoom((z) => Math.min(2.5, Math.round((z + 0.1) * 10) / 10))}
                  >
                    +
                  </button>
                </div>
              </div>
              <input
                className="mt-2 w-full"
                type="range"
                min={1}
                max={2.5}
                step={0.1}
                value={zoom}
                onChange={(e) => setZoom(parseFloat(e.target.value))}
              />
            </div>

            <div className="mt-4 rounded-xl bg-zinc-50 p-3 border border-zinc-200">
              <div className="text-xs uppercase tracking-wider text-zinc-500">Detection Tuning</div>
              <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <div className="flex items-center justify-between text-xs text-zinc-500">
                    <span>Target FPS</span>
                    <span>{targetFps} fps</span>
                  </div>
                  <input
                    className="mt-2 w-full"
                    type="range"
                    min={5}
                    max={30}
                    step={1}
                    value={targetFps}
                    onChange={(e) => setTargetFps(parseInt(e.target.value, 10))}
                  />
                </div>
                <div>
                  <div className="flex items-center justify-between text-xs text-zinc-500">
                    <span>Keypoint Threshold</span>
                    <span>{keypointThreshold.toFixed(2)}</span>
                  </div>
                  <input
                    className="mt-2 w-full"
                    type="range"
                    min={0.1}
                    max={0.8}
                    step={0.05}
                    value={keypointThreshold}
                    onChange={(e) => setKeypointThreshold(parseFloat(e.target.value))}
                  />
                </div>
                <div>
                  <div className="flex items-center justify-between text-xs text-zinc-500">
                    <span>Min Pose Score</span>
                    <span>{minPoseScore.toFixed(2)}</span>
                  </div>
                  <input
                    className="mt-2 w-full"
                    type="range"
                    min={0}
                    max={0.8}
                    step={0.05}
                    value={minPoseScore}
                    onChange={(e) => setMinPoseScore(parseFloat(e.target.value))}
                  />
                </div>
                <div>
                  <div className="flex items-center justify-between text-xs text-zinc-500">
                    <span>Smoothing</span>
                    <span>{smoothingEnabled ? 'On' : 'Off'}</span>
                  </div>
                  <label className="mt-2 flex items-center gap-2 text-sm text-zinc-700">
                    <input
                      type="checkbox"
                      checked={smoothingEnabled}
                      onChange={(e) => setSmoothingEnabled(e.target.checked)}
                    />
                    <span className="text-zinc-700">Enable smoothing</span>
                  </label>
                  {smoothingEnabled && (
                    <div className="mt-2">
                      <div className="flex items-center justify-between text-xs text-zinc-500">
                        <span>Smooth Alpha</span>
                        <span>{smoothingAlpha.toFixed(2)}</span>
                      </div>
                      <input
                        className="mt-2 w-full"
                        type="range"
                        min={0.1}
                        max={0.9}
                        step={0.05}
                        value={smoothingAlpha}
                        onChange={(e) => setSmoothingAlpha(parseFloat(e.target.value))}
                      />
                    </div>
                  )}
                </div>
                <div>
                  <div className="flex items-center justify-between text-xs text-zinc-500">
                    <span>Stability Boost</span>
                    <span>{stabilityEnabled ? 'On' : 'Off'}</span>
                  </div>
                  <label className="mt-2 flex items-center gap-2 text-sm text-zinc-700">
                    <input
                      type="checkbox"
                      checked={stabilityEnabled}
                      onChange={(e) => setStabilityEnabled(e.target.checked)}
                    />
                    <span className="text-zinc-700">Median filter on keypoints</span>
                  </label>
                  {stabilityEnabled && (
                    <div className="mt-2">
                      <div className="flex items-center justify-between text-xs text-zinc-500">
                        <span>Window</span>
                        <span>{Math.max(2, Math.min(9, Math.round(stabilityWindow)))} frames</span>
                      </div>
                      <input
                        className="mt-2 w-full"
                        type="range"
                        min={2}
                        max={9}
                        step={1}
                        value={stabilityWindow}
                        onChange={(e) => setStabilityWindow(parseInt(e.target.value, 10))}
                      />
                    </div>
                  )}
                </div>
              </div>
            </div>

            <div className="mt-4 rounded-xl bg-zinc-50 p-3 border border-zinc-200">
              <div className="text-xs uppercase tracking-wider text-zinc-500">Engine</div>
              <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <div className="text-xs text-zinc-500">Model Type</div>
                  <select
                    className="mt-2 w-full bg-white border border-zinc-200 text-zinc-900 text-sm rounded-lg px-2 py-1"
                    value={modelType}
                    onChange={(e) => setModelType(e.target.value)}
                  >
                    {MODEL_TYPE_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>{opt.label}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <div className="text-xs text-zinc-500">Backend</div>
                  <select
                    className="mt-2 w-full bg-white border border-zinc-200 text-zinc-900 text-sm rounded-lg px-2 py-1"
                    value={backend}
                    onChange={(e) => setBackend(e.target.value)}
                  >
                    {BACKEND_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>{opt.label}</option>
                    ))}
                  </select>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      <Webcam
        key={webcamKey}
        ref={webcamRef}
        className="absolute inset-0 w-full h-full z-0"
        style={viewportStyle}
        audio={false}
        videoConstraints={videoConstraints}
        onUserMedia={handleUserMedia}
        onUserMediaError={handleUserMediaError}
        playsInline
      />
      <canvas
        ref={canvasRef}
        className="absolute inset-0 w-full h-full z-10"
        style={viewportStyle}
      />
    </div>
  );
};

export default PoseDetector;
