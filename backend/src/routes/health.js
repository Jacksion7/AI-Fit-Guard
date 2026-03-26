import { Router } from 'express';
import { query } from '../db.js';

export const healthRouter = Router();

healthRouter.get('/health', async (_req, res) => {
  try {
    await query('select 1 as ok');
    res.json({ ok: true, dbOk: true });
  } catch (e) {
    res.json({ ok: true, dbOk: false, dbError: String(e?.message || 'db_error') });
  }
});
