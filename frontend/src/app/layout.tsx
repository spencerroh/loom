import type { Metadata } from 'next';
import './globals.css';
import NavBar from '@/components/NavBar';

export const metadata: Metadata = {
  title: 'Loom',
  description: '팀 내부 사내 시스템 API 중계 Proxy',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ko">
      <body>
        <NavBar />
        <main className="container mx-auto px-4 py-8 max-w-5xl">{children}</main>
      </body>
    </html>
  );
}
