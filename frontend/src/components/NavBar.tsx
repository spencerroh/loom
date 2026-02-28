'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { cn } from '@/lib/utils';
import { tokenStorage } from '@/lib/api';
import { Button } from '@/components/ui/button';

const links = [
  { href: '/', label: '토큰 발급' },
  { href: '/logs', label: '내 로그' },
  { href: '/admin', label: '관리자' },
];

export default function NavBar() {
  const pathname = usePathname();
  const router = useRouter();
  const [isLoggedIn, setIsLoggedIn] = useState(false);

  // 경로가 바뀔 때마다 로그인 상태 재확인
  useEffect(() => {
    setIsLoggedIn(!!tokenStorage.get());
  }, [pathname]);

  function handleLogout() {
    tokenStorage.clear();
    setIsLoggedIn(false);
    router.push('/login');
  }

  return (
    <nav className="border-b bg-background">
      <div className="container mx-auto flex max-w-5xl items-center gap-6 px-4 py-3">
        <span className="font-semibold text-sm tracking-tight">Loom</span>

        <div className="flex flex-1 gap-4">
          {links.map(({ href, label }) => (
            <Link
              key={href}
              href={href}
              className={cn(
                'text-sm transition-colors hover:text-foreground',
                pathname === href ? 'text-foreground font-medium' : 'text-muted-foreground'
              )}
            >
              {label}
            </Link>
          ))}
        </div>

        {isLoggedIn && (
          <Button variant="outline" size="sm" onClick={handleLogout}>
            로그아웃
          </Button>
        )}
      </div>
    </nav>
  );
}
