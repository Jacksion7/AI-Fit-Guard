import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import process from 'node:process';

const EXERCISES_URL =
  'https://raw.githubusercontent.com/yuhonas/free-exercise-db/main/dist/exercises.json';
const LICENSE_URL =
  'https://raw.githubusercontent.com/yuhonas/free-exercise-db/main/LICENSE.md';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const outputDir = path.resolve(__dirname, '..', 'data', 'external', 'free-exercise-db');

const downloadText = async (url) => {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Failed to download ${url}: ${res.status}`);
  return await res.text();
};

const run = async () => {
  await mkdir(outputDir, { recursive: true });
  const [exercises, license] = await Promise.all([
    downloadText(EXERCISES_URL),
    downloadText(LICENSE_URL),
  ]);
  await writeFile(path.join(outputDir, 'exercises.json'), exercises, 'utf8');
  await writeFile(path.join(outputDir, 'LICENSE.md'), license, 'utf8');
  await writeFile(
    path.join(outputDir, 'README.md'),
    [
      '# Free Exercise DB (local snapshot)',
      '',
      'Source:',
      `- ${EXERCISES_URL}`,
      `- ${LICENSE_URL}`,
      '',
      'License: Unlicense (public domain).',
      '',
      'Downloaded via scripts/download_free_exercise_db.js',
      '',
    ].join('\n'),
    'utf8',
  );
  console.log(`Saved dataset to ${outputDir}`);
};

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
