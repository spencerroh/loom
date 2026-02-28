import express from 'express';
import db from '../db.js';
import { authenticate } from '../middleware/auth.js';

const router = express.Router();

/**
 * GET /me/logs?from=YYYY-MM-DD&to=YYYY-MM-DD&limit=200
 * 인증: Bearer 토큰
 * 응답: 본인 로그 시간 역순 (최대 1000건)
 */
router.get('/logs', authenticate, (req, res) => {
  const { from, to } = req.query;
  const limit = Math.min(parseInt(req.query.limit) || 200, 1000);
  const email = req.email;

  const params = [email];
  let where = 'WHERE email = ?';

  if (from) {
    where += ' AND timestamp >= ?';
    params.push(`${from}T00:00:00.000Z`);
  }
  if (to) {
    where += ' AND timestamp <= ?';
    params.push(`${to}T23:59:59.999Z`);
  }

  params.push(limit);

  const logs = db
    .prepare(
      `SELECT timestamp, method, upstream_path, status_code
       FROM api_logs
       ${where}
       ORDER BY timestamp DESC
       LIMIT ?`
    )
    .all(...params);

  res.json(logs);
});

export default router;
