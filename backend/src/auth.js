import jwt from 'jsonwebtoken';

const getJwtSecret = () => {
  const secret = process.env.JWT_SECRET;
  if (secret && secret.length > 0) return secret;
  if (process.env.NODE_ENV !== 'production') return 'dev_jwt_secret_change_me';
  throw new Error('JWT_SECRET is required in production');
};

export const signToken = (payload, options = {}) => {
  const secret = getJwtSecret();
  return jwt.sign(payload, secret, { expiresIn: '7d', ...options });
};

export const verifyToken = (token) => {
  const secret = getJwtSecret();
  return jwt.verify(token, secret);
};

export const getBearerToken = (req) => {
  const auth = req.header('authorization') || '';
  const m = auth.match(/^Bearer\s+(.+)$/i);
  return m ? m[1] : null;
};

export const requireAuth = (req, res, next) => {
  try {
    const token = getBearerToken(req);
    if (!token) {
      res.status(401).json({ error: 'unauthorized' });
      return;
    }
    const claims = verifyToken(token);
    req.user = { id: claims.sub, email: claims.email };
    next();
  } catch {
    res.status(401).json({ error: 'unauthorized' });
  }
};

