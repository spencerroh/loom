'use client';

import { useState, useCallback } from 'react';
import { Search, Trash2, Users, FileText, KeyRound } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription } from '@/components/ui/alert';
import {
  fetchAdminUsers,
  fetchAdminLogs,
  revokeToken,
  adminKeyStorage,
  type UserEntry,
  type LogEntry,
} from '@/lib/api';

function statusVariant(code: number): 'success' | 'warning' | 'destructive' | 'secondary' {
  if (code >= 200 && code < 300) return 'success';
  if (code >= 300 && code < 400) return 'secondary';
  if (code >= 400 && code < 500) return 'warning';
  return 'destructive';
}

function today() {
  return new Date().toISOString().slice(0, 10);
}
function sevenDaysAgo() {
  const d = new Date();
  d.setDate(d.getDate() - 7);
  return d.toISOString().slice(0, 10);
}

// ── 관리자 키 설정 섹션 ───────────────────────────────────────
function AdminKeySection() {
  const [key, setKey] = useState('');
  const [saved, setSaved] = useState(false);
  const current = adminKeyStorage.get();

  function handleSave(e: React.FormEvent) {
    e.preventDefault();
    const k = key.trim();
    if (!k) return;
    adminKeyStorage.set(k);
    setKey('');
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base flex items-center gap-2">
          <KeyRound className="h-4 w-4" />
          관리자 키 설정
        </CardTitle>
        <CardDescription>
          {current
            ? '관리자 키가 저장되어 있습니다. 변경하려면 새 키를 입력하세요.'
            : '관리자 API에 접근하려면 X-Admin-Key를 먼저 저장하세요.'}
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSave} className="flex gap-2">
          <Input
            type="password"
            placeholder="Admin Key"
            value={key}
            onChange={(e) => setKey(e.target.value)}
            className="font-mono text-xs"
          />
          <Button type="submit" variant="outline" disabled={saved}>
            {saved ? '저장됨' : '저장'}
          </Button>
          {current && (
            <Button
              type="button"
              variant="ghost"
              onClick={() => {
                adminKeyStorage.clear();
                setSaved(false);
              }}
            >
              초기화
            </Button>
          )}
        </form>
      </CardContent>
    </Card>
  );
}

// ── 사용자/토큰 탭 ────────────────────────────────────────────
function UsersTab() {
  const [users, setUsers] = useState<UserEntry[]>([]);
  const [nextCursor, setNextCursor] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [revokeEmail, setRevokeEmail] = useState('');
  const [revokeLoading, setRevokeLoading] = useState(false);
  const [revokeMsg, setRevokeMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const loadUsers = useCallback(async (cursor?: string) => {
    setError(null);
    setLoading(true);
    try {
      const res = await fetchAdminUsers({ limit: 200, cursor });
      if (cursor) {
        setUsers((prev) => [...prev, ...res.users]);
      } else {
        setUsers(res.users);
      }
      setNextCursor(res.nextCursor);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : '조회 실패');
    } finally {
      setLoading(false);
    }
  }, []);

  async function handleRevoke(e: React.FormEvent) {
    e.preventDefault();
    setRevokeMsg(null);
    const email = revokeEmail.trim();
    if (!email) return;
    setRevokeLoading(true);
    try {
      await revokeToken(email);
      setRevokeMsg({ type: 'success', text: `${email}의 토큰이 폐기되었습니다.` });
      setRevokeEmail('');
      // 목록 새로고침
      await loadUsers();
    } catch (err: unknown) {
      setRevokeMsg({ type: 'error', text: err instanceof Error ? err.message : '폐기 실패' });
    } finally {
      setRevokeLoading(false);
    }
  }

  return (
    <div className="space-y-4">
      {/* 토큰 폐기 */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <Trash2 className="h-4 w-4" />
            토큰 폐기
          </CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleRevoke} className="flex gap-2">
            <Input
              type="email"
              placeholder="폐기할 사용자 이메일"
              value={revokeEmail}
              onChange={(e) => setRevokeEmail(e.target.value)}
              className="max-w-xs"
            />
            <Button type="submit" variant="destructive" disabled={revokeLoading}>
              {revokeLoading ? '처리 중...' : '폐기'}
            </Button>
          </form>
          {revokeMsg && (
            <Alert variant={revokeMsg.type === 'success' ? 'success' : 'destructive'} className="mt-3">
              <AlertDescription>{revokeMsg.text}</AlertDescription>
            </Alert>
          )}
        </CardContent>
      </Card>

      {/* 사용자 목록 */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <Users className="h-4 w-4" />
            사용자 목록
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <Button onClick={() => loadUsers()} disabled={loading} size="sm" variant="outline" className="gap-2">
            <Search className="h-3.5 w-3.5" />
            {loading ? '로딩 중...' : '조회'}
          </Button>

          {error && (
            <Alert variant="destructive">
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}

          {users.length > 0 && (
            <>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>이메일</TableHead>
                    <TableHead className="w-44">토큰 발급일시</TableHead>
                    <TableHead className="w-44">토큰 폐기일시</TableHead>
                    <TableHead className="w-28">해시 앞자리</TableHead>
                    <TableHead className="w-16 text-center">상태</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {users.map((u) => (
                    <TableRow key={u.email}>
                      <TableCell className="font-medium">{u.email}</TableCell>
                      <TableCell className="text-xs text-muted-foreground font-mono">
                        {u.token_issued_at
                          ? new Date(u.token_issued_at).toLocaleString('ko-KR')
                          : '-'}
                      </TableCell>
                      <TableCell className="text-xs text-muted-foreground font-mono">
                        {u.token_revoked_at
                          ? new Date(u.token_revoked_at).toLocaleString('ko-KR')
                          : '-'}
                      </TableCell>
                      <TableCell className="font-mono text-xs">
                        {u.token_hash_prefix ?? '-'}
                      </TableCell>
                      <TableCell className="text-center">
                        {u.token_revoked_at ? (
                          <Badge variant="destructive">폐기</Badge>
                        ) : u.token_issued_at ? (
                          <Badge variant="success">활성</Badge>
                        ) : (
                          <Badge variant="secondary">없음</Badge>
                        )}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>

              {nextCursor && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => loadUsers(nextCursor)}
                  disabled={loading}
                >
                  더 보기
                </Button>
              )}
            </>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

// ── 전체 로그 탭 ──────────────────────────────────────────────
function AdminLogsTab() {
  const [from, setFrom] = useState(sevenDaysAgo());
  const [to, setTo] = useState(today());
  const [emailFilter, setEmailFilter] = useState('');
  const [limit, setLimit] = useState('2000');
  const [logs, setLogs] = useState<LogEntry[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [searched, setSearched] = useState(false);

  const handleSearch = useCallback(async () => {
    setError(null);
    setLoading(true);
    try {
      const data = await fetchAdminLogs({
        from: from || undefined,
        to: to || undefined,
        email: emailFilter || undefined,
        limit: parseInt(limit) || 2000,
      });
      setLogs(data);
      setSearched(true);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : '조회 실패');
    } finally {
      setLoading(false);
    }
  }, [from, to, emailFilter, limit]);

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader>
          <CardTitle className="text-base">조회 조건</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex flex-wrap gap-4 items-end">
            <div className="space-y-1.5">
              <Label>시작일</Label>
              <Input
                type="date"
                value={from}
                onChange={(e) => setFrom(e.target.value)}
                className="w-40"
              />
            </div>
            <div className="space-y-1.5">
              <Label>종료일</Label>
              <Input
                type="date"
                value={to}
                onChange={(e) => setTo(e.target.value)}
                className="w-40"
              />
            </div>
            <div className="space-y-1.5">
              <Label>이메일 필터</Label>
              <Input
                type="email"
                placeholder="user@company.com"
                value={emailFilter}
                onChange={(e) => setEmailFilter(e.target.value)}
                className="w-52"
              />
            </div>
            <div className="space-y-1.5">
              <Label>최대 건수</Label>
              <Input
                type="number"
                value={limit}
                onChange={(e) => setLimit(e.target.value)}
                min={1}
                max={10000}
                className="w-28"
              />
            </div>
            <Button onClick={handleSearch} disabled={loading} className="gap-2">
              <Search className="h-4 w-4" />
              {loading ? '조회 중...' : '조회'}
            </Button>
          </div>
        </CardContent>
      </Card>

      {error && (
        <Alert variant="destructive">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      {searched && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">
              결과{' '}
              <span className="text-muted-foreground font-normal text-sm">
                {logs.length.toLocaleString()}건
              </span>
            </CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            {logs.length === 0 ? (
              <div className="py-12 text-center text-muted-foreground text-sm">
                조회 결과가 없습니다.
              </div>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-44">시각</TableHead>
                    <TableHead>이메일</TableHead>
                    <TableHead className="w-20">메서드</TableHead>
                    <TableHead>경로</TableHead>
                    <TableHead className="w-20 text-center">상태</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {logs.map((log, i) => (
                    <TableRow key={i}>
                      <TableCell className="text-xs text-muted-foreground font-mono">
                        {new Date(log.timestamp).toLocaleString('ko-KR')}
                      </TableCell>
                      <TableCell className="text-sm">{log.email}</TableCell>
                      <TableCell>
                        <span className="font-mono text-xs font-semibold">{log.method}</span>
                      </TableCell>
                      <TableCell className="font-mono text-xs break-all">
                        {log.upstream_path}
                      </TableCell>
                      <TableCell className="text-center">
                        <Badge variant={statusVariant(log.status_code!)}>{log.status_code}</Badge>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
}

// ── 관리자 메인 페이지 ────────────────────────────────────────
export default function AdminPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">관리자</h1>
        <p className="text-muted-foreground text-sm mt-1">
          사용자/토큰 관리 및 전체 호출 로그 조회
        </p>
      </div>

      <AdminKeySection />

      <Tabs defaultValue="users">
        <TabsList>
          <TabsTrigger value="users" className="gap-2">
            <Users className="h-3.5 w-3.5" />
            사용자 / 토큰
          </TabsTrigger>
          <TabsTrigger value="logs" className="gap-2">
            <FileText className="h-3.5 w-3.5" />
            전체 로그
          </TabsTrigger>
        </TabsList>
        <TabsContent value="users" className="mt-4">
          <UsersTab />
        </TabsContent>
        <TabsContent value="logs" className="mt-4">
          <AdminLogsTab />
        </TabsContent>
      </Tabs>
    </div>
  );
}
