import Link from 'next/link';
import { requireAuditAccess } from '@/lib/auth/profile';
import { getSupabaseServerClient } from '@/lib/supabase/server';
import { stageDisplay } from '@/domain/audit/stages';
import {
  defaultTaMonth,
  formatTaAmount,
  taMonths,
  taRows,
  type RawRecord,
  type TaCharge,
  type TaRow,
} from '@/domain/ta/ta';
import { TaMonthPicker } from '@/components/ta/ta-month-picker';
import { TaCharges } from '@/components/ta/ta-charges';

export const dynamic = 'force-dynamic';

const MONTH = /^\d{4}-(0[1-9]|1[0-2])$/;

type RecordRow = { k_date: string | null; k_indus: string | null; k_stage: string | null; doc: unknown };

function withDate(row: RecordRow): RawRecord {
  const doc = row.doc && typeof row.doc === 'object' && !Array.isArray(row.doc) ? row.doc : {};
  return { ...(doc as RawRecord), audit_date: row.k_date ?? '' };
}

export default async function TaPage({
  searchParams,
}: {
  searchParams: Promise<{ month?: string }>;
}) {
  const profile = await requireAuditAccess();
  const { month: rawMonth } = await searchParams;
  const qeName = profile.qeName;

  const supabase = await getSupabaseServerClient();

  const { data: recent, error: recentError } = await supabase
    .from('records')
    .select('k_date, k_indus, k_stage, doc')
    .eq('deleted', false)
    .order('k_date', { ascending: false })
    .limit(500);

  const recentRecords = ((recent ?? []) as RecordRow[]).map(withDate);
  const months = taMonths(recentRecords, qeName);
  const month = rawMonth && MONTH.test(rawMonth) ? rawMonth : defaultTaMonth(months, new Date());

  const { data: monthData, error: monthError } = await supabase
    .from('records')
    .select('k_date, k_indus, k_stage, doc')
    .eq('deleted', false)
    .gte('k_date', `${month}-01`)
    .lte('k_date', `${month}-31`)
    .limit(1000);

  const rows: TaRow[] = taRows(((monthData ?? []) as RecordRow[]).map(withDate), {
    qeName,
    month,
  });
  const rowsTotal = rows.reduce((sum, row) => sum + row.amount, 0);

  const { data: chargeRow } = await supabase
    .from('ta_extra_charges')
    .select('charges, rev')
    .eq('month', month)
    .maybeSingle<{ charges: unknown; rev: number }>();

  const rawCharges = Array.isArray(chargeRow?.charges) ? (chargeRow?.charges as unknown[]) : [];
  const charges: TaCharge[] = rawCharges.flatMap((item, index) => {
    if (!item || typeof item !== 'object') return [];
    const charge = item as { id?: unknown; reason?: unknown; cost?: unknown };
    const cost = Number(charge.cost);
    if (!Number.isFinite(cost)) return [];
    return [{
      id: typeof charge.id === 'string' ? charge.id : `charge-${index}`,
      reason: String(charge.reason ?? ''),
      cost,
    }];
  });

  const error = recentError ?? monthError;

  return (
    <section>
      <div className="page-head">
        <h1>Travel allowance</h1>
        {!error && (
          <p className="page-count">
            {rows.length} {rows.length === 1 ? 'visit' : 'visits'} · {formatTaAmount(rowsTotal)}
          </p>
        )}
      </div>

      <p className="record-meta">
        <span>{qeName || profile.employeeId}</span>
        <span>First site of a day: 450 up to 99 km, 200 for each further 100 km. Every further site that day: 200.</span>
      </p>

      <TaMonthPicker month={month} />

      {error && (
        <p className="note error" role="alert">
          Travel allowance could not be loaded. Check your connection, then reload this page.
        </p>
      )}

      {!error && rows.length === 0 && (
        <p className="empty">No audits saved in {month}.</p>
      )}

      {rows.length > 0 && (
        <table className="report-table ta-table">
          <thead>
            <tr>
              <th scope="col">Date</th>
              <th scope="col">Site</th>
              <th scope="col">Stage</th>
              <th scope="col">In – out</th>
              <th scope="col">Km</th>
              <th scope="col">Amount</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row, index) => (
              <tr key={`${row.date}-${row.siteId}-${index}`}>
                <td>{row.date}</td>
                <td>
                  {row.siteName || row.siteId}
                  <span className="row-sub">{row.siteId}</span>
                </td>
                <td>{stageDisplay(row.stage)}</td>
                <td>{row.from && row.to ? `${row.from} – ${row.to}` : row.from || row.to || '—'}</td>
                <td>{row.km ?? '—'}</td>
                <td>{formatTaAmount(row.amount)}</td>              </tr>
            ))}
          </tbody>
        </table>
      )}

      <TaCharges
        month={month}
        initialCharges={charges}
        initialRev={chargeRow?.rev ?? 0}
        rowsTotal={rowsTotal}
      />

      <p className="actions">
        <Link className="ghost" href="/records">Saved entries</Link>
      </p>
    </section>
  );
}
