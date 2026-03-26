import { createPhaseTracker, getOrderedPhases } from './phaseTracker.js';
import { evaluateRule, extractMetricIds } from './rules.js';

const clamp01 = (v) => Math.max(0, Math.min(1, v));
const clamp0100 = (v) => Math.max(0, Math.min(100, v));
const toScore100 = (v) => {
  if (typeof v !== 'number') return null;
  if (!Number.isFinite(v)) return null;
  return clamp0100(Math.round(v * 10000) / 100);
};

const severityRank = (severity) => {
  if (severity === 'error') return 3;
  if (severity === 'warn') return 2;
  if (severity === 'info') return 1;
  return 0;
};

const makeEmptyPhaseAgg = () => ({
  frameCount: 0,
  targets: {},
});

const makeEmptyTargetAgg = (target) => ({
  targetId: target?.id ?? null,
  label: target?.label ?? null,
  severity: target?.severity ?? null,
  weight: typeof target?.weight === 'number' ? target.weight : 1,
  message: target?.message ?? null,
  metricIds: target?.rule ? extractMetricIds(target.rule) : [],
  sumScore: 0,
  count: 0,
  okCount: 0,
  atomsByMetricId: {},
});

const ensureMetricAgg = (targetAgg, metricId) => {
  if (!targetAgg.atomsByMetricId[metricId]) {
    targetAgg.atomsByMetricId[metricId] = {
      metricId,
      observedSum: 0,
      observedCount: 0,
      violationSum: 0,
      violationCount: 0,
      violationMax: 0,
      last: null,
    };
  }
  return targetAgg.atomsByMetricId[metricId];
};

const getDirectionHint = (atom) => {
  if (!atom || typeof atom.value !== 'number' || !atom.expected) return null;
  const v = atom.value;
  const exp = atom.expected;
  if (typeof exp.min === 'number' && typeof exp.max === 'number') {
    if (v < exp.min) return 'increase';
    if (v > exp.max) return 'decrease';
    return 'ok';
  }
  if (typeof exp.value === 'number') {
    if (atom.op === 'lt' || atom.op === 'lte') return v > exp.value ? 'decrease' : 'ok';
    if (atom.op === 'gt' || atom.op === 'gte') return v < exp.value ? 'increase' : 'ok';
    if (typeof exp.tolerance === 'number') {
      if (v < exp.value - exp.tolerance) return 'increase';
      if (v > exp.value + exp.tolerance) return 'decrease';
      return 'ok';
    }
  }
  return null;
};

export const createMotionComparator = (standard, options = {}) => {
  const phases = getOrderedPhases(standard);
  const phaseTracker = createPhaseTracker(standard, options);

  const byPhaseId = {};
  for (const p of phases) byPhaseId[p.id] = makeEmptyPhaseAgg();

  const pushFrame = (frame) => {
    const phaseId = phaseTracker.update(frame);
    if (!phaseId || !byPhaseId[phaseId]) return phaseId;
    const phaseAgg = byPhaseId[phaseId];
    phaseAgg.frameCount += 1;

    const phase = phases.find((p) => p.id === phaseId) ?? null;
    const targets = Array.isArray(phase?.targets) ? phase.targets : [];
    for (const t of targets) {
      if (!t?.id) continue;
      if (!phaseAgg.targets[t.id]) phaseAgg.targets[t.id] = makeEmptyTargetAgg(t);
      const targetAgg = phaseAgg.targets[t.id];
      const result = evaluateRule(t.rule, frame, standard, options);
      const score = typeof result.score === 'number' ? clamp01(result.score) : 0;
      targetAgg.sumScore += score;
      targetAgg.count += 1;
      if (result.ok) targetAgg.okCount += 1;
      for (const atom of result.atoms || []) {
        if (!atom?.metricId) continue;
        const mAgg = ensureMetricAgg(targetAgg, atom.metricId);
        if (typeof atom.value === 'number' && Number.isFinite(atom.value)) {
          mAgg.observedSum += atom.value;
          mAgg.observedCount += 1;
        }
        if (typeof atom.delta === 'number' && Number.isFinite(atom.delta) && atom.delta > 0) {
          mAgg.violationSum += atom.delta;
          mAgg.violationCount += 1;
          mAgg.violationMax = Math.max(mAgg.violationMax, atom.delta);
        }
        mAgg.last = atom;
      }
    }
    return phaseId;
  };

  const buildPhaseScores = () => {
    return phases.map((phase) => {
      const phaseAgg = byPhaseId[phase.id] ?? makeEmptyPhaseAgg();
      const targets = Object.values(phaseAgg.targets);
      const targetScores = targets.map((t) => {
        const avgScore = t.count ? t.sumScore / t.count : null;
        const okRate = t.count ? t.okCount / t.count : null;
        return {
          id: t.targetId,
          label: t.label,
          severity: t.severity,
          weight: t.weight,
          message: t.message,
          metricIds: t.metricIds,
          score: avgScore == null ? null : clamp01(avgScore),
          okRate,
        };
      });

      const weighted = targetScores
        .filter((t) => typeof t.score === 'number' && typeof t.weight === 'number' && Number.isFinite(t.weight) && t.weight > 0)
        .map((t) => ({ w: t.weight, s: t.score }));
      const denom = weighted.reduce((sum, x) => sum + x.w, 0);
      const score = denom ? weighted.reduce((sum, x) => sum + x.w * x.s, 0) / denom : null;

      return {
        phaseId: phase.id,
        phaseName: phase.name,
        order: phase.order,
        frameCount: phaseAgg.frameCount,
        score: score == null ? null : clamp01(score),
        targets: targetScores,
      };
    });
  };

  const buildJointDeltas = (phaseScores) => {
    const metricAgg = {};
    for (const ps of phaseScores) {
      const phaseAgg = byPhaseId[ps.phaseId];
      if (!phaseAgg) continue;
      for (const target of Object.values(phaseAgg.targets)) {
        for (const [metricId, m] of Object.entries(target.atomsByMetricId)) {
          if (!metricAgg[metricId]) {
            const def = standard?.metrics?.[metricId];
            metricAgg[metricId] = {
              metricId,
              label: def?.label ?? metricId,
              unit: def?.unit ?? null,
              observedSum: 0,
              observedCount: 0,
              violationSum: 0,
              violationCount: 0,
              violationMax: 0,
            };
          }
          const g = metricAgg[metricId];
          g.observedSum += m.observedSum;
          g.observedCount += m.observedCount;
          g.violationSum += m.violationSum;
          g.violationCount += m.violationCount;
          g.violationMax = Math.max(g.violationMax, m.violationMax);
        }
      }
    }
    return Object.values(metricAgg).map((m) => ({
      metricId: m.metricId,
      label: m.label,
      unit: m.unit,
      observedAvg: m.observedCount ? m.observedSum / m.observedCount : null,
      avgDelta: m.violationCount ? m.violationSum / m.violationCount : 0,
      maxDelta: m.violationMax,
    }));
  };

  const buildTargetDetails = () => {
    return phases.map((phase) => {
      const phaseAgg = byPhaseId[phase.id] ?? makeEmptyPhaseAgg();
      const targets = Object.values(phaseAgg.targets).map((t) => {
        const metrics = Object.values(t.atomsByMetricId).map((m) => {
          const def = standard?.metrics?.[m.metricId];
          const last = m.last || null;
          return {
            metricId: m.metricId,
            label: def?.label ?? m.metricId,
            unit: def?.unit ?? null,
            observedAvg: m.observedCount ? m.observedSum / m.observedCount : null,
            lastValue: typeof last?.value === 'number' ? last.value : null,
            expected: last?.expected ?? null,
            op: last?.op ?? null,
            delta: typeof last?.delta === 'number' ? last.delta : null,
            reason: last?.reason ?? null,
            ok: typeof last?.ok === 'boolean' ? last.ok : null,
            direction: getDirectionHint(last),
          };
        });
        return {
          targetId: t.targetId,
          label: t.label,
          severity: t.severity,
          weight: t.weight,
          message: t.message,
          metricIds: t.metricIds,
          metrics,
        };
      });
      return {
        phaseId: phase.id,
        phaseName: phase.name,
        targets,
      };
    });
  };

  const buildHighlights = (phaseScores, options2 = {}) => {
    const limit = typeof options2.limit === 'number' && options2.limit > 0 ? Math.floor(options2.limit) : 5;
    const items = [];
    for (const ps of phaseScores) {
      for (const t of ps.targets || []) {
        if (typeof t.score !== 'number') continue;
        const rank = severityRank(t.severity);
        const importance = (1 - t.score) * (typeof t.weight === 'number' ? t.weight : 1) * (rank || 1);
        if (importance <= 0) continue;
        items.push({
          phaseId: ps.phaseId,
          phaseName: ps.phaseName,
          targetId: t.id,
          label: t.label,
          severity: t.severity,
          message: t.message,
          score: t.score,
          metricIds: t.metricIds,
          importance,
        });
      }
    }
    items.sort((a, b) => b.importance - a.importance);
    return items.slice(0, limit).map((x) => {
      const rest = { ...x };
      delete rest.importance;
      return rest;
    });
  };

  const finalize = (options2 = {}) => {
    const phaseScores = buildPhaseScores();
    const weighted = phaseScores
      .filter((p) => typeof p.score === 'number')
      .map((p) => {
        const phase = phases.find((x) => x.id === p.phaseId);
        const targets = Array.isArray(phase?.targets) ? phase.targets : [];
        const weight = targets.reduce((sum, t) => sum + (typeof t?.weight === 'number' && t.weight > 0 ? t.weight : 1), 0);
        return { w: weight || 1, s: p.score };
      });
    const denom = weighted.reduce((sum, x) => sum + x.w, 0);
    const overallScore = denom ? weighted.reduce((sum, x) => sum + x.w * x.s, 0) / denom : null;

    const jointDeltas = buildJointDeltas(phaseScores);
    const highlights = buildHighlights(phaseScores, options2.highlights);
    const targetDetails = buildTargetDetails();

    return {
      overallScore: overallScore == null ? null : toScore100(clamp01(overallScore)),
      phaseScores: phaseScores.map((p) => ({
        ...p,
        score: p.score == null ? null : toScore100(p.score),
        targets: (p.targets || []).map((t) => ({
          ...t,
          score: t.score == null ? null : toScore100(t.score),
        })),
      })),
      jointDeltas,
      highlights: (highlights || []).map((h) => ({
        ...h,
        score: h.score == null ? null : toScore100(h.score),
      })),
      targetDetails,
    };
  };

  const reset = () => {
    phaseTracker.reset();
    for (const p of phases) byPhaseId[p.id] = makeEmptyPhaseAgg();
  };

  return {
    pushFrame,
    finalize,
    reset,
    getCurrentPhaseId: () => phaseTracker.getCurrentPhaseId(),
    getPhases: () => phases.slice(),
  };
};

export const compareMotion = (frames, standard, options = {}) => {
  const comparator = createMotionComparator(standard, options);
  if (Array.isArray(frames)) {
    for (const f of frames) comparator.pushFrame(f);
  }
  return comparator.finalize(options);
};
