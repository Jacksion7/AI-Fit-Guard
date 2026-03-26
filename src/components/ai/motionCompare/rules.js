import { getByPath } from './path.js';

const clamp01 = (v) => Math.max(0, Math.min(1, v));

const isNumber = (v) => typeof v === 'number' && Number.isFinite(v);

const asMetricValue = (frame, metricDef) => {
  if (!frame || !metricDef?.path) return null;
  const v = getByPath(frame, metricDef.path, null);
  return isNumber(v) ? v : null;
};

const scoreFromViolation = (delta, denom) => {
  if (!isNumber(delta) || delta <= 0) return 1;
  const d = isNumber(denom) && denom > 0 ? denom : 1;
  return clamp01(1 - delta / d);
};

const evalAtomic = (rule, frame, metricDef, options) => {
  const value = asMetricValue(frame, metricDef);
  const op = rule?.op;
  if (!op || !metricDef?.path) {
    return {
      type: 'atomic',
      ok: false,
      score: 0,
      metricId: rule?.metricId ?? null,
      value,
      delta: null,
      expected: null,
      op: op ?? null,
      reason: 'invalid_rule',
    };
  }

  if (!isNumber(value)) {
    return {
      type: 'atomic',
      ok: false,
      score: 0,
      metricId: rule.metricId,
      value,
      delta: null,
      expected: null,
      op,
      reason: 'missing_value',
    };
  }

  const approxTolDefault = isNumber(options?.defaultApproxTolerance) ? options.defaultApproxTolerance : 5;

  if (op === 'between') {
    const min = rule?.min;
    const max = rule?.max;
    if (!isNumber(min) || !isNumber(max)) {
      return {
        type: 'atomic',
        ok: false,
        score: 0,
        metricId: rule.metricId,
        value,
        delta: null,
        expected: null,
        op,
        reason: 'missing_bounds',
      };
    }
    const lo = Math.min(min, max);
    const hi = Math.max(min, max);
    const violation = value < lo ? lo - value : value > hi ? value - hi : 0;
    const denom = Math.max(1, hi - lo);
    const ok = violation === 0;
    return {
      type: 'atomic',
      ok,
      score: scoreFromViolation(violation, denom),
      metricId: rule.metricId,
      value,
      delta: violation,
      expected: { min: lo, max: hi },
      op,
      reason: ok ? null : 'out_of_range',
    };
  }

  if (op === 'approx') {
    const target = rule?.value;
    const tol = rule?.tolerance ?? approxTolDefault;
    if (!isNumber(target) || !isNumber(tol) || tol < 0) {
      return {
        type: 'atomic',
        ok: false,
        score: 0,
        metricId: rule.metricId,
        value,
        delta: null,
        expected: null,
        op,
        reason: 'missing_target',
      };
    }
    const err = Math.abs(value - target);
    const violation = Math.max(0, err - tol);
    const denom = Math.max(1, tol);
    const ok = violation === 0;
    return {
      type: 'atomic',
      ok,
      score: ok ? 1 : scoreFromViolation(violation, denom),
      metricId: rule.metricId,
      value,
      delta: violation,
      expected: { value: target, tolerance: tol },
      op,
      reason: ok ? null : 'not_approx',
    };
  }

  if (op === 'lt' || op === 'lte') {
    const bound = rule?.value;
    if (!isNumber(bound)) {
      return {
        type: 'atomic',
        ok: false,
        score: 0,
        metricId: rule.metricId,
        value,
        delta: null,
        expected: null,
        op,
        reason: 'missing_bound',
      };
    }
    const ok = op === 'lt' ? value < bound : value <= bound;
    const violation = ok ? 0 : value - bound;
    const denom = Math.max(1, Math.abs(bound));
    return {
      type: 'atomic',
      ok,
      score: scoreFromViolation(violation, denom),
      metricId: rule.metricId,
      value,
      delta: violation,
      expected: { value: bound },
      op,
      reason: ok ? null : 'too_high',
    };
  }

  if (op === 'gt' || op === 'gte') {
    const bound = rule?.value;
    if (!isNumber(bound)) {
      return {
        type: 'atomic',
        ok: false,
        score: 0,
        metricId: rule.metricId,
        value,
        delta: null,
        expected: null,
        op,
        reason: 'missing_bound',
      };
    }
    const ok = op === 'gt' ? value > bound : value >= bound;
    const violation = ok ? 0 : bound - value;
    const denom = Math.max(1, Math.abs(bound));
    return {
      type: 'atomic',
      ok,
      score: scoreFromViolation(violation, denom),
      metricId: rule.metricId,
      value,
      delta: violation,
      expected: { value: bound },
      op,
      reason: ok ? null : 'too_low',
    };
  }

  return {
    type: 'atomic',
    ok: false,
    score: 0,
    metricId: rule.metricId,
    value,
    delta: null,
    expected: null,
    op,
    reason: 'unknown_op',
  };
};

const isComposite = (node) =>
  !!node && typeof node === 'object' && (Array.isArray(node.anyOf) || Array.isArray(node.allOf) || node.not);

const normalizeChildren = (arr) => (Array.isArray(arr) ? arr.filter((x) => x && typeof x === 'object') : []);

export const extractMetricIds = (node) => {
  const out = new Set();
  const walk = (n) => {
    if (!n || typeof n !== 'object') return;
    if (isComposite(n)) {
      for (const c of normalizeChildren(n.anyOf)) walk(c);
      for (const c of normalizeChildren(n.allOf)) walk(c);
      if (n.not) walk(n.not);
      return;
    }
    if (typeof n.metricId === 'string' && n.metricId) out.add(n.metricId);
  };
  walk(node);
  return Array.from(out);
};

export const evaluateRule = (node, frame, standard, options = {}) => {
  if (node == null) return { type: 'empty', ok: true, score: 1, atoms: [] };

  if (isComposite(node)) {
    const anyOf = normalizeChildren(node.anyOf);
    const allOf = normalizeChildren(node.allOf);
    const hasAny = anyOf.length > 0;
    const hasAll = allOf.length > 0;

    if (hasAny) {
      const evaluated = anyOf.map((c) => evaluateRule(c, frame, standard, options));
      const best = evaluated.reduce(
        (acc, cur) => (cur.score > acc.score ? cur : acc),
        { score: -Infinity, ok: false, atoms: [] },
      );
      const ok = evaluated.some((r) => r.ok);
      return {
        type: 'anyOf',
        ok,
        score: clamp01(best.score),
        atoms: evaluated.flatMap((r) => r.atoms || []),
      };
    }

    if (hasAll) {
      const evaluated = allOf.map((c) => evaluateRule(c, frame, standard, options));
      const scores = evaluated.map((r) => (isNumber(r.score) ? r.score : 0));
      const avg = scores.length ? scores.reduce((s, v) => s + v, 0) / scores.length : 1;
      const ok = evaluated.every((r) => r.ok);
      return {
        type: 'allOf',
        ok,
        score: clamp01(avg),
        atoms: evaluated.flatMap((r) => r.atoms || []),
      };
    }

    if (node.not) {
      const inner = evaluateRule(node.not, frame, standard, options);
      const ok = !inner.ok;
      const score = clamp01(1 - (isNumber(inner.score) ? inner.score : 0));
      return { type: 'not', ok, score, atoms: inner.atoms || [] };
    }

    return { type: 'composite', ok: true, score: 1, atoms: [] };
  }

  const metricId = node?.metricId;
  const metricDef = standard?.metrics?.[metricId];
  const atom = evalAtomic(node, frame, metricDef, options);
  return {
    type: 'rule',
    ok: !!atom.ok,
    score: clamp01(isNumber(atom.score) ? atom.score : 0),
    atoms: [atom],
  };
};
