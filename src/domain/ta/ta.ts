/**
 * Travel allowance rules, ported from `app/lib/ta.dart` so both apps pay the
 * same amount for the same visits. The Flutter page read some values from the
 * document root and some from `stage_details`; here every lookup prefers
 * `stage_details` (where this app writes them) and falls back to the root.
 */

export const TA_EXTRA_SITE_AMOUNT = 200;
export const TA_EXTRA_REASON_MAX = 200;
export const TA_EXTRA_COST_MAX = 10_000_000;

export type RawRecord = Record<string, unknown>;

export type TaRow = {
  siteId: string;
  siteName: string;
  siteLocation: string;
  date: string;
  stage: string;
  from: string;
  to: string;
  km: number | null;
  amount: number;
};

export type TaCharge = { id: string; reason: string; cost: number };

const text = (value: unknown): string => (value == null ? '' : String(value).trim());

const detailsOf = (record: RawRecord): Record<string, unknown> => {
  const details = record.stage_details;
  return details && typeof details === 'object' && !Array.isArray(details)
    ? (details as Record<string, unknown>)
    : {};
};

/** stage_details first, then the document root. */
function value(record: RawRecord, key: string): string {
  const details = text(detailsOf(record)[key]);
  return details || text(record[key]);
}

/** First site of a day: 450 up to 99 km, then 200 for each further 100 km. */
export function taBaseAmount(km: number | null | undefined): number {
  const d = km == null || !Number.isFinite(km) || km < 0 ? 0 : km;
  return 450 + Math.floor(d / 100) * TA_EXTRA_SITE_AMOUNT;
}

/** Indian digit grouping: 1234500 -> "12,34,500". */
export function formatTaAmount(amount: number): string {
  const sign = amount < 0 ? '-' : '';
  const digits = Math.abs(Math.trunc(amount)).toString();
  if (digits.length <= 3) return `${sign}${digits}`;
  const last3 = digits.slice(-3);
  let rest = digits.slice(0, -3);
  const parts: string[] = [];
  while (rest.length > 2) {
    parts.unshift(rest.slice(-2));
    rest = rest.slice(0, -2);
  }
  if (rest) parts.unshift(rest);
  return `${sign}${parts.join(',')},${last3}`;
}

export function taMonth(record: RawRecord): string {
  const day = value(record, 'audit_date');
  return day.length >= 7 ? day.slice(0, 7) : '';
}

function minutes(value: string): number | null {
  const match = /^(\d{1,2}):(\d{2})$/.exec(value.trim());
  if (!match) return null;
  const h = Number(match[1]);
  const m = Number(match[2]);
  if (!Number.isFinite(h) || !Number.isFinite(m) || h > 23 || m > 59) return null;
  return h * 60 + m;
}

function distance(record: RawRecord): number | null {
  const raw = value(record, 'distance_travelled').replace(/[^0-9.]/g, '');
  const parsed = Number.parseFloat(raw);
  return Number.isFinite(parsed) ? parsed : null;
}

const sameText = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();

const qeOf = (record: RawRecord): string => value(record, 'qe_name');

type Visit = {
  day: string;
  siteId: string;
  siteName: string;
  siteLocation: string;
  stages: string[];
  from: string;
  to: string;
  checkIn: number | null;
  checkOut: number | null;
  distance: number | null;
};

/** Every audit month for one QE, newest first. */
export function taMonths(records: Iterable<RawRecord>, qeName: string): string[] {
  const months = new Set<string>();
  for (const record of records) {
    if (!sameText(qeOf(record), qeName)) continue;
    const month = taMonth(record);
    if (month) months.add(month);
  }
  return [...months].sort((a, b) => b.localeCompare(a));
}

export function defaultTaMonth(months: string[], now = new Date()): string {
  const current = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
  if (months.includes(current)) return current;
  const newest = [...months].sort().at(-1);
  return newest ?? current;
}

/**
 * One row per site per day: the first site of the day carries the distance
 * slab, every further site that day is a flat 200. Two stages at one site on
 * one day are one visit.
 */
export function taRows(
  records: Iterable<RawRecord>,
  { qeName, month }: { qeName: string; month: string },
): TaRow[] {
  const visits = new Map<string, Visit>();

  for (const record of records) {
    if (!sameText(qeOf(record), qeName)) continue;
    const day = value(record, 'audit_date');
    if (day.length < 7 || day.slice(0, 7) !== month) continue;

    const siteKey = value(record, 'indus_id').toUpperCase();
    const key = `${siteKey}|${day}`;
    const from = value(record, 'check_in_time');
    const to = value(record, 'check_out_time');
    const checkIn = minutes(from);
    const checkOut = minutes(to);
    const stage = text(record.stage);
    const km = distance(record);
    const existing = visits.get(key);

    if (!existing) {
      visits.set(key, {
        day,
        siteId: value(record, 'indus_id'),
        siteName: value(record, 'site_name'),
        siteLocation: value(record, 'site_location'),
        stages: stage ? [stage] : [],
        from,
        to,
        checkIn,
        checkOut,
        distance: km,
      });
      continue;
    }

    if (checkIn != null && (existing.checkIn == null || checkIn < existing.checkIn)) {
      existing.checkIn = checkIn;
      existing.from = from;
      existing.distance = km ?? existing.distance;
    }
    if (checkOut != null && (existing.checkOut == null || checkOut > existing.checkOut)) {
      existing.checkOut = checkOut;
      existing.to = to;
    }
    if (stage && !existing.stages.includes(stage)) existing.stages.push(stage);
    existing.distance ??= km;
    if (!existing.siteName) existing.siteName = value(record, 'site_name');
    if (!existing.siteLocation) existing.siteLocation = value(record, 'site_location');
  }

  const ordered = [...visits.values()].sort((a, b) => {
    const byDay = a.day.localeCompare(b.day);
    if (byDay !== 0) return byDay;
    const byTime = (a.checkIn ?? 0) - (b.checkIn ?? 0);
    if (byTime !== 0) return byTime;
    return a.siteName.toLowerCase().localeCompare(b.siteName.toLowerCase());
  });

  let currentDay: string | null = null;
  return ordered.map((visit) => {
    const firstOfDay = visit.day !== currentDay;
    if (firstOfDay) currentDay = visit.day;
    return {
      siteId: visit.siteId,
      siteName: visit.siteName,
      siteLocation: visit.siteLocation,
      date: visit.day,
      stage: visit.stages.join('+'),
      from: visit.from,
      to: visit.to,
      km: visit.distance,
      amount: firstOfDay ? taBaseAmount(visit.distance) : TA_EXTRA_SITE_AMOUNT,
    };
  });
}

export function taTotal(rows: TaRow[], charges: TaCharge[]): number {
  return (
    rows.reduce((sum, row) => sum + row.amount, 0) +
    charges.reduce((sum, charge) => sum + charge.cost, 0)
  );
}

/** Validates one extra charge the way `ta_push_charges` does. */
export function taChargeError(reason: string, cost: string): string | null {
  const text = reason.trim();
  if (!text) return 'Enter a reason.';
  if (text.length > TA_EXTRA_REASON_MAX) return `Use ${TA_EXTRA_REASON_MAX} characters or fewer.`;
  const value = Number(cost.trim());
  if (!Number.isInteger(value) || value <= 0) return 'Enter a positive whole-number cost.';
  if (value > TA_EXTRA_COST_MAX) return 'Cost must be 1,00,00,000 or less.';
  return null;
}
