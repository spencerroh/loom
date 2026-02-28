import express from 'express';
import crypto from 'crypto';
import db from '../db.js';

const router = express.Router();

/**
 * password_verifier = base64url( HMAC_SHA256(PASSWORD_VERIFIER_SECRET, email + ":" + password) )
 */
function computeVerifier(email, password) {
  const secret = process.env.PASSWORD_VERIFIER_SECRET;
  return crypto.createHmac('sha256', secret).update(`${email}:${password}`).digest('base64url');
}

/**
 * 32바이트 랜덤 토큰 생성.
 * raw: 클라이언트에게 전달하는 원문 (base64url)
 * hash: DB에 저장하는 SHA256 hex 해시
 */
function generateToken() {
  const raw = crypto.randomBytes(32).toString('base64url');
  const hash = crypto.createHash('sha256').update(raw).digest('hex');
  return { raw, hash };
}

/**
 * POST /auth/token
 * body: { email, password }
 * 성공: { accessToken }
 * 실패: 401
 */
router.post('/token', (req, res) => {
  const { email, password } = req.body ?? {};

  if (!email || !password) {
    return res.status(400).json({ error: 'email and password are required' });
  }

  const verifier = computeVerifier(email, password);
  const now = new Date().toISOString();

  const existingUser = db.prepare('SELECT password_verifier FROM users WHERE email = ?').get(email);

  if (!existingUser) {
    // 신규 사용자 등록
    db.prepare(
      'INSERT INTO users (email, password_verifier, created_at, updated_at) VALUES (?, ?, ?, ?)'
    ).run(email, verifier, now, now);
  } else {
    // 비밀번호 검증
    if (existingUser.password_verifier !== verifier) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }
    db.prepare('UPDATE users SET updated_at = ? WHERE email = ?').run(now, email);
  }

  // 기존 활성 토큰 즉시 폐기
  db.prepare('UPDATE tokens SET revoked_at = ? WHERE email = ? AND revoked_at IS NULL').run(
    now,
    email
  );

  // 새 토큰 발급
  const { raw, hash } = generateToken();
  db.prepare('INSERT INTO tokens (token_hash, email, issued_at, revoked_at) VALUES (?, ?, ?, NULL)').run(
    hash,
    email,
    now
  );

  res.json({ accessToken: raw });
});

export default router;
