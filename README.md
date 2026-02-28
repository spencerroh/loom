# 팀 내부 사내 시스템 API 중계 Proxy

사내 시스템 REST API를 중계하고, 팀원별 호출 로그를 관리하는 프록시 서버입니다.

---

## 구조

```
rest-api-proxy/
├── backend/    # Node.js + Express + SQLite
├── frontend/   # Next.js + shadcn/ui + Tailwind CSS
└── test/       # 개발용 Echo 테스트 서버
```

---

## 백엔드 설정 및 실행

### 1. 의존성 설치

```bash
cd backend
npm install
```

### 2. 환경 변수 설정

```bash
cp .env.example .env
```

`.env` 파일을 열어 값을 채웁니다:

| 변수 | 설명 |
|------|------|
| `INTERNAL_BASE_URL` | 사내 시스템 업스트림 Base URL |
| `INTERNAL_ACCESS_TOKEN` | 사내 시스템 Access Token |
| `PASSWORD_VERIFIER_SECRET` | 비밀번호 검증용 HMAC 시크릿 (충분히 긴 랜덤 문자열) |
| `ADMIN_KEY` | 관리자 API 인증 키 |
| `PORT` | 서버 포트 (기본값: 3001) |
| `FRONTEND_URL` | CORS 허용 프론트엔드 URL (기본값: http://localhost:3000) |

### 3. 실행

```bash
# 개발 (파일 변경 감지)
npm run dev

# 프로덕션
npm start
```

> Node.js 18 이상 필요 (빌트인 `fetch` 사용)

---

## 프론트엔드 설정 및 실행

### 1. 의존성 설치

```bash
cd frontend
npm install
```

### 2. 환경 변수 설정

```bash
cp .env.local.example .env.local
```

`.env.local`:
```
NEXT_PUBLIC_API_URL=http://localhost:3001
```

### 3. 실행

```bash
# 개발
npm run dev

# 빌드 & 프로덕션
npm run build
npm start
```

---

## API 엔드포인트

### 인증

| 메서드 | 경로 | 설명 |
|--------|------|------|
| POST | `/auth/token` | 토큰 발급/재발급 |

```json
// 요청
{ "email": "user@company.com", "password": "mypassword" }

// 응답
{ "accessToken": "<token>" }
```

### 사용자

| 메서드 | 경로 | 인증 | 설명 |
|--------|------|------|------|
| GET | `/me/logs` | Bearer | 내 호출 로그 조회 |

쿼리파라미터: `from=YYYY-MM-DD`, `to=YYYY-MM-DD`, `limit=200` (최대 1000)

### 프록시

| 메서드 | 경로 | 인증 | 설명 |
|--------|------|------|------|
| ANY | `/proxy/*` | Bearer | 사내 시스템으로 중계 |

### 관리자

| 메서드 | 경로 | 인증 | 설명 |
|--------|------|------|------|
| GET | `/admin/users` | X-Admin-Key | 사용자/토큰 목록 |
| GET | `/admin/logs` | X-Admin-Key | 전체 호출 로그 |
| DELETE | `/admin/tokens` | X-Admin-Key | 토큰 폐기 |

---

## 프록시 사용 방법

토큰을 발급받은 후, 사내 시스템 API 경로 앞에 `/proxy/`를 붙여 호출합니다.

```bash
# 예시: 사내 시스템 GET /api/v1/departments 호출
curl -H "Authorization: Bearer <token>" \
  http://localhost:3001/proxy/api/v1/departments

# 예시: POST 요청
curl -X POST \
  -H "Authorization: Bearer <token>" \
  -H "Content-Type: application/json" \
  -d '{"name": "test"}' \
  http://localhost:3001/proxy/api/v1/items
```

---

## 테스트 서버

`test/test-server.js`는 업스트림 사내 시스템 대신 사용할 수 있는 Echo 서버입니다.
수신한 요청 정보를 콘솔에 출력하고, 요청 내용을 JSON으로 그대로 반환합니다.
프록시가 `INTERNAL_ACCESS_TOKEN`을 올바르게 첨부하는지 확인할 때 유용합니다.

### 실행

```bash
# 기본 포트 4000
node test/test-server.js

# 포트 지정
node test/test-server.js 5000
```

### 백엔드 연동

`.env`의 `INTERNAL_BASE_URL`을 테스트 서버로 변경한 뒤 백엔드를 재시작합니다.

```
INTERNAL_BASE_URL=http://localhost:4000
```

### 콘솔 출력 예시

```
════════════════════════════════════════════════════════════
[2026-02-28T01:00:00.000Z]  GET  /api/v1/users
────────────────────────────────────────────────────────────
[Headers]
  authorization: Bearer <INTERNAL_ACCESS_TOKEN>
  content-type: application/json
  host: localhost:4000
[Body]  (없음)
════════════════════════════════════════════════════════════
```

---

## 보안 정책

- 비밀번호 원문은 저장하지 않습니다. (`HMAC_SHA256` verifier만 저장)
- 토큰 원문은 저장하지 않습니다. (`SHA256` 해시만 저장)
- 사내 시스템 Access Token은 서버 환경 변수에만 존재합니다.
- 요청/응답 바디 및 쿼리스트링은 로그에 저장하지 않습니다.
- 사용자 1명당 활성 토큰은 1개만 유지됩니다.
