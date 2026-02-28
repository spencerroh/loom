const API_URL = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3001';

const TOKEN_KEY = 'proxy_token';
const ADMIN_KEY_STORAGE = 'proxy_admin_key';

// ──────────────────────────────────────────────
// 토큰 저장소 헬퍼
// ──────────────────────────────────────────────
export const tokenStorage = {
  get: (): string | null => (typeof window !== 'undefined' ? localStorage.getItem(TOKEN_KEY) : null),
  set: (token: string) => localStorage.setItem(TOKEN_KEY, token),
  clear: () => localStorage.removeItem(TOKEN_KEY),
};

export const adminKeyStorage = {
  get: (): string | null =>
    typeof window !== 'undefined' ? localStorage.getItem(ADMIN_KEY_STORAGE) : null,
  set: (key: string) => localStorage.setItem(ADMIN_KEY_STORAGE, key),
  clear: () => localStorage.removeItem(ADMIN_KEY_STORAGE),
};

// ──────────────────────────────────────────────
// 공통 fetch 헬퍼
// ──────────────────────────────────────────────
async function apiFetch(path: string, options: RequestInit = {}) {
  const res = await fetch(`${API_URL}${path}`, options);
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new ApiError(res.status, body.error ?? res.statusText);
  }
  return res;
}

export class ApiError extends Error {
  constructor(
    public status: number,
    message: string
  ) {
    super(message);
  }
}

// ──────────────────────────────────────────────
// Auth
// ──────────────────────────────────────────────
export async function issueToken(email: string, password: string): Promise<string> {
  const res = await apiFetch('/auth/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password }),
  });
  const data = await res.json();
  return data.accessToken as string;
}

// ──────────────────────────────────────────────
// My Logs
// ──────────────────────────────────────────────
export interface LogEntry {
  timestamp: string;
  email?: string;
  method: string;
  upstream_path: string;
  status_code: number;
}

export async function fetchMyLogs(params: {
  from?: string;
  to?: string;
  limit?: number;
}): Promise<LogEntry[]> {
  const token = tokenStorage.get();
  if (!token) throw new ApiError(401, '로그인이 필요합니다.');

  const qs = new URLSearchParams();
  if (params.from) qs.set('from', params.from);
  if (params.to) qs.set('to', params.to);
  if (params.limit) qs.set('limit', String(params.limit));

  const res = await apiFetch(`/me/logs?${qs}`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  return res.json();
}

// ──────────────────────────────────────────────
// Admin
// ──────────────────────────────────────────────
export interface UserEntry {
  email: string;
  token_issued_at: string | null;
  token_revoked_at: string | null;
  token_hash_prefix: string | null;
}

export async function fetchAdminUsers(params: {
  limit?: number;
  cursor?: string;
}): Promise<{ users: UserEntry[]; nextCursor: string | null }> {
  const adminKey = adminKeyStorage.get();
  if (!adminKey) throw new ApiError(401, '관리자 키가 필요합니다.');

  const qs = new URLSearchParams();
  if (params.limit) qs.set('limit', String(params.limit));
  if (params.cursor) qs.set('cursor', params.cursor);

  const res = await apiFetch(`/admin/users?${qs}`, {
    headers: { 'X-Admin-Key': adminKey },
  });
  return res.json();
}

export async function fetchAdminLogs(params: {
  from?: string;
  to?: string;
  email?: string;
  limit?: number;
}): Promise<LogEntry[]> {
  const adminKey = adminKeyStorage.get();
  if (!adminKey) throw new ApiError(401, '관리자 키가 필요합니다.');

  const qs = new URLSearchParams();
  if (params.from) qs.set('from', params.from);
  if (params.to) qs.set('to', params.to);
  if (params.email) qs.set('email', params.email);
  if (params.limit) qs.set('limit', String(params.limit));

  const res = await apiFetch(`/admin/logs?${qs}`, {
    headers: { 'X-Admin-Key': adminKey },
  });
  return res.json();
}

export async function revokeToken(email: string): Promise<void> {
  const adminKey = adminKeyStorage.get();
  if (!adminKey) throw new ApiError(401, '관리자 키가 필요합니다.');

  await apiFetch('/admin/tokens', {
    method: 'DELETE',
    headers: {
      'Content-Type': 'application/json',
      'X-Admin-Key': adminKey,
    },
    body: JSON.stringify({ email }),
  });
}
