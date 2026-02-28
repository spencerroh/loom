'use client';

import { useState, useCallback, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Search } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { fetchMyLogs, tokenStorage, type LogEntry } from '@/lib/api';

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

export default function LogsPage() {
  const router = useRouter();

  useEffect(() => {
    if (!tokenStorage.get()) router.replace('/login');
  }, [router]);

  const [from, setFrom] = useState(sevenDaysAgo());
  const [to, setTo] = useState(today());
  const [limit, setLimit] = useState('200');
  const [logs, setLogs] = useState<LogEntry[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [searched, setSearched] = useState(false);

  const handleSearch = useCallback(async () => {
    setError(null);
    setLoading(true);
    try {
      const data = await fetchMyLogs({
        from: from || undefined,
        to: to || undefined,
        limit: parseInt(limit) || 200,
      });
      setLogs(data);
      setSearched(true);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : '조회 중 오류가 발생했습니다.');
      if (err && typeof err === 'object' && 'status' in err && (err as { status: number }).status === 401) {
        setError('로그인이 필요합니다. 토큰을 저장한 후 다시 시도하세요.');
      }
    } finally {
      setLoading(false);
    }
  }, [from, to, limit]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">내 호출 로그</h1>
        <p className="text-muted-foreground text-sm mt-1">
          본인의 API 호출 기록을 조회합니다.
        </p>
      </div>

      {/* 필터 */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">조회 조건</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex flex-wrap gap-4 items-end">
            <div className="space-y-1.5">
              <Label htmlFor="from">시작일</Label>
              <Input
                id="from"
                type="date"
                value={from}
                onChange={(e) => setFrom(e.target.value)}
                className="w-40"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="to">종료일</Label>
              <Input
                id="to"
                type="date"
                value={to}
                onChange={(e) => setTo(e.target.value)}
                className="w-40"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="limit">최대 건수</Label>
              <Input
                id="limit"
                type="number"
                value={limit}
                onChange={(e) => setLimit(e.target.value)}
                min={1}
                max={1000}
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

      {/* 결과 */}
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
                    <TableHead className="w-48">시각</TableHead>
                    <TableHead className="w-20">메서드</TableHead>
                    <TableHead>경로</TableHead>
                    <TableHead className="w-24 text-center">상태</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {logs.map((log, i) => (
                    <TableRow key={i}>
                      <TableCell className="text-xs text-muted-foreground font-mono">
                        {new Date(log.timestamp).toLocaleString('ko-KR')}
                      </TableCell>
                      <TableCell>
                        <span className="font-mono text-xs font-semibold">{log.method}</span>
                      </TableCell>
                      <TableCell className="font-mono text-xs break-all">
                        {log.upstream_path}
                      </TableCell>
                      <TableCell className="text-center">
                        <Badge variant={statusVariant(log.status_code)}>{log.status_code}</Badge>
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
