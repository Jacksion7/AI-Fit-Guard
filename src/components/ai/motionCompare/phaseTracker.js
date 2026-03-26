import { evaluateRule } from './rules.js';

const byOrderAsc = (a, b) => (a?.order ?? 0) - (b?.order ?? 0);

export const getOrderedPhases = (standard) => {
  const phases = Array.isArray(standard?.phases) ? standard.phases.slice() : [];
  phases.sort(byOrderAsc);
  return phases;
};

export const createPhaseTracker = (standard, options = {}) => {
  const phases = getOrderedPhases(standard);
  const allowSkip = !!options.allowSkipPhases;
  const state = {
    index: phases.length ? 0 : -1,
    currentPhaseId: phases.length ? phases[0].id : null,
  };

  const canEnter = (phase, frame) => {
    if (!phase) return false;
    const entry = phase.entry;
    if (entry == null) return true;
    return !!evaluateRule(entry, frame, standard, options).ok;
  };

  const shouldExit = (phase, frame) => {
    if (!phase) return false;
    const exit = phase.exit;
    if (exit == null) return false;
    return !!evaluateRule(exit, frame, standard, options).ok;
  };

  const advance = (frame) => {
    if (state.index < 0) return null;
    let i = state.index;
    let cur = phases[i];
    if (!cur) return null;

    if (!shouldExit(cur, frame)) return cur.id;

    let nextIndex = i + 1;
    while (nextIndex < phases.length) {
      const next = phases[nextIndex];
      if (canEnter(next, frame)) {
        state.index = nextIndex;
        state.currentPhaseId = next.id;
        return next.id;
      }
      if (!allowSkip) return cur.id;
      nextIndex += 1;
    }
    return cur.id;
  };

  const update = (frame) => advance(frame);
  const reset = () => {
    state.index = phases.length ? 0 : -1;
    state.currentPhaseId = phases.length ? phases[0].id : null;
  };

  return {
    update,
    reset,
    getCurrentPhaseId: () => state.currentPhaseId,
    getCurrentPhase: () => (state.index >= 0 ? phases[state.index] : null),
    getPhases: () => phases.slice(),
  };
};
