import { Router } from 'express';
import { query } from '../db.js';

export const workoutsRouter = Router();

workoutsRouter.get('/workout-groups', async (_req, res) => {
  const rows = await query(
    'select id, name, description from workout_groups order by sort_order asc, name asc',
  );
  res.json(rows.rows);
});

const exerciseSelect = `
  select
    id,
    group_id as "groupId",
    name,
    difficulty,
    summary,
    equipment,
    target_muscles as "targetMuscles",
    tutorial_steps as "tutorialSteps",
    key_cues as "keyCues",
    common_mistakes as "commonMistakes",
    demo_video as "demoVideo",
    standard_id as "standardId"
  from workout_exercises
`;

workoutsRouter.get('/exercises', async (req, res) => {
  const { groupId } = req.query;
  if (typeof groupId === 'string' && groupId.length > 0) {
    const rows = await query(
      `${exerciseSelect} where group_id=$1 order by name asc`,
      [groupId],
    );
    res.json(rows.rows);
    return;
  }
  const rows = await query(`${exerciseSelect} order by name asc`);
  res.json(rows.rows);
});

workoutsRouter.get('/exercises/:exerciseId', async (req, res) => {
  const { exerciseId } = req.params;
  const rows = await query(`${exerciseSelect} where id=$1`, [exerciseId]);
  if (!rows.rows[0]) {
    res.status(404).json({ error: 'not_found' });
    return;
  }
  res.json(rows.rows[0]);
});
