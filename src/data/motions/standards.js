export const MotionStandardSchema = {
  $id: 'ai-fitguard.motion-standard.v1',
  type: 'object',
  additionalProperties: true,
  required: ['id', 'name', 'version', 'phases'],
  properties: {
    id: { type: 'string', minLength: 1 },
    name: { type: 'string', minLength: 1 },
    version: { type: 'number' },
    aliases: { type: 'array', items: { type: 'string' } },
    tags: { type: 'array', items: { type: 'string' } },
    source: { type: 'string' },
    model: {
      type: 'object',
      additionalProperties: true,
      properties: {
        poseModel: { type: 'string' },
        angleProvider: { type: 'string' },
      },
    },
    metrics: {
      type: 'object',
      additionalProperties: {
        type: 'object',
        additionalProperties: true,
        required: ['path', 'unit'],
        properties: {
          path: { type: 'string', minLength: 1 },
          unit: { type: 'string' },
          label: { type: 'string' },
        },
      },
    },
    phases: {
      type: 'array',
      items: {
        type: 'object',
        additionalProperties: true,
        required: ['id', 'name', 'order', 'targets'],
        properties: {
          id: { type: 'string', minLength: 1 },
          name: { type: 'string', minLength: 1 },
          order: { type: 'number' },
          entry: { $ref: '#/$defs/CompositeRule' },
          exit: { $ref: '#/$defs/CompositeRule' },
          targets: {
            type: 'array',
            items: {
              type: 'object',
              additionalProperties: true,
              required: ['id', 'rule'],
              properties: {
                id: { type: 'string', minLength: 1 },
                label: { type: 'string' },
                severity: { type: 'string' },
                weight: { type: 'number' },
                message: { type: 'string' },
                rule: {
                  oneOf: [{ $ref: '#/$defs/Rule' }, { $ref: '#/$defs/CompositeRule' }],
                },
              },
            },
          },
        },
      },
    },
    extensions: { type: 'object' },
  },
  $defs: {
    Rule: {
      type: 'object',
      additionalProperties: true,
      required: ['metricId', 'op'],
      properties: {
        metricId: { type: 'string', minLength: 1 },
        op: { type: 'string', minLength: 1 },
        value: { type: 'number' },
        min: { type: 'number' },
        max: { type: 'number' },
        tolerance: { type: 'number' },
      },
    },
    CompositeRule: {
      type: 'object',
      additionalProperties: true,
      properties: {
        anyOf: { type: 'array', items: { $ref: '#/$defs/Rule' } },
        allOf: { type: 'array', items: { $ref: '#/$defs/Rule' } },
        not: { $ref: '#/$defs/Rule' },
      },
    },
  },
};

export const createEmptyMotionStandard = (partial = {}) => ({
  id: '',
  name: '',
  version: 1,
  aliases: [],
  tags: [],
  source: '',
  model: { poseModel: 'movenet', angleProvider: 'poseFrame.v1' },
  metrics: {},
  phases: [],
  extensions: {},
  ...partial,
});

export const createEmptyPhase = (partial = {}) => ({
  id: '',
  name: '',
  order: 0,
  entry: null,
  exit: null,
  targets: [],
  ...partial,
});

export const validateMotionStandard = (standard) => {
  const errors = [];
  if (!standard || typeof standard !== 'object') errors.push('standard must be an object');
  if (!standard?.id || typeof standard.id !== 'string') errors.push('id must be a non-empty string');
  if (!standard?.name || typeof standard.name !== 'string') errors.push('name must be a non-empty string');
  if (typeof standard?.version !== 'number') errors.push('version must be a number');
  if (!Array.isArray(standard?.phases)) errors.push('phases must be an array');

  const metrics = standard?.metrics && typeof standard.metrics === 'object' ? standard.metrics : {};
  const metricIds = new Set(Object.keys(metrics));

  const checkRule = (rule, path) => {
    if (!rule || typeof rule !== 'object') {
      errors.push(`${path} must be an object`);
      return;
    }
    if (!rule.metricId || typeof rule.metricId !== 'string') errors.push(`${path}.metricId must be a string`);
    if (!rule.op || typeof rule.op !== 'string') errors.push(`${path}.op must be a string`);
    if (rule.metricId && !metricIds.has(rule.metricId)) errors.push(`${path}.metricId not found: ${rule.metricId}`);
  };

  const checkComposite = (node, path) => {
    if (node == null) return;
    if (Array.isArray(node.anyOf)) node.anyOf.forEach((r, i) => checkRule(r, `${path}.anyOf[${i}]`));
    if (Array.isArray(node.allOf)) node.allOf.forEach((r, i) => checkRule(r, `${path}.allOf[${i}]`));
    if (node.not) checkRule(node.not, `${path}.not`);
  };

  if (Array.isArray(standard?.phases)) {
    standard.phases.forEach((phase, phaseIndex) => {
      const p = `phases[${phaseIndex}]`;
      if (!phase || typeof phase !== 'object') {
        errors.push(`${p} must be an object`);
        return;
      }
      if (!phase.id || typeof phase.id !== 'string') errors.push(`${p}.id must be a non-empty string`);
      if (!phase.name || typeof phase.name !== 'string') errors.push(`${p}.name must be a non-empty string`);
      if (typeof phase.order !== 'number') errors.push(`${p}.order must be a number`);
      checkComposite(phase.entry, `${p}.entry`);
      checkComposite(phase.exit, `${p}.exit`);
      if (!Array.isArray(phase.targets)) errors.push(`${p}.targets must be an array`);
      if (Array.isArray(phase.targets)) {
        phase.targets.forEach((target, targetIndex) => {
          const t = `${p}.targets[${targetIndex}]`;
          if (!target || typeof target !== 'object') {
            errors.push(`${t} must be an object`);
            return;
          }
          if (!target.id || typeof target.id !== 'string') errors.push(`${t}.id must be a non-empty string`);
          if (!target.rule || typeof target.rule !== 'object') errors.push(`${t}.rule must be an object`);
          if (target.rule) {
            if (Array.isArray(target.rule.anyOf) || Array.isArray(target.rule.allOf) || target.rule.not) {
              checkComposite(target.rule, `${t}.rule`);
            } else {
              checkRule(target.rule, `${t}.rule`);
            }
          }
        });
      }
    });
  }

  return { ok: errors.length === 0, errors };
};

const baseMetrics = {
  kneeAvgDeg: { path: 'angles.kneeAvgDeg', unit: 'deg', label: 'Knee (avg)' },
  leftKneeDeg: { path: 'angles.leftKneeDeg', unit: 'deg', label: 'Left knee' },
  rightKneeDeg: { path: 'angles.rightKneeDeg', unit: 'deg', label: 'Right knee' },
  hipAvgDeg: { path: 'angles.hipAvgDeg', unit: 'deg', label: 'Hip (avg)' },
  elbowAvgDeg: { path: 'angles.elbowAvgDeg', unit: 'deg', label: 'Elbow (avg)' },
  shoulderAvgDeg: { path: 'angles.shoulderAvgDeg', unit: 'deg', label: 'Shoulder (avg)' },
  torsoInclineAbsDeg: { path: 'torso.inclineAbsDeg', unit: 'deg', label: 'Torso incline (abs)' },
  symmetryScore: { path: 'symmetry.score', unit: 'score', label: 'Symmetry' },
};

const standardSquat = createEmptyMotionStandard({
  id: 'squat',
  name: 'Squat',
  version: 1,
  tags: ['lower-body', 'strength', 'basic'],
  metrics: {
    kneeAvgDeg: baseMetrics.kneeAvgDeg,
    hipAvgDeg: baseMetrics.hipAvgDeg,
    torsoInclineAbsDeg: baseMetrics.torsoInclineAbsDeg,
    symmetryScore: baseMetrics.symmetryScore,
  },
  phases: [
    createEmptyPhase({
      id: 'start',
      name: 'Start',
      order: 0,
      exit: { allOf: [{ metricId: 'kneeAvgDeg', op: 'lt', value: 150 }] },
      targets: [
        {
          id: 'knee-extended',
          label: 'Knees extended',
          severity: 'warn',
          weight: 1,
          rule: { metricId: 'kneeAvgDeg', op: 'between', min: 160, max: 180 },
          message: 'Stand tall before starting',
        },
        {
          id: 'hip-open',
          label: 'Hips open',
          severity: 'info',
          weight: 0.7,
          rule: { metricId: 'hipAvgDeg', op: 'between', min: 150, max: 180 },
          message: 'Keep hips neutral',
        },
        {
          id: 'torso-upright',
          label: 'Torso upright',
          severity: 'info',
          weight: 0.6,
          rule: { metricId: 'torsoInclineAbsDeg', op: 'lte', value: 35 },
          message: 'Avoid excessive forward lean',
        },
      ],
    }),
    createEmptyPhase({
      id: 'descent',
      name: 'Descent',
      order: 1,
      entry: { allOf: [{ metricId: 'kneeAvgDeg', op: 'lt', value: 150 }] },
      exit: { allOf: [{ metricId: 'kneeAvgDeg', op: 'lt', value: 105 }] },
      targets: [
        {
          id: 'knee-range-descent',
          label: 'Knee range',
          severity: 'warn',
          weight: 1,
          rule: { metricId: 'kneeAvgDeg', op: 'between', min: 90, max: 150 },
          message: 'Control the descent',
        },
        {
          id: 'hip-range-descent',
          label: 'Hip range',
          severity: 'info',
          weight: 0.8,
          rule: { metricId: 'hipAvgDeg', op: 'between', min: 90, max: 160 },
          message: 'Sit back and keep balance',
        },
      ],
    }),
    createEmptyPhase({
      id: 'bottom',
      name: 'Bottom',
      order: 2,
      entry: { allOf: [{ metricId: 'kneeAvgDeg', op: 'lt', value: 105 }] },
      exit: { allOf: [{ metricId: 'kneeAvgDeg', op: 'gt', value: 115 }] },
      targets: [
        {
          id: 'depth-knee',
          label: 'Depth (knee)',
          severity: 'warn',
          weight: 1,
          rule: { metricId: 'kneeAvgDeg', op: 'between', min: 70, max: 105 },
          message: 'Reach a consistent depth',
        },
        {
          id: 'depth-hip',
          label: 'Depth (hip)',
          severity: 'info',
          weight: 0.8,
          rule: { metricId: 'hipAvgDeg', op: 'between', min: 70, max: 130 },
          message: 'Keep hips stable at the bottom',
        },
        {
          id: 'symmetry',
          label: 'Symmetry',
          severity: 'info',
          weight: 0.6,
          rule: { metricId: 'symmetryScore', op: 'gte', value: 0.4 },
          message: 'Keep left/right movement balanced',
        },
      ],
    }),
    createEmptyPhase({
      id: 'ascent',
      name: 'Ascent',
      order: 3,
      entry: { allOf: [{ metricId: 'kneeAvgDeg', op: 'gt', value: 115 }] },
      exit: { allOf: [{ metricId: 'kneeAvgDeg', op: 'gt', value: 160 }] },
      targets: [
        {
          id: 'knee-range-ascent',
          label: 'Knee range',
          severity: 'warn',
          weight: 1,
          rule: { metricId: 'kneeAvgDeg', op: 'between', min: 105, max: 175 },
          message: 'Drive up smoothly',
        },
        {
          id: 'torso-upright-ascent',
          label: 'Torso control',
          severity: 'info',
          weight: 0.6,
          rule: { metricId: 'torsoInclineAbsDeg', op: 'lte', value: 45 },
          message: 'Keep chest lifted',
        },
      ],
    }),
  ],
});

const standardLunge = createEmptyMotionStandard({
  id: 'lunge',
  name: 'Lunge',
  version: 1,
  tags: ['lower-body', 'strength'],
  metrics: {
    leftKneeDeg: baseMetrics.leftKneeDeg,
    rightKneeDeg: baseMetrics.rightKneeDeg,
    hipAvgDeg: baseMetrics.hipAvgDeg,
    torsoInclineAbsDeg: baseMetrics.torsoInclineAbsDeg,
    symmetryScore: baseMetrics.symmetryScore,
  },
  phases: [
    createEmptyPhase({
      id: 'start',
      name: 'Start',
      order: 0,
      exit: {
        allOf: [
          {
            metricId: 'hipAvgDeg',
            op: 'lt',
            value: 160,
          },
        ],
      },
      targets: [
        {
          id: 'upright',
          label: 'Upright torso',
          severity: 'info',
          weight: 0.7,
          rule: { metricId: 'torsoInclineAbsDeg', op: 'lte', value: 30 },
          message: 'Keep torso tall',
        },
      ],
    }),
    createEmptyPhase({
      id: 'down',
      name: 'Down',
      order: 1,
      exit: {
        allOf: [
          {
            metricId: 'hipAvgDeg',
            op: 'lt',
            value: 135,
          },
        ],
      },
      targets: [
        {
          id: 'front-knee-approx-90',
          label: 'Front knee around 90°',
          severity: 'warn',
          weight: 1,
          rule: {
            anyOf: [
              { metricId: 'leftKneeDeg', op: 'between', min: 75, max: 110 },
              { metricId: 'rightKneeDeg', op: 'between', min: 75, max: 110 },
            ],
          },
          message: 'Aim for ~90° at the leading knee',
        },
        {
          id: 'torso-control',
          label: 'Torso control',
          severity: 'info',
          weight: 0.6,
          rule: { metricId: 'torsoInclineAbsDeg', op: 'lte', value: 35 },
          message: 'Avoid collapsing forward',
        },
      ],
    }),
    createEmptyPhase({
      id: 'bottom',
      name: 'Bottom',
      order: 2,
      exit: {
        allOf: [
          {
            metricId: 'hipAvgDeg',
            op: 'gt',
            value: 145,
          },
        ],
      },
      targets: [
        {
          id: 'front-knee-stable',
          label: 'Front knee stable',
          severity: 'warn',
          weight: 1,
          rule: {
            anyOf: [
              { metricId: 'leftKneeDeg', op: 'between', min: 75, max: 115 },
              { metricId: 'rightKneeDeg', op: 'between', min: 75, max: 115 },
            ],
          },
          message: 'Hold stable depth briefly',
        },
        {
          id: 'symmetry',
          label: 'Symmetry',
          severity: 'info',
          weight: 0.5,
          rule: { metricId: 'symmetryScore', op: 'gte', value: 0.3 },
          message: 'Keep movement balanced',
        },
      ],
    }),
    createEmptyPhase({
      id: 'up',
      name: 'Up',
      order: 3,
      exit: {
        allOf: [
          {
            metricId: 'hipAvgDeg',
            op: 'gt',
            value: 165,
          },
        ],
      },
      targets: [
        {
          id: 'torso-tall',
          label: 'Torso tall',
          severity: 'info',
          weight: 0.6,
          rule: { metricId: 'torsoInclineAbsDeg', op: 'lte', value: 30 },
          message: 'Stand tall at the top',
        },
      ],
    }),
  ],
});

const standardPushup = createEmptyMotionStandard({
  id: 'pushup',
  name: 'Push-up',
  version: 1,
  tags: ['upper-body', 'strength'],
  metrics: {
    elbowAvgDeg: baseMetrics.elbowAvgDeg,
    hipAvgDeg: baseMetrics.hipAvgDeg,
    shoulderAvgDeg: baseMetrics.shoulderAvgDeg,
    symmetryScore: baseMetrics.symmetryScore,
  },
  phases: [
    createEmptyPhase({
      id: 'plank',
      name: 'Plank',
      order: 0,
      exit: { allOf: [{ metricId: 'elbowAvgDeg', op: 'lt', value: 150 }] },
      targets: [
        {
          id: 'elbow-extended',
          label: 'Elbows extended',
          severity: 'warn',
          weight: 1,
          rule: { metricId: 'elbowAvgDeg', op: 'between', min: 150, max: 180 },
          message: 'Lock out gently at the top',
        },
        {
          id: 'body-line',
          label: 'Body line',
          severity: 'info',
          weight: 0.8,
          rule: { metricId: 'hipAvgDeg', op: 'between', min: 150, max: 180 },
          message: 'Keep hips from sagging',
        },
      ],
    }),
    createEmptyPhase({
      id: 'down',
      name: 'Down',
      order: 1,
      exit: { allOf: [{ metricId: 'elbowAvgDeg', op: 'lt', value: 95 }] },
      targets: [
        {
          id: 'elbow-track',
          label: 'Elbow tracking',
          severity: 'info',
          weight: 0.6,
          rule: { metricId: 'shoulderAvgDeg', op: 'between', min: 20, max: 120 },
          message: 'Keep shoulders controlled',
        },
      ],
    }),
    createEmptyPhase({
      id: 'bottom',
      name: 'Bottom',
      order: 2,
      exit: { allOf: [{ metricId: 'elbowAvgDeg', op: 'gt', value: 105 }] },
      targets: [
        {
          id: 'elbow-depth',
          label: 'Depth (elbow)',
          severity: 'warn',
          weight: 1,
          rule: { metricId: 'elbowAvgDeg', op: 'between', min: 60, max: 95 },
          message: 'Lower with control',
        },
        {
          id: 'symmetry',
          label: 'Symmetry',
          severity: 'info',
          weight: 0.5,
          rule: { metricId: 'symmetryScore', op: 'gte', value: 0.3 },
          message: 'Keep left/right even',
        },
      ],
    }),
    createEmptyPhase({
      id: 'up',
      name: 'Up',
      order: 3,
      exit: { allOf: [{ metricId: 'elbowAvgDeg', op: 'gt', value: 160 }] },
      targets: [
        {
          id: 'lockout',
          label: 'Lockout',
          severity: 'warn',
          weight: 1,
          rule: { metricId: 'elbowAvgDeg', op: 'between', min: 150, max: 180 },
          message: 'Press to full extension',
        },
        {
          id: 'body-line-up',
          label: 'Body line',
          severity: 'info',
          weight: 0.8,
          rule: { metricId: 'hipAvgDeg', op: 'between', min: 150, max: 180 },
          message: 'Maintain a straight body line',
        },
      ],
    }),
  ],
});

export const motionStandards = [standardSquat, standardLunge, standardPushup];

export const motionStandardsById = motionStandards.reduce((acc, s) => {
  acc[s.id] = s;
  return acc;
}, {});

export const selfCheckMotionStandards = () => {
  const errorsById = {};
  for (const standard of motionStandards) {
    const result = validateMotionStandard(standard);
    if (!result.ok) errorsById[standard.id] = result.errors;
  }
  return { ok: Object.keys(errorsById).length === 0, errorsById };
};
