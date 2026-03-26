import { mkdir, writeFile, stat } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import process from 'node:process';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const outputDir = path.resolve(__dirname, '..', 'public', 'videos', 'commons');

const videos = [
  {
    id: 'bench-press',
    filename: 'bench-press.webm',
    url: 'https://upload.wikimedia.org/wikipedia/commons/d/df/Bench_press_-_exercise_demonstration_video.webm',
    credit: 'Wikimedia Commons · CC BY 3.0 · FitnessScape',
    sourcePage: 'https://commons.wikimedia.org/wiki/File:Bench_press_-_exercise_demonstration_video.webm',
  },
  {
    id: 'incline-press',
    filename: 'incline-press.webm',
    url: 'https://upload.wikimedia.org/wikipedia/commons/8/80/Incline_press_-_exercise_demonstration_video.webm',
    credit: 'Wikimedia Commons · CC BY 3.0 · FitnessScape',
    sourcePage: 'https://commons.wikimedia.org/wiki/File:Incline_press_-_exercise_demonstration_video.webm',
  },
  {
    id: 'bent-over-row',
    filename: 'bent-over-row.webm',
    url: 'https://upload.wikimedia.org/wikipedia/commons/b/b2/Bent-over_row_-_exercise_demonstration_video.webm',
    credit: 'Wikimedia Commons · CC BY 3.0 · FitnessScape',
    sourcePage: 'https://commons.wikimedia.org/wiki/File:Bent-over_row_-_exercise_demonstration_video.webm',
  },
  {
    id: 'shoulder-press',
    filename: 'shoulder-press.webm',
    url: 'https://upload.wikimedia.org/wikipedia/commons/6/69/Shoulder_press_-_exercise_demonstration_video.webm',
    credit: 'Wikimedia Commons · CC BY 3.0 · FitnessScape',
    sourcePage: 'https://commons.wikimedia.org/wiki/File:Shoulder_press_-_exercise_demonstration_video.webm',
  },
  {
    id: 'squat',
    filename: 'squat.webm',
    url: 'https://upload.wikimedia.org/wikipedia/commons/5/5c/Squat_-_exercise_demonstration_video.webm',
    credit: 'Wikimedia Commons · CC BY 3.0 · FitnessScape',
    sourcePage: 'https://commons.wikimedia.org/wiki/File:Squat_-_exercise_demonstration_video.webm',
  },
  {
    id: 'forward-lunge',
    filename: 'forward-lunge.webm',
    url: 'https://upload.wikimedia.org/wikipedia/commons/5/57/Strength_Training_Circuit-_Forward_Lunge.webm',
    credit: 'Wikimedia Commons · Public Domain (U.S. Army)',
    sourcePage: 'https://commons.wikimedia.org/wiki/File:Strength_Training_Circuit-_Forward_Lunge.webm',
  },
  {
    id: 'push-up-hrp',
    filename: 'push-up-hrp.webm',
    url: 'https://upload.wikimedia.org/wikipedia/commons/0/0c/Army_Combat_Fitness_Test-_Hand-Release_Push-Up_%28HRP%29_%28Event_3%29.webm',
    credit: 'Wikimedia Commons · Public Domain (U.S. Army)',
    sourcePage: 'https://commons.wikimedia.org/wiki/File:Army_Combat_Fitness_Test-_Hand-Release_Push-Up_(HRP)_(Event_3).webm',
  },
  {
    id: 'lat-pulldown-mistakes',
    filename: 'lat-pulldown-mistakes.webm',
    url: 'https://upload.wikimedia.org/wikipedia/commons/0/03/Common_Lat_Pulldown_Mistakes.webm',
    credit: 'Wikimedia Commons · CC BY 3.0 · Andrew Kwong',
    sourcePage: 'https://commons.wikimedia.org/wiki/File:Common_Lat_Pulldown_Mistakes.webm',
  },
];

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const download = async (url, dest, timeoutMs = 20000) => {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, { signal: controller.signal });
    if (!res.ok) {
      const err = new Error(`Failed to download ${url}: ${res.status}`);
      err.status = res.status;
      throw err;
    }
    const buf = Buffer.from(await res.arrayBuffer());
    await writeFile(dest, buf);
  } finally {
    clearTimeout(timeoutId);
  }
};

const run = async () => {
  await mkdir(outputDir, { recursive: true });
  const lines = [
    '# Wikimedia Commons videos (local)',
    '',
    'These files are downloaded for local use. Keep attribution with any distribution.',
    '',
    '| file | credit | source |',
    '| --- | --- | --- |',
  ];
  const failures = [];
  for (const v of videos) {
    const outPath = path.join(outputDir, v.filename);
    try {
      const s = await stat(outPath);
      if (s.size > 0) {
        lines.push(`| ${v.filename} | ${v.credit} | ${v.sourcePage} |`);
        console.log(`Skipped ${v.filename} (already exists)`);
        await sleep(500);
        continue;
      }
    } catch {
      //
    }
    let ok = false;
    let lastErr = null;
    for (let attempt = 1; attempt <= 3; attempt += 1) {
      try {
        await download(v.url, outPath);
        ok = true;
        break;
      } catch (err) {
        lastErr = err;
        console.warn(`Download failed (attempt ${attempt}/3): ${v.filename}`);
        const backoff = err?.status === 429 ? 5000 * attempt : 1000 * attempt;
        await sleep(backoff);
      }
    }
    if (ok) {
      lines.push(`| ${v.filename} | ${v.credit} | ${v.sourcePage} |`);
      console.log(`Downloaded ${v.filename}`);
    } else {
      failures.push({ filename: v.filename, error: String(lastErr?.message || lastErr) });
      lines.push(`| ${v.filename} | ${v.credit} | ${v.sourcePage} |`);
      console.warn(`Skipped ${v.filename}`);
    }
  }
  await writeFile(path.join(outputDir, 'LICENSES.md'), lines.join('\n'), 'utf8');
  console.log(`Saved licenses to ${path.join(outputDir, 'LICENSES.md')}`);
  if (failures.length) {
    console.error('Some downloads failed:');
    for (const f of failures) console.error(`- ${f.filename}: ${f.error}`);
    process.exit(1);
  }
};

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
