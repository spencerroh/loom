import crypto from 'crypto';
import db from '../db.js';

/**
 * Bearer 토큰을 검증하고 req.email을 설정한다.
 */
export function authenticate(req, res, next) {
  const authHeader = req.headers['authorization'];
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Unauthorized' });
  }

  const tokenRaw = authHeader.slice(7).trim();
  if (!tokenRaw) {
    return res.status(401).json({ error: 'Unauthorized' });
  }

  const tokenHash = crypto.createHash('sha256').update(tokenRaw).digest('hex');

  const token = db
    .prepare('SELECT email FROM tokens WHERE token_hash = ? AND revoked_at IS NULL')
    .get(tokenHash);

  if (!token) {
    return res.status(401).json({ error: 'Unauthorized' });
  }

  req.email = token.email;
  next();
}

/**
 * X-Admin-Key 헤더를 검증한다.
 */
export function adminAuth(req, res, next) {
  const adminKey = req.headers['x-admin-key'];
  if (!adminKey || adminKey !== process.env.ADMIN_KEY) {
    return res.status(401).json({ error: 'Unauthorized' });
  }
  next();
}
