import { Router } from 'express';
import { query } from '../db.js';
import { requireAuth } from '../auth.js';

export const trainingRouter = Router();

trainingRouter.post('/training/sessions', requireAuth, async (req, res) => {
  const { exerciseId, standardId } = req.body || {};
  if (typeof exerciseId !== 'string' || exerciseId.length === 0) {
    res.status(400).json({ error: 'invalid_input' });
    return;
  }
  const rows = await query(
    `
      insert into training_sessions (user_id, exercise_id, standard_id, started_at)
      values ($1, $2, $3, now())
      returning id
    `,
    [req.user.id, exerciseId, typeof standardId === 'string' ? standardId : null],
  );
  res.json({ id: rows.rows[0].id });
});

trainingRouter.patch('/training/sessions/:id', requireAuth, async (req, res) => {
  const { id } = req.params;
  const payload = req.body || {};
  const ended = payload.endedAt === null ? null : payload.endedAt;
  const overallScore = typeof payload.overallScore === 'number' ? payload.overallScore : null;
  const highlights = payload.highlights ?? null;
  const jointDeltas = payload.jointDeltas ?? null;
  const framesCount = typeof payload.framesCount === 'number' ? payload.framesCount : null;

  const rows = await query(
    `
      update training_sessions
      set
        ended_at = coalesce($2::timestamptz, ended_at, now()),
        overall_score = coalesce($3::numeric, overall_score),
        highlights = coalesce($4::jsonb, highlights),
        joint_deltas = coalesce($5::jsonb, joint_deltas),
        frames_count = coalesce($6::int, frames_count),
        updated_at = now()
      where id=$1 and user_id=$7
      returning id
    `,
    [
      id,
      ended ? new Date(ended).toISOString() : null,
      overallScore,
      highlights ? JSON.stringify(highlights) : null,
      jointDeltas ? JSON.stringify(jointDeltas) : null,
      framesCount,
      req.user.id,
    ],
  );

  if (!rows.rows[0]) {
    res.status(404).json({ error: 'not_found' });
    return;
  }
  res.json({ ok: true });
});

trainingRouter.get('/training/sessions', requireAuth, async (req, res) => {
  const limit = Math.max(1, Math.min(100, parseInt(req.query.limit || '20', 10)));
  const rows = await query(
    `
      select id, exercise_id as "exerciseId", standard_id as "standardId",
             started_at as "startedAt", ended_at as "endedAt",
             overall_score as "overallScore", frames_count as "framesCount",
             created_at as "createdAt"
      from training_sessions
      where user_id=$1
      order by started_at desc
      limit $2
    `,
    [req.user.id, limit],
  );
  res.json(rows.rows);
});

trainingRouter.get('/training/sessions/:id', requireAuth, async (req, res) => {
  const { id } = req.params;
  const rows = await query(
    `
      select id, exercise_id as "exerciseId", standard_id as "standardId",
             started_at as "startedAt", ended_at as "endedAt",
             overall_score as "overallScore", highlights, joint_deltas as "jointDeltas",
             frames_count as "framesCount", created_at as "createdAt", updated_at as "updatedAt"
      from training_sessions
      where id=$1 and user_id=$2
    `,
    [id, req.user.id],
  );
  if (!rows.rows[0]) {
    res.status(404).json({ error: 'not_found' });
    return;
  }
  res.json(rows.rows[0]);
});

