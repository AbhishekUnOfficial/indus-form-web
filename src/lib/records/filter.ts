const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

export function isIsoDate(value: string | undefined): value is string {
  return Boolean(value && ISO_DATE.test(value));
}

type FilterInput = {
  stage?: string;
  from?: string;
  to?: string;
};

export function recordsHref({ stage, from, to }: FilterInput): string {
  const params = new URLSearchParams();
  if (stage) params.set('stage', stage);
  if (isIsoDate(from)) params.set('from', from);
  if (isIsoDate(to)) params.set('to', to);
  const query = params.toString();
  return query ? `/records?${query}` : '/records';
}
