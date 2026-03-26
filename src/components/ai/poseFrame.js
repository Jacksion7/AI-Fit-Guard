import { KEYPOINT_SCORE_THRESHOLD } from './poseConstants';

const clamp01 = (v) => Math.max(0, Math.min(1, v));

const toDeg = (rad) => (rad * 180) / Math.PI;

const angleDeg = (a, b, c) => {
  const abx = a.x - b.x;
  const aby = a.y - b.y;
  const cbx = c.x - b.x;
  const cby = c.y - b.y;

  const abLen = Math.hypot(abx, aby);
  const cbLen = Math.hypot(cbx, cby);
  if (!abLen || !cbLen) return null;

  const dot = abx * cbx + aby * cby;
  const cos = Math.max(-1, Math.min(1, dot / (abLen * cbLen)));
  return toDeg(Math.acos(cos));
};

const midpoint = (p1, p2) => ({ x: (p1.x + p2.x) / 2, y: (p1.y + p2.y) / 2 });

const kpToNormalized = (kp, videoWidth, videoHeight) => ({
  x: clamp01(kp.x / videoWidth),
  y: clamp01(kp.y / videoHeight),
  score: kp.score ?? null,
  name: kp.name,
});

const scoreOk = (kp, threshold) => !!kp && (kp.score ?? 0) >= threshold;

const safeAngle = (a, b, c, threshold) => {
  if (!scoreOk(a, threshold) || !scoreOk(b, threshold) || !scoreOk(c, threshold)) return null;
  return angleDeg(a, b, c);
};

const safeMidpoint = (a, b, threshold) => {
  if (!scoreOk(a, threshold) || !scoreOk(b, threshold)) return null;
  return midpoint(a, b);
};

const symmetryFromPair = (leftDeg, rightDeg, maxDiffDeg = 60) => {
  if (leftDeg == null || rightDeg == null) return { diffDeg: null, score: null };
  const diffDeg = Math.abs(leftDeg - rightDeg);
  const score = clamp01(1 - diffDeg / maxDiffDeg);
  return { diffDeg, score };
};

export const buildPoseFrame = (pose, videoWidth, videoHeight, options = {}) => {
  const {
    keypointScoreThreshold = KEYPOINT_SCORE_THRESHOLD,
    smoothing = null,
    prevFrame = null,
    timestamp = Date.now(),
  } = options;

  if (!pose || !Array.isArray(pose.keypoints) || !videoWidth || !videoHeight) {
    return null;
  }

  const keypointsByName = {};
  for (const kp of pose.keypoints) {
    if (kp?.name) keypointsByName[kp.name] = kp;
  }

  let keypointsSmoothed = null;
  const shouldSmooth =
    !!smoothing?.enabled &&
    typeof smoothing?.alpha === 'number' &&
    smoothing.alpha > 0 &&
    smoothing.alpha < 1 &&
    prevFrame?.keypoints;
  if (shouldSmooth) {
    const alpha = smoothing.alpha;
    keypointsSmoothed = {};
    for (const [name, kp] of Object.entries(keypointsByName)) {
      const prev = prevFrame.keypoints?.[name];
      if (!prev) {
        keypointsSmoothed[name] = kp;
        continue;
      }
      keypointsSmoothed[name] = {
        ...kp,
        x: alpha * kp.x + (1 - alpha) * prev.x,
        y: alpha * kp.y + (1 - alpha) * prev.y,
        score: typeof kp.score === 'number' && typeof prev.score === 'number'
          ? alpha * kp.score + (1 - alpha) * prev.score
          : (kp.score ?? prev.score ?? null),
      };
    }
  }

  const keypointsForAngles = keypointsSmoothed || keypointsByName;

  const nkps = {};
  const sourceForNorm = keypointsSmoothed || keypointsByName;
  for (const [name, kp] of Object.entries(sourceForNorm)) {
    if (!kp?.name) continue;
    nkps[name] = kpToNormalized(kp, videoWidth, videoHeight);
  }

  const leftShoulder = keypointsForAngles.left_shoulder;
  const rightShoulder = keypointsForAngles.right_shoulder;
  const leftElbow = keypointsForAngles.left_elbow;
  const rightElbow = keypointsForAngles.right_elbow;
  const leftWrist = keypointsForAngles.left_wrist;
  const rightWrist = keypointsForAngles.right_wrist;
  const leftHip = keypointsForAngles.left_hip;
  const rightHip = keypointsForAngles.right_hip;
  const leftKnee = keypointsForAngles.left_knee;
  const rightKnee = keypointsForAngles.right_knee;
  const leftAnkle = keypointsForAngles.left_ankle;
  const rightAnkle = keypointsForAngles.right_ankle;

  const leftKneeDeg = safeAngle(leftHip, leftKnee, leftAnkle, keypointScoreThreshold);
  const rightKneeDeg = safeAngle(rightHip, rightKnee, rightAnkle, keypointScoreThreshold);

  const leftHipDeg = safeAngle(leftShoulder, leftHip, leftKnee, keypointScoreThreshold);
  const rightHipDeg = safeAngle(rightShoulder, rightHip, rightKnee, keypointScoreThreshold);

  const leftElbowDeg = safeAngle(leftShoulder, leftElbow, leftWrist, keypointScoreThreshold);
  const rightElbowDeg = safeAngle(rightShoulder, rightElbow, rightWrist, keypointScoreThreshold);

  const leftShoulderDeg = safeAngle(leftElbow, leftShoulder, leftHip, keypointScoreThreshold);
  const rightShoulderDeg = safeAngle(rightElbow, rightShoulder, rightHip, keypointScoreThreshold);

  const shoulderMid = safeMidpoint(leftShoulder, rightShoulder, keypointScoreThreshold);
  const hipMid = safeMidpoint(leftHip, rightHip, keypointScoreThreshold);

  let torsoInclineDeg = null;
  let torsoInclineAbsDeg = null;
  if (shoulderMid && hipMid) {
    const vx = shoulderMid.x - hipMid.x;
    const vy = shoulderMid.y - hipMid.y;
    if (vx || vy) {
      torsoInclineDeg = toDeg(Math.atan2(vx, -vy));
      torsoInclineAbsDeg = Math.abs(torsoInclineDeg);
    }
  }

  const kneeSym = symmetryFromPair(leftKneeDeg, rightKneeDeg);
  const hipSym = symmetryFromPair(leftHipDeg, rightHipDeg);
  const elbowSym = symmetryFromPair(leftElbowDeg, rightElbowDeg);
  const shoulderSym = symmetryFromPair(leftShoulderDeg, rightShoulderDeg);

  const symmetryScores = [kneeSym.score, hipSym.score, elbowSym.score, shoulderSym.score].filter(
    (v) => typeof v === 'number',
  );
  const symmetryScore =
    symmetryScores.length > 0
      ? symmetryScores.reduce((sum, v) => sum + v, 0) / symmetryScores.length
      : null;

  const avg = (a, b) => (a != null && b != null ? (a + b) / 2 : null);

  return {
    timestamp,
    video: { width: videoWidth, height: videoHeight },
    poseScore: pose.score ?? null,
    keypoints: keypointsByName,
    keypointsSmoothed,
    keypointsNormalized: nkps,
    angles: {
      leftKneeDeg,
      rightKneeDeg,
      kneeAvgDeg: avg(leftKneeDeg, rightKneeDeg),
      leftHipDeg,
      rightHipDeg,
      hipAvgDeg: avg(leftHipDeg, rightHipDeg),
      leftElbowDeg,
      rightElbowDeg,
      elbowAvgDeg: avg(leftElbowDeg, rightElbowDeg),
      leftShoulderDeg,
      rightShoulderDeg,
      shoulderAvgDeg: avg(leftShoulderDeg, rightShoulderDeg),
    },
    torso: {
      inclineDeg: torsoInclineDeg,
      inclineAbsDeg: torsoInclineAbsDeg,
    },
    symmetry: {
      knee: kneeSym,
      hip: hipSym,
      elbow: elbowSym,
      shoulder: shoulderSym,
      score: symmetryScore,
    },
  };
};
