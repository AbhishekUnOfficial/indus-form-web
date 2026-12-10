import Link from 'next/link';
import type { ReactNode } from 'react';
import { requireProfile } from '@/lib/auth/profile';
import { AppNav } from '@/components/app-nav';

export const dynamic = 'force-dynamic';

export default async function AppLayout({ children }: { children: ReactNode }) {
  const profile = await requireProfile();

  return (
    <div className="shell">
      <header className="topbar">
        <Link className="app-id" href="/records">
          {/* eslint-disable-next-line @next/next/no-img-element -- the app icon is an SVG, which next/image will not optimise */}
          <img className="mark" src="/icons/icon.svg" alt="" width={28} height={28} />
          <span>Indus Form</span>
        </Link>
        <AppNav />
        <Link className="topbar-user" href="/profile">
          {profile.qeName || profile.employeeId}
        </Link>
      </header>
      <main className="content">{children}</main>
    </div>
  );
}
