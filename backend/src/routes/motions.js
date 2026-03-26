import { Router } from 'express';
import { query } from '../db.js';

export const motionsRouter = Router();

motionsRouter.get('/motion-standards', async (_req, res) => {
  const rows = await query('select id, name, version, data from motion_standards order by name asc');
  res.json(
    rows.rows.map((r) => ({
      id: r.id,
      name: r.name,
      version: r.version,
      data: r.data,
    })),
  );
});

motionsRouter.get('/motion-standards/:standardId', async (req, res) => {
  const { standardId } = req.params;
  const rows = await query('select id, name, version, data from motion_standards where id=$1', [standardId]);
  if (!rows.rows[0]) {
    res.status(404).json({ error: 'not_found' });
    return;
  }
  res.json(rows.rows[0]);
});

