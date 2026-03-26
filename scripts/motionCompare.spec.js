import assert from 'node:assert/strict';
import { motionStandardsById } from '../src/data/motions/index.js';
import { compareMotion, evaluateRule } from '../src/components/ai/motionCompare/index.js';

const mkFrame = (partial) => ({
  timestamp: Date.now(),
  angles: {},
  torso: {},
  symmetry: {},
  ...partial,
});

const runSquat = () => {
  const standard = motionStandardsById.squat;
  assert.ok(standard);

  const frames = [
    mkFrame({ angles: { kneeAvgDeg: 175, hipAvgDeg: 170 }, torso: { inclineAbsDeg: 10 }, symmetry: { score: 0.9 } }),
    mkFrame({ angles: { kneeAvgDeg: 165, hipAvgDeg: 165 }, torso: { inclineAbsDeg: 12 }, symmetry: { score: 0.9 } }),
    mkFrame({ angles: { kneeAvgDeg: 145, hipAvgDeg: 150 }, torso: { inclineAbsDeg: 20 }, symmetry: { score: 0.8 } }),
    mkFrame({ angles: { kneeAvgDeg: 120, hipAvgDeg: 125 }, torso: { inclineAbsDeg: 25 }, symmetry: { score: 0.7 } }),
    mkFrame({ angles: { kneeAvgDeg: 95, hipAvgDeg: 100 }, torso: { inclineAbsDeg: 30 }, symmetry: { score: 0.6 } }),
    mkFrame({ angles: { kneeAvgDeg: 80, hipAvgDeg: 90 }, torso: { inclineAbsDeg: 35 }, symmetry: { score: 0.6 } }),
    mkFrame({ angles: { kneeAvgDeg: 110, hipAvgDeg: 105 }, torso: { inclineAbsDeg: 30 }, symmetry: { score: 0.6 } }),
    mkFrame({ angles: { kneeAvgDeg: 150, hipAvgDeg: 145 }, torso: { inclineAbsDeg: 20 }, symmetry: { score: 0.7 } }),
    mkFrame({ angles: { kneeAvgDeg: 170, hipAvgDeg: 165 }, torso: { inclineAbsDeg: 12 }, symmetry: { score: 0.8 } }),
  ];

  const out = compareMotion(frames, standard, { highlights: { limit: 5 } });
  assert.ok(out && typeof out === 'object');
  assert.ok(out.phaseScores && Array.isArray(out.phaseScores));
  assert.ok(out.jointDeltas && Array.isArray(out.jointDeltas));
  assert.ok(out.highlights && Array.isArray(out.highlights));
  assert.ok(out.overallScore == null || (out.overallScore >= 0 && out.overallScore <= 100));
  for (const p of out.phaseScores) {
    assert.ok(p.score == null || (p.score >= 0 && p.score <= 100));
    for (const t of p.targets || []) {
      assert.ok(t.score == null || (t.score >= 0 && t.score <= 100));
    }
  }
  for (const h of out.highlights) {
    assert.ok(h.score == null || (h.score >= 0 && h.score <= 100));
  }
  assert.ok(out.phaseScores.some((p) => p.frameCount > 0));
};

const runComposite = () => {
  const standard = motionStandardsById.lunge;
  assert.ok(standard);
  const node = standard.phases[1].targets[0].rule;
  const frame = mkFrame({ angles: { leftKneeDeg: 100, rightKneeDeg: 170 } });
  const r = evaluateRule(node, frame, standard);
  assert.equal(typeof r.ok, 'boolean');
  assert.equal(typeof r.score, 'number');
  assert.ok(r.ok);
};

runSquat();
runComposite();
console.log('motionCompare.spec.js ok');
