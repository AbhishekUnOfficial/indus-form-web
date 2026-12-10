const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

export function isIsoDate(value: string | undefined): value is string {
  return Boolean(value && ISO_DATE.test(value));
}

type FilterInput = {
  stage?: string;
  from?: string;
  to?: string;
  q?: string;
  page?: number;
};

export function recordsHref({ stage, from, to, q, page }: FilterInput): string {
  const params = new URLSearchParams();
  if (stage) params.set('stage', stage);
  if (isIsoDate(from)) params.set('from', from);
  if (isIsoDate(to)) params.set('to', to);
  if (q) params.set('q', q);
  if (page && page > 0) params.set('page', String(page));
  const query = params.toString();
  return query ? `/records?${query}` : '/records';
}

/** Strips the characters PostgREST treats as filter syntax. */
export function safeSearchTerm(value: string | undefined): string {
  return (value ?? '').replace(/[%,()*]/g, ' ').trim().slice(0, 40);
}

/** A page number from the URL: never negative, never NaN. */
export function parsePageParam(value: string | undefined): number {
  const parsed = Number.parseInt(value ?? '0', 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : 0;
}

