/**
 * Echo Test Server
 * 수신한 HTTP 요청 정보를 콘솔에 출력하고, 요청 내용을 JSON으로 그대로 반환합니다.
 *
 * 실행: node test-server.js [포트]  (기본값: 4000)
 */

import { createServer } from 'node:http';

const PORT = parseInt(process.argv[2] ?? '4000', 10);

const server = createServer(async (req, res) => {
  // 바디 수집
  const chunks = [];
  for await (const chunk of req) chunks.push(chunk);
  const rawBody = Buffer.concat(chunks);
  const bodyText = rawBody.toString('utf8');

  // JSON 파싱 시도
  let bodyJson = null;
  try {
    bodyJson = bodyText ? JSON.parse(bodyText) : null;
  } catch {
    // non-JSON body는 문자열로 유지
  }

  const timestamp = new Date().toISOString();

  // ── 콘솔 출력 ────────────────────────────────────────────
  console.log('\n' + '═'.repeat(60));
  console.log(`[${timestamp}]  ${req.method}  ${req.url}`);
  console.log('─'.repeat(60));

  console.log('[Headers]');
  for (const [key, value] of Object.entries(req.headers)) {
    console.log(`  ${key}: ${value}`);
  }

  if (bodyText) {
    console.log('[Body]');
    if (bodyJson !== null) {
      console.log(JSON.stringify(bodyJson, null, 2).split('\n').map(l => '  ' + l).join('\n'));
    } else {
      console.log(' ', bodyText);
    }
  } else {
    console.log('[Body]  (없음)');
  }

  console.log('═'.repeat(60));

  // ── Echo 응답 ─────────────────────────────────────────────
  const echo = {
    echo: true,
    timestamp,
    request: {
      method: req.method,
      url: req.url,
      headers: req.headers,
      body: bodyJson ?? (bodyText || null),
    },
  };

  const responseBody = JSON.stringify(echo, null, 2);
  res.writeHead(200, {
    'Content-Type': 'application/json; charset=utf-8',
    'Content-Length': Buffer.byteLength(responseBody),
  });
  res.end(responseBody);
});

server.listen(PORT, () => {
  console.log(`Echo server listening on http://localhost:${PORT}`);
  console.log('모든 요청을 콘솔에 출력하고 echo 응답을 반환합니다.\n');
});
