import { Router } from 'express';
import { query } from '../db.js';
import { requireAuth } from '../auth.js';
import { hasValidAdminKey, requireAdmin } from '../admin.js';

export const adminRouter = Router();

adminRouter.use((req, res, next) => {
  if (hasValidAdminKey(req)) {
    req.admin = { method: 'key' };
    next();
    return;
  }
  requireAuth(req, res, () => {
    req.admin = { method: 'user' };
    requireAdmin(req, res, next);
  });
});

adminRouter.get('/admin/me', (req, res) => {
  res.json({ ok: true, method: req.admin?.method || null, user: req.user || null });
});

adminRouter.put('/admin/workout-groups/:id', async (req, res) => {
  const { id } = req.params;
  const name = typeof req.body?.name === 'string' ? req.body.name.trim() : '';
  const description = typeof req.body?.description === 'string' ? req.body.description : null;
  const sortOrder = Number.isFinite(req.body?.sortOrder) ? req.body.sortOrder : 0;
  if (!id || !name) {
    res.status(400).json({ error: 'invalid_input' });
    return;
  }
  await query(
    `
      insert into workout_groups (id, name, description, sort_order)
      values ($1, $2, $3, $4)
      on conflict (id) do update set
        name=excluded.name,
        description=excluded.description,
        sort_order=excluded.sort_order
    `,
    [id, name, description, sortOrder],
  );
  res.json({ ok: true });
});

adminRouter.delete('/admin/workout-groups/:id', async (req, res) => {
  const { id } = req.params;
  if (!id) {
    res.status(400).json({ error: 'invalid_input' });
    return;
  }
  await query('delete from workout_groups where id=$1', [id]);
  res.json({ ok: true });
});

adminRouter.put('/admin/exercises/:id', async (req, res) => {
  const { id } = req.params;
  const body = req.body || {};
  const groupId = typeof body.groupId === 'string' ? body.groupId : '';
  const name = typeof body.name === 'string' ? body.name : '';
  if (!id || !groupId || !name) {
    res.status(400).json({ error: 'invalid_input' });
    return;
  }

  const difficulty = typeof body.difficulty === 'string' ? body.difficulty : null;
  const summary = typeof body.summary === 'string' ? body.summary : null;
  const equipment = Array.isArray(body.equipment) ? body.equipment : [];
  const targetMuscles = Array.isArray(body.targetMuscles) ? body.targetMuscles : [];
  const tutorialSteps = Array.isArray(body.tutorialSteps) ? body.tutorialSteps : [];
  const keyCues = Array.isArray(body.keyCues) ? body.keyCues : [];
  const commonMistakes = Array.isArray(body.commonMistakes) ? body.commonMistakes : [];
  const demoVideo = body.demoVideo && typeof body.demoVideo === 'object' ? body.demoVideo : null;
  const standardId = typeof body.standardId === 'string' ? body.standardId : null;

  await query(
    `
      insert into workout_exercises (
        id, group_id, name, difficulty, summary, equipment,
        target_muscles, tutorial_steps, key_cues, common_mistakes,
        demo_video, standard_id, updated_at
      )
      values (
        $1,$2,$3,$4,$5,$6,
        $7,$8,$9,$10,
        $11,$12, now()
      )
      on conflict (id) do update set
        group_id=excluded.group_id,
        name=excluded.name,
        difficulty=excluded.difficulty,
        summary=excluded.summary,
        equipment=excluded.equipment,
        target_muscles=excluded.target_muscles,
        tutorial_steps=excluded.tutorial_steps,
        key_cues=excluded.key_cues,
        common_mistakes=excluded.common_mistakes,
        demo_video=excluded.demo_video,
        standard_id=excluded.standard_id,
        updated_at=now()
    `,
    [
      id,
      groupId,
      name,
      difficulty,
      summary,
      equipment,
      targetMuscles,
      tutorialSteps,
      keyCues,
      commonMistakes,
      demoVideo ? JSON.stringify(demoVideo) : null,
      standardId,
    ],
  );

  res.json({ ok: true });
});

adminRouter.delete('/admin/exercises/:id', async (req, res) => {
  const { id } = req.params;
  if (!id) {
    res.status(400).json({ error: 'invalid_input' });
    return;
  }
  await query('delete from workout_exercises where id=$1', [id]);
  res.json({ ok: true });
});

adminRouter.put('/admin/motion-standards/:id', async (req, res) => {
  const { id } = req.params;
  const name = typeof req.body?.name === 'string' ? req.body.name : '';
  const data = req.body?.data;
  if (!id || !name || !data || typeof data !== 'object') {
    res.status(400).json({ error: 'invalid_input' });
    return;
  }

  await query(
    `
      insert into motion_standards (id, name, version, data)
      values ($1, $2, 1, $3::jsonb)
      on conflict (id) do update set
        name=excluded.name,
        version=motion_standards.version + 1,
        data=excluded.data
    `,
    [id, name, JSON.stringify(data)],
  );

  res.json({ ok: true });
});

adminRouter.delete('/admin/motion-standards/:id', async (req, res) => {
  const { id } = req.params;
  if (!id) {
    res.status(400).json({ error: 'invalid_input' });
    return;
  }
  await query('delete from motion_standards where id=$1', [id]);
  res.json({ ok: true });
});
