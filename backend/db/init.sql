CREATE EXTENSION IF NOT EXISTS pgcrypto;

CREATE TABLE IF NOT EXISTS workout_groups (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  description TEXT,
  sort_order INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS workout_exercises (
  id TEXT PRIMARY KEY,
  group_id TEXT NOT NULL REFERENCES workout_groups(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  difficulty TEXT,
  summary TEXT,
  equipment TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  target_muscles TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  tutorial_steps TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  key_cues TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  common_mistakes TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  demo_video JSONB,
  standard_id TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS motion_standards (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  version INTEGER NOT NULL DEFAULT 1,
  data JSONB NOT NULL
);

CREATE TABLE IF NOT EXISTS users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  is_admin BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS training_sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  exercise_id TEXT NOT NULL,
  standard_id TEXT,
  started_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  ended_at TIMESTAMPTZ,
  overall_score NUMERIC,
  highlights JSONB,
  joint_deltas JSONB,
  frames_count INTEGER,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

INSERT INTO workout_groups (id, name, description, sort_order) VALUES
  ('chest', 'Chest', 'Pectorals and pressing strength', 10),
  ('back', 'Back', 'Pulling strength and posture', 20),
  ('shoulders', 'Shoulders', 'Deltoids and stability', 30),
  ('legs', 'Legs', 'Lower body strength and balance', 40),
  ('arms', 'Arms', 'Biceps and triceps', 50),
  ('core', 'Core', 'Trunk stability and control', 60)
ON CONFLICT (id) DO UPDATE SET
  name = EXCLUDED.name,
  description = EXCLUDED.description,
  sort_order = EXCLUDED.sort_order;

INSERT INTO workout_exercises (
  id, group_id, name, difficulty, summary, equipment,
  target_muscles, tutorial_steps, key_cues, common_mistakes,
  demo_video, standard_id
) VALUES
  (
    'smith-machine-bench-press', 'chest', 'Smith Machine Bench Press', 'beginner',
    'A guided bar path chest press using a Smith machine.',
    ARRAY['smith machine','bench'],
    ARRAY['chest','triceps','front delts'],
    ARRAY[
      'Set the bench so the bar starts above mid-chest when your arms are extended.',
      'Retract and depress your shoulder blades; keep your chest up.',
      'Unrack the bar and lower it under control to the mid-chest line.',
      'Pause briefly, then press up while keeping wrists stacked and elbows controlled.',
      'Re-rack safely after the set.'
    ],
    ARRAY[
      'Keep your shoulder blades pinned and ribs down.',
      'Touch the same point on your chest each rep.',
      'Keep wrists neutral and forearms vertical near the bottom.',
      'Press “up and slightly back” to stay under the bar path.'
    ],
    ARRAY[
      'Flaring elbows excessively (shoulder stress).',
      'Bouncing the bar off the chest.',
      'Losing upper-back tightness and shoulders rolling forward.',
      'Wrists bending back under load.'
    ],
    '{"type":"placeholder","title":"Smith Machine Bench Press (Standard Demo)","credit":"Add a local mp4 in public/ or a YouTube embed URL"}'::jsonb,
    'pushup'
  ),
  (
    'push-up', 'chest', 'Push-up', 'beginner',
    'A classic bodyweight chest press.',
    ARRAY['bodyweight'],
    ARRAY['chest','triceps','front delts','core'],
    ARRAY[
      'Place hands under shoulders; keep body in a straight line from head to heels.',
      'Lower your chest toward the floor while keeping elbows at a comfortable angle.',
      'Press the floor away to return to the top position.'
    ],
    ARRAY[
      'Keep your core tight and avoid hip sag.',
      'Maintain a neutral neck and look slightly ahead.',
      'Control the descent and keep a consistent depth.'
    ],
    ARRAY[
      'Hips sagging or piking up.',
      'Shrugging shoulders toward ears.',
      'Partial reps without consistent depth.'
    ],
    '{"type":"placeholder","title":"Push-up (Standard Demo)","credit":"Add a local mp4 in public/ or a YouTube embed URL"}'::jsonb,
    'pushup'
  ),
  (
    'barbell-back-squat', 'legs', 'Back Squat', 'intermediate',
    'A full-body lower-body strength movement.',
    ARRAY['barbell','rack'],
    ARRAY['quads','glutes','hamstrings','core'],
    ARRAY[
      'Set the bar on your upper back and brace your core.',
      'Sit down and back while keeping your feet flat and knees tracking over toes.',
      'Reach a consistent depth, then drive up to standing.'
    ],
    ARRAY[
      'Brace before you descend.',
      'Keep your torso controlled and chest up.',
      'Push the floor away and stand tall at the top.'
    ],
    ARRAY[
      'Knees collapsing inward.',
      'Heels lifting off the floor.',
      'Rounding the lower back at the bottom.'
    ],
    '{"type":"placeholder","title":"Back Squat (Standard Demo)","credit":"Add a local mp4 in public/ or a YouTube embed URL"}'::jsonb,
    'squat'
  ),
  (
    'lunge', 'legs', 'Lunge', 'beginner',
    'A unilateral lower-body pattern for balance.',
    ARRAY['bodyweight'],
    ARRAY['quads','glutes','hamstrings','balance'],
    ARRAY[
      'Step forward and lower until the front knee is near 90°.',
      'Keep torso tall and weight balanced.',
      'Push through the front foot to return to standing.'
    ],
    ARRAY[
      'Keep the front knee tracking over toes.',
      'Stay tall and avoid tipping forward.',
      'Control the bottom position before pushing up.'
    ],
    ARRAY[
      'Front knee collapsing inward.',
      'Too short or too long a step causing unstable balance.',
      'Leaning forward excessively.'
    ],
    '{"type":"placeholder","title":"Lunge (Standard Demo)","credit":"Add a local mp4 in public/ or a YouTube embed URL"}'::jsonb,
    'lunge'
  )
ON CONFLICT (id) DO UPDATE SET
  group_id = EXCLUDED.group_id,
  name = EXCLUDED.name,
  difficulty = EXCLUDED.difficulty,
  summary = EXCLUDED.summary,
  equipment = EXCLUDED.equipment,
  target_muscles = EXCLUDED.target_muscles,
  tutorial_steps = EXCLUDED.tutorial_steps,
  key_cues = EXCLUDED.key_cues,
  common_mistakes = EXCLUDED.common_mistakes,
  demo_video = EXCLUDED.demo_video,
  standard_id = EXCLUDED.standard_id,
  updated_at = NOW();

INSERT INTO motion_standards (id, name, version, data) VALUES
  (
    'squat', 'Squat', 1,
    '{
      "id": "squat",
      "name": "Squat",
      "version": 1,
      "model": { "poseModel": "movenet", "angleProvider": "poseFrame.v1" },
      "metrics": {
        "kneeAvgDeg": { "path": "angles.kneeAvgDeg", "unit": "deg", "label": "Knee (avg)" },
        "hipAvgDeg": { "path": "angles.hipAvgDeg", "unit": "deg", "label": "Hip (avg)" },
        "torsoInclineAbsDeg": { "path": "torso.inclineAbsDeg", "unit": "deg", "label": "Torso incline (abs)" },
        "symmetryScore": { "path": "symmetry.score", "unit": "score", "label": "Symmetry" }
      },
      "phases": [
        { "id": "start", "name": "Start", "order": 0, "exit": { "allOf": [{ "metricId": "kneeAvgDeg", "op": "lt", "value": 150 }] }, "targets": [] },
        { "id": "descent", "name": "Descent", "order": 1, "entry": { "allOf": [{ "metricId": "kneeAvgDeg", "op": "lt", "value": 150 }] }, "exit": { "allOf": [{ "metricId": "kneeAvgDeg", "op": "lt", "value": 105 }] }, "targets": [] },
        { "id": "bottom", "name": "Bottom", "order": 2, "entry": { "allOf": [{ "metricId": "kneeAvgDeg", "op": "lt", "value": 105 }] }, "exit": { "allOf": [{ "metricId": "kneeAvgDeg", "op": "gt", "value": 115 }] }, "targets": [] },
        { "id": "ascent", "name": "Ascent", "order": 3, "entry": { "allOf": [{ "metricId": "kneeAvgDeg", "op": "gt", "value": 115 }] }, "exit": { "allOf": [{ "metricId": "kneeAvgDeg", "op": "gt", "value": 160 }] }, "targets": [] }
      ]
    }'::jsonb
  ),
  (
    'pushup', 'Push-up', 1,
    '{
      "id": "pushup",
      "name": "Push-up",
      "version": 1,
      "model": { "poseModel": "movenet", "angleProvider": "poseFrame.v1" },
      "metrics": {
        "elbowAvgDeg": { "path": "angles.elbowAvgDeg", "unit": "deg", "label": "Elbow (avg)" },
        "hipAvgDeg": { "path": "angles.hipAvgDeg", "unit": "deg", "label": "Hip (avg)" },
        "symmetryScore": { "path": "symmetry.score", "unit": "score", "label": "Symmetry" }
      },
      "phases": [
        { "id": "plank", "name": "Plank", "order": 0, "exit": { "allOf": [{ "metricId": "elbowAvgDeg", "op": "lt", "value": 150 }] }, "targets": [] },
        { "id": "down", "name": "Down", "order": 1, "exit": { "allOf": [{ "metricId": "elbowAvgDeg", "op": "lt", "value": 95 }] }, "targets": [] },
        { "id": "bottom", "name": "Bottom", "order": 2, "exit": { "allOf": [{ "metricId": "elbowAvgDeg", "op": "gt", "value": 105 }] }, "targets": [] },
        { "id": "up", "name": "Up", "order": 3, "exit": { "allOf": [{ "metricId": "elbowAvgDeg", "op": "gt", "value": 160 }] }, "targets": [] }
      ]
    }'::jsonb
  ),
  (
    'lunge', 'Lunge', 1,
    '{
      "id": "lunge",
      "name": "Lunge",
      "version": 1,
      "model": { "poseModel": "movenet", "angleProvider": "poseFrame.v1" },
      "metrics": {
        "leftKneeDeg": { "path": "angles.leftKneeDeg", "unit": "deg", "label": "Left knee" },
        "rightKneeDeg": { "path": "angles.rightKneeDeg", "unit": "deg", "label": "Right knee" }
      },
      "phases": [
        { "id": "start", "name": "Start", "order": 0, "targets": [] },
        { "id": "down", "name": "Down", "order": 1, "targets": [] },
        { "id": "bottom", "name": "Bottom", "order": 2, "targets": [] },
        { "id": "up", "name": "Up", "order": 3, "targets": [] }
      ]
    }'::jsonb
  )
ON CONFLICT (id) DO UPDATE SET
  name = EXCLUDED.name,
  version = EXCLUDED.version,
  data = EXCLUDED.data;
