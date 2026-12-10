'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

const LINKS = [
  { href: '/records', label: 'Saved entries' },
  { href: '/ta', label: 'Travel allowance' },
  { href: '/profile', label: 'Profile' },
];

export function AppNav() {
  const pathname = usePathname();

  return (
    <nav className="topbar-nav" aria-label="Sections">
      {LINKS.map(({ href, label }) => {
        const active = pathname === href || pathname.startsWith(`${href}/`);
        return (
          <Link key={href} href={href} aria-current={active ? 'page' : undefined}>
            {label}
          </Link>
        );
      })}
    </nav>
  );
}
