import express from 'express';
import db from '../db.js';
import { authenticate } from '../middleware/auth.js';

const router = express.Router();

// 업스트림으로 전달하지 않을 요청 헤더
const SKIP_REQUEST_HEADERS = new Set(['authorization', 'host', 'connection']);

// 클라이언트로 전달하지 않을 응답 헤더
const SKIP_RESPONSE_HEADERS = new Set(['transfer-encoding', 'content-encoding', 'connection']);

/**
 * ANY /proxy/*
 * 모든 요청을 INTERNAL_BASE_URL 로 중계한다.
 */
router.all('*', authenticate, async (req, res) => {
  // /proxy/ 이후 경로 (로그 저장용, 쿼리스트링 미포함)
  const upstreamPath = req.path.startsWith('/') ? req.path.slice(1) : req.path;

  // 쿼리스트링 포함 업스트림 URL
  const queryPart = req.url.slice(req.path.length); // "?foo=bar" 또는 ""
  const baseUrl = process.env.INTERNAL_BASE_URL.replace(/\/$/, '');
  const upstreamUrl = `${baseUrl}/${upstreamPath}${queryPart}`;

  // 요청 헤더 구성 (클라이언트 Authorization 제거, 업스트림 토큰 주입)
  const forwardHeaders = {};
  for (const [key, value] of Object.entries(req.headers)) {
    if (!SKIP_REQUEST_HEADERS.has(key.toLowerCase())) {
      forwardHeaders[key] = value;
    }
  }
  forwardHeaders['Authorization'] = `Bearer ${process.env.INTERNAL_ACCESS_TOKEN}`;

  // body가 있는 메서드는 버퍼를 그대로 전달
  const hasBody = !['GET', 'HEAD', 'OPTIONS'].includes(req.method.toUpperCase());
  const fetchOptions = {
    method: req.method,
    headers: forwardHeaders,
    ...(hasBody && req.body?.length > 0 ? { body: req.body } : {}),
  };

  let statusCode = 502;

  try {
    const upstream = await fetch(upstreamUrl, fetchOptions);
    statusCode = upstream.status;

    // 응답 헤더 전달
    for (const [key, value] of upstream.headers.entries()) {
      if (!SKIP_RESPONSE_HEADERS.has(key.toLowerCase())) {
        res.setHeader(key, value);
      }
    }

    res.status(statusCode);

    const body = await upstream.arrayBuffer();
    res.send(Buffer.from(body));
  } catch (err) {
    console.error('[proxy] upstream error:', err.message);
    res.status(502).json({ error: 'Bad Gateway' });
  } finally {
    // 호출 로그 저장 (성공/실패 모두)
    try {
      db.prepare(
        'INSERT INTO api_logs (timestamp, email, method, upstream_path, status_code) VALUES (?, ?, ?, ?, ?)'
      ).run(new Date().toISOString(), req.email, req.method, upstreamPath, statusCode);
    } catch (logErr) {
      console.error('[proxy] log write error:', logErr.message);
    }
  }
});

export default router;
