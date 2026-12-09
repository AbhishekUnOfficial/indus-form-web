'use client';

import { useRouter, useSearchParams } from 'next/navigation';

function toIsoDate(date: Date): string {
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${date.getFullYear()}-${month}-${day}`;
}

/** Local calendar dates, because audit dates are entered in the field. */
function rangeDates(kind: 'today' | 'yesterday' | 'month'): { from: string; to: string } {
  const now = new Date();
  if (kind === 'today') {
    const today = toIsoDate(now);
    return { from: today, to: today };
  }
  if (kind === 'yesterday') {
    const yesterday = new Date(now);
    yesterday.setDate(now.getDate() - 1);
    const value = toIsoDate(yesterday);
    return { from: value, to: value };
  }
  const first = new Date(now.getFullYear(), now.getMonth(), 1);
  return { from: toIsoDate(first), to: toIsoDate(now) };
}

export function DateFilters() {
  const router = useRouter();
  const params = useSearchParams();
  const from = params.get('from') ?? '';
  const to = params.get('to') ?? '';

  function apply(kind: 'today' | 'yesterday' | 'month') {
    const range = rangeDates(kind);
    const next = new URLSearchParams(params.toString());
    next.set('from', range.from);
    next.set('to', range.to);
    router.push(`/records?${next.toString()}`);
  }

  function clear() {
    const next = new URLSearchParams(params.toString());
    next.delete('from');
    next.delete('to');
    router.push(next.size ? `/records?${next.toString()}` : '/records');
  }

  const filters: { kind: 'today' | 'yesterday' | 'month'; label: string }[] = [
    { kind: 'today', label: 'Today' },
    { kind: 'yesterday', label: 'Yesterday' },
    { kind: 'month', label: 'This month' },
  ];

  return (
    <div className="chips" role="group" aria-label="Filter by audit date">
      {filters.map(({ kind, label }) => {
        const range = rangeDates(kind);
        const active = from === range.from && to === range.to;
        return (
          <button
            key={kind}
            type="button"
            className="chip"
            aria-pressed={active}
            onClick={() => apply(kind)}
          >
            {label}
          </button>
        );
      })}
      {(from || to) && (
        <button type="button" className="chip chip-quiet" onClick={clear}>
          All dates
        </button>
      )}
    </div>
  );
}
