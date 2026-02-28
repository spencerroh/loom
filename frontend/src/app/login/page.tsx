'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { LogIn } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { tokenStorage } from '@/lib/api';

export default function LoginPage() {
  const router = useRouter();
  const [token, setToken] = useState('');
  const [error, setError] = useState<string | null>(null);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const t = token.trim();
    if (!t) {
      setError('토큰을 입력해주세요.');
      return;
    }
    tokenStorage.set(t);
    router.push('/logs');
  }

  return (
    <div className="max-w-lg mx-auto">
      <div className="mb-6">
        <h1 className="text-2xl font-bold tracking-tight">로그인</h1>
        <p className="text-muted-foreground text-sm mt-1">
          발급받은 액세스 토큰으로 로그인합니다.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <LogIn className="h-5 w-5" />
            토큰 로그인
          </CardTitle>
          <CardDescription>
            토큰 발급 화면에서 발급받은 Loom 액세스 토큰을 입력하세요.
            <br />
            토큰은 브라우저에 저장되며 이후 API 호출에 자동으로 사용됩니다.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="token">액세스 토큰</Label>
              <Input
                id="token"
                type="password"
                placeholder="발급받은 토큰을 붙여넣으세요"
                value={token}
                onChange={(e) => setToken(e.target.value)}
                className="font-mono text-xs"
                autoFocus
              />
            </div>
            <Button type="submit" className="w-full">
              로그인
            </Button>
          </form>

          {error && (
            <Alert variant="destructive">
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
