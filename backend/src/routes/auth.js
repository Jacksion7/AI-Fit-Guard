import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { query } from '../db.js';
import { signToken, requireAuth } from '../auth.js';

export const authRouter = Router();

const normalizeEmail = (email) => {
  if (typeof email !== 'string') return '';
  return email.trim().toLowerCase();
};

authRouter.post('/auth/register', async (req, res) => {
  const email = normalizeEmail(req.body?.email);
  const password = typeof req.body?.password === 'string' ? req.body.password : '';
  if (!email || password.length < 8) {
    res.status(400).json({ error: 'invalid_input' });
    return;
  }

  const passwordHash = await bcrypt.hash(password, 12);
  try {
    const rows = await query(
      'insert into users (email, password_hash) values ($1, $2) returning id, email',
      [email, passwordHash],
    );
    const user = rows.rows[0];
    const token = signToken({ sub: user.id, email: user.email });
    res.json({ token, user });
  } catch (e) {
    const msg = String(e?.message || '');
    if (msg.includes('users_email_key')) {
      res.status(409).json({ error: 'email_taken' });
      return;
    }
    throw e;
  }
});

authRouter.post('/auth/login', async (req, res) => {
  const email = normalizeEmail(req.body?.email);
  const password = typeof req.body?.password === 'string' ? req.body.password : '';
  if (!email || !password) {
    res.status(400).json({ error: 'invalid_input' });
    return;
  }
  const rows = await query('select id, email, password_hash from users where email=$1', [email]);
  const user = rows.rows[0];
  if (!user) {
    res.status(401).json({ error: 'invalid_credentials' });
    return;
  }
  const ok = await bcrypt.compare(password, user.password_hash);
  if (!ok) {
    res.status(401).json({ error: 'invalid_credentials' });
    return;
  }
  const token = signToken({ sub: user.id, email: user.email });
  res.json({ token, user: { id: user.id, email: user.email } });
});

authRouter.get('/auth/me', requireAuth, async (req, res) => {
  res.json({ id: req.user.id, email: req.user.email });
});

