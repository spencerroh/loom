import express from 'express';
import db from '../db.js';
import { adminAuth } from '../middleware/auth.js';

const router = express.Router();

/**
 * GET /admin/users?limit=200&cursor=<email>
 * 인증: X-Admin-Key
 * 응답: { users: [...], nextCursor: string | null }
 */
router.get('/users', adminAuth, (req, res) => {
  const limit = Math.min(parseInt(req.query.limit) || 200, 1000);
  const cursor = req.query.cursor ?? null;

  const params = [];
  let cursorClause = '';

  if (cursor) {
    cursorClause = 'AND u.email > ?';
    params.push(cursor);
  }

  params.push(limit);

  // 각 사용자의 가장 최근 토큰을 JOIN
  const users = db
    .prepare(
      `SELECT
         u.email,
         t.issued_at   AS token_issued_at,
         t.revoked_at  AS token_revoked_at,
         substr(t.token_hash, 1, 8) AS token_hash_prefix
       FROM users u
       LEFT JOIN tokens t
         ON t.token_hash = (
           SELECT token_hash FROM tokens
           WHERE email = u.email
           ORDER BY issued_at DESC
           LIMIT 1
         )
       WHERE 1=1 ${cursorClause}
       ORDER BY u.email ASC
       LIMIT ?`
    )
    .all(...params);

  const nextCursor = users.length === limit ? users[users.length - 1].email : null;

  res.json({ users, nextCursor });
});

/**
 * GET /admin/logs?from=YYYY-MM-DD&to=YYYY-MM-DD&email=<string>&limit=2000
 * 인증: X-Admin-Key
 * 응답: 조건에 맞는 로그 시간 역순
 */
router.get('/logs', adminAuth, (req, res) => {
  const { from, to, email } = req.query;
  const limit = Math.min(parseInt(req.query.limit) || 2000, 10000);

  const params = [];
  const conditions = [];

  if (email) {
    conditions.push('email = ?');
    params.push(email);
  }
  if (from) {
    conditions.push('timestamp >= ?');
    params.push(`${from}T00:00:00.000Z`);
  }
  if (to) {
    conditions.push('timestamp <= ?');
    params.push(`${to}T23:59:59.999Z`);
  }

  const where = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
  params.push(limit);

  const logs = db
    .prepare(
      `SELECT timestamp, email, method, upstream_path, status_code
       FROM api_logs
       ${where}
       ORDER BY timestamp DESC
       LIMIT ?`
    )
    .all(...params);

  res.json(logs);
});

/**
 * DELETE /admin/tokens
 * body: { email }
 * 인증: X-Admin-Key
 * 응답: 204
 */
router.delete('/tokens', adminAuth, (req, res) => {
  const { email } = req.body ?? {};

  if (!email) {
    return res.status(400).json({ error: 'email is required' });
  }

  const now = new Date().toISOString();
  db.prepare('UPDATE tokens SET revoked_at = ? WHERE email = ? AND revoked_at IS NULL').run(
    now,
    email
  );
  db.prepare('DELETE FROM users WHERE email = ?').run(email);
  db.prepare('DELETE FROM api_logs WHERE email = ?').run(email);

  res.status(204).send();
});

export default router;
