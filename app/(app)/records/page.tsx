import Link from 'next/link';
import { requireAuditAccess } from '@/lib/auth/profile';
import { getSupabaseServerClient } from '@/lib/supabase/server';
import { STAGE_CODES, stageDisplay } from '@/domain/audit/stages';
import { isIsoDate, recordsHref } from '@/lib/records/filter';
import { formatAuditDate, toAuditRecord, type RecordRow } from '@/lib/records/record';
import { DateFilters } from '@/components/records/date-filters';

export const dynamic = 'force-dynamic';

type SearchParams = { stage?: string; from?: string; to?: string; page?: string };

const PAGE_SIZE = 100;

export default async function RecordsPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  await requireAuditAccess();
  const { stage: rawStage, from, to, page: rawPage } = await searchParams;
  const stage = rawStage && rawStage.trim() ? rawStage.trim().toUpperCase() : undefined;
  const page = Math.max(0, Number.parseInt(rawPage ?? '0', 10) || 0);

  const supabase = await getSupabaseServerClient();
  let query = supabase
    .from('records')
    .select('id, k_indus, k_ref, k_stage, k_date, doc, updated_at_ts')
    .eq('deleted', false)
    .order('k_date', { ascending: false })
    .order('updated_at', { ascending: false })
    .range(page * PAGE_SIZE, page * PAGE_SIZE + PAGE_SIZE);

  if (stage) query = query.eq('k_stage', stage);
  if (isIsoDate(from)) query = query.gte('k_date', from);
  if (isIsoDate(to)) query = query.lte('k_date', to);

  const { data, error } = await query;
  const rows = (data ?? []) as RecordRow[];
  const hasMore = rows.length > PAGE_SIZE;
  const records = rows.slice(0, PAGE_SIZE).map(toAuditRecord);
  const filtered = Boolean(stage || isIsoDate(from) || isIsoDate(to));

  return (
    <section>
      <div className="page-head">
        <h1>Saved entries</h1>
        <Link className="button-link" href="/records/new">New entry</Link>
      </div>

      {!error && (
        <p className="page-count">
          {records.length}
          {hasMore ? '+' : ''} {records.length === 1 ? 'entry' : 'entries'}
          {page > 0 ? ` · page ${page + 1}` : ''}
        </p>
      )}

      {error && (
        <p className="note error" role="alert">
          Saved entries could not be loaded. Check your connection, then reload this page.
        </p>
      )}

      <div className="chips" role="group" aria-label="Filter by stage">
        <Link className="chip" href={recordsHref({ from, to })} aria-current={!stage ? 'true' : undefined}>
          All stages
        </Link>
        {STAGE_CODES.map((code) => (
          <Link
            key={code}
            className="chip"
            href={recordsHref({ stage: code, from, to })}
            aria-current={stage === code ? 'true' : undefined}
          >
            {stageDisplay(code)}
          </Link>
        ))}
      </div>

      <DateFilters />
      {!error && records.length === 0 && (
        <p className="empty">
          {filtered
            ? 'No entries match these filters.'
            : 'No entries yet. Saved audits appear here.'}
        </p>
      )}

      {records.length > 0 && (
        <ul className="list">
          {records.map((record) => (
            <li key={record.id}>
              <Link className="row" href={`/records/${record.id}`}>
                <span className="row-main">
                  {record.siteName || record.indusId || 'Audit entry'}
                  <span className="row-sub">
                    {record.indusId}
                    {record.refNo ? ` · ${record.refNo}` : ''}
                  </span>
                </span>
                <span className="row-side">
                  <span className="row-stage">{stageDisplay(record.stage)}</span>
                  <time dateTime={record.auditDate}>{formatAuditDate(record.auditDate)}</time>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}

      {(page > 0 || hasMore) && (
        <nav className="pager" aria-label="More entries">
          {page > 0 ? (
            <Link href={recordsHref({ stage, from, to, page: page - 1 })}>Newer</Link>
          ) : (
            <span />
          )}
          {hasMore && <Link href={recordsHref({ stage, from, to, page: page + 1 })}>Older</Link>}
        </nav>
      )}
    </section>
  );
}
