import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import process from 'node:process';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const inputPath = path.resolve(__dirname, '..', 'data', 'external', 'free-exercise-db', 'exercises.json');
const outputDir = path.resolve(__dirname, '..', 'src', 'data', 'workouts');
const outputPath = path.join(outputDir, 'freeExerciseCatalog.js');

const toSlug = (str) =>
  String(str || '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)+/g, '');

const mapGroupId = (exercise) => {
  const muscles = [
    ...(exercise.primaryMuscles || []),
    ...(exercise.secondaryMuscles || []),
  ].map((m) => String(m).toLowerCase());
  const has = (list) => list.some((m) => muscles.includes(m));
  if (has(['chest', 'pectorals', 'upper chest', 'lower chest'])) return 'chest';
  if (has(['lats', 'back', 'middle back', 'upper back', 'traps', 'trapezius', 'lower back', 'rear delts'])) return 'back';
  if (has(['shoulders', 'delts', 'deltoids', 'side delts', 'front delts', 'rear delts'])) return 'shoulders';
  if (has(['quadriceps', 'quads', 'glutes', 'gluteus', 'hamstrings', 'calves', 'adductors'])) return 'legs';
  if (has(['biceps', 'triceps', 'forearms', 'brachialis'])) return 'arms';
  if (has(['abdominals', 'abs', 'obliques', 'core', 'lower back'])) return 'core';
  return 'core';
};

const mapStandardId = (exercise) => {
  const name = String(exercise.name || '').toLowerCase();
  if (name.includes('lunge')) return 'lunge';
  if (name.includes('squat')) return 'squat';
  return 'pushup';
};

const mapMovementPattern = (exercise) => {
  const name = String(exercise.name || '').toLowerCase();
  if (name.includes('squat')) return 'squat';
  if (name.includes('lunge')) return 'lunge';
  if (name.includes('deadlift') || name.includes('hinge')) return 'hinge';
  if (name.includes('row')) return 'horizontal pull';
  if (name.includes('pulldown') || name.includes('pull-up') || name.includes('chin')) return 'vertical pull';
  if (name.includes('press') || name.includes('push-up')) return 'horizontal press';
  if (name.includes('shoulder press') || name.includes('overhead')) return 'vertical press';
  return exercise.category || 'strength';
};

const buildExercise = (raw) => {
  const id = toSlug(raw.id || raw.name);
  const name = raw.name || raw.id || 'Exercise';
  const groupId = mapGroupId(raw);
  const difficulty = raw.level || 'beginner';
  const movementPattern = mapMovementPattern(raw);
  const equipment = raw.equipment ? [String(raw.equipment)] : ['bodyweight'];
  const primaryMuscles = raw.primaryMuscles || [];
  const secondaryMuscles = raw.secondaryMuscles || [];
  const summary = `${movementPattern} · ${primaryMuscles.slice(0, 2).join(', ') || 'full body'}`;
  const tutorialSteps = Array.isArray(raw.instructions) ? raw.instructions : [];

  return {
    id,
    name,
    groupId,
    equipment,
    difficulty,
    standardId: mapStandardId(raw),
    summary,
    demoVideo: {
      type: 'placeholder',
      title: `${name} (Standard Demo)`,
      credit: 'Add a local mp4 in public/ or a YouTube embed URL',
    },
    targetMuscles: [...primaryMuscles, ...secondaryMuscles],
    primaryMuscles,
    secondaryMuscles,
    movementPattern,
    recommendedSets: '3–4',
    recommendedReps: '8–12',
    restSeconds: 60,
    tempo: '2-1-1',
    setup: [],
    variations: [],
    progressions: [],
    regressions: [],
    cautions: [],
    tutorialSteps,
    keyCues: [],
    commonMistakes: [],
  };
};

const run = async () => {
  const raw = await readFile(inputPath, 'utf8');
  const data = JSON.parse(raw);
  if (!Array.isArray(data)) throw new Error('Expected exercises.json array');
  const exercises = data.map(buildExercise);
  await mkdir(outputDir, { recursive: true });
  const out = [
    'export const freeExerciseExercises = [',
    ...exercises.map((e, idx) => `  ${JSON.stringify(e)}${idx < exercises.length - 1 ? ',' : ''}`),
    '];',
    '',
  ].join('\n');
  await writeFile(outputPath, out, 'utf8');
  console.log(`Wrote ${exercises.length} exercises to ${outputPath}`);
};

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
