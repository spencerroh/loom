import 'dotenv/config';
import express from 'express';
import cors from 'cors';

import authRouter from './routes/auth.js';
import meRouter from './routes/me.js';
import adminRouter from './routes/admin.js';
import proxyRouter from './routes/proxy.js';
import db from './db.js';

const LOG_RETENTION_DAYS = 14;
const MS_PER_DAY = 24 * 60 * 60 * 1000;

function purgeOldLogs() {
  const cutoff = new Date(Date.now() - LOG_RETENTION_DAYS * MS_PER_DAY).toISOString();
  const { changes } = db.prepare('DELETE FROM api_logs WHERE timestamp < ?').run(cutoff);
  if (changes > 0) {
    console.log(`[cleanup] 오래된 로그 ${changes}건 삭제 (${LOG_RETENTION_DAYS}일 이전)`);
  }
}

const PORT = process.env.PORT || 3001;

// 필수 환경 변수 체크
const required = ['INTERNAL_BASE_URL', 'INTERNAL_ACCESS_TOKEN', 'PASSWORD_VERIFIER_SECRET', 'ADMIN_KEY'];
for (const key of required) {
  if (!process.env[key]) {
    console.error(`[startup] Missing required env var: ${key}`);
    process.exit(1);
  }
}

const app = express();

app.use(
  cors({
    origin: process.env.FRONTEND_URL || 'http://localhost:3000',
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'X-Admin-Key'],
    credentials: true,
  })
);

// JSON 파싱 (인증/사용자/관리자 라우트)
app.use('/auth', express.json(), authRouter);
app.use('/me', express.json(), meRouter);
app.use('/admin', express.json(), adminRouter);

// 프록시 라우트 - raw body를 버퍼로 수신 후 그대로 업스트림 전달
const PROXY_PREFIX = process.env.PROXY_PREFIX || '/proxy';
app.use(PROXY_PREFIX, express.raw({ type: '*/*', limit: '50mb' }), proxyRouter);

app.listen(PORT, () => {
  console.log(`[server] Proxy server listening on http://localhost:${PORT}`);
  console.log(`[server] Upstream: ${process.env.INTERNAL_BASE_URL}`);
  console.log(`[server] Proxy prefix: ${PROXY_PREFIX}`);

  purgeOldLogs();
  setInterval(purgeOldLogs, MS_PER_DAY);
});
