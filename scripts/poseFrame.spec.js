import assert from 'node:assert/strict';
import { buildPoseFrame } from '../src/components/ai/poseFrame.js';

const kp = (name, x, y, score = 1) => ({ name, x, y, score });

const mkPose = (keypoints) => ({ keypoints, score: 0.9 });

const runBasic = () => {
  const pose = mkPose([
    kp('left_hip', 0, 0),
    kp('left_knee', 0, 1),
    kp('left_ankle', 1, 1),
  ]);
  const frame = buildPoseFrame(pose, 100, 100);
  assert.ok(frame);
  assert.equal(Math.round(frame.angles.leftKneeDeg), 90);
};

const runMissing = () => {
  const pose = mkPose([
    kp('left_hip', 0, 0, 0.1),
    kp('left_knee', 0, 1, 0.1),
    kp('left_ankle', 1, 1, 0.1),
  ]);
  const frame = buildPoseFrame(pose, 100, 100, { keypointScoreThreshold: 0.3 });
  assert.ok(frame);
  assert.equal(frame.angles.leftKneeDeg, null);
};

const runSmoothing = () => {
  const prev = {
    keypoints: {
      left_hip: { name: 'left_hip', x: 0, y: 0, score: 1 },
    },
  };
  const pose = mkPose([kp('left_hip', 10, 0)]);
  const frame = buildPoseFrame(pose, 10, 10, {
    prevFrame: prev,
    smoothing: { enabled: true, alpha: 0.5 },
  });
  assert.ok(frame.keypointsSmoothed);
  assert.equal(frame.keypointsSmoothed.left_hip.x, 5);
  assert.equal(frame.keypointsNormalized.left_hip.x, 0.5);
};

const runInvalid = () => {
  const pose = mkPose([kp('left_hip', 0, 0)]);
  const frame = buildPoseFrame(pose, 0, 100);
  assert.equal(frame, null);
};

runBasic();
runMissing();
runSmoothing();
runInvalid();
console.log('poseFrame.spec.js ok');
