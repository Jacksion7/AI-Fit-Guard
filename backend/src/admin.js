import { query } from './db.js';

export const hasValidAdminKey = (req) => {
  const adminKey = process.env.ADMIN_API_KEY;
  const provided = req.header('x-admin-key');
  return !!(adminKey && provided && provided === adminKey);
};

export const requireAdmin = async (req, res, next) => {
  const userId = req.user?.id;
  if (!userId) {
    res.status(401).json({ error: 'unauthorized' });
    return;
  }

  const rows = await query('select is_admin from users where id=$1', [userId]);
  if (rows.rows[0]?.is_admin) {
    next();
    return;
  }

  res.status(403).json({ error: 'forbidden' });
};
