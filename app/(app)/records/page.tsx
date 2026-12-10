import Link from 'next/link';
import { requireAuditAccess } from '@/lib/auth/profile';
import { STAGE_CODES, stageDisplay } from '@/domain/audit/stages';
import { isIsoDate, parsePageParam, recordsHref, safeSearchTerm } from '@/lib/records/filter';
import { formatAuditDate, toRecordSummary } from '@/lib/records/record';
import { readRecordPage } from '@/lib/records/read';
import { DateFilters } from '@/components/records/date-filters';

export const dynamic = 'force-dynamic';

type SearchParams = { stage?: string; from?: string; to?: string; q?: string; page?: string };

const PAGE_SIZE = 25;

export default async function RecordsPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const { stage: rawStage, from, to, q: rawQuery, page: rawPage } = await searchParams;
  const stage = rawStage && rawStage.trim() ? rawStage.trim().toUpperCase() : undefined;
  const search = safeSearchTerm(rawQuery);
  const page = parsePageParam(rawPage);

  // The guard redirects; the rows are protected by RLS either way, so the two
  // reads do not wait for each other.
  const [, { data, error }] = await Promise.all([
    requireAuditAccess(),
    readRecordPage({
      stage,
      from: isIsoDate(from) ? from : undefined,
      to: isIsoDate(to) ? to : undefined,
      search,
      page,
      pageSize: PAGE_SIZE,
    }),
  ]);
  const rows = data ?? [];
  const hasMore = rows.length > PAGE_SIZE;
  const records = rows.slice(0, PAGE_SIZE).map(toRecordSummary);
  const filtered = Boolean(stage || isIsoDate(from) || isIsoDate(to) || search);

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
          {search ? ` matching “${search}”` : ''}
          {page > 0 ? ` · page ${page + 1}` : ''}
        </p>
      )}

      <form className="search" action="/records" method="get">
        {stage && <input type="hidden" name="stage" value={stage} />}
        {isIsoDate(from) && <input type="hidden" name="from" value={from} />}
        {isIsoDate(to) && <input type="hidden" name="to" value={to} />}
        <label className="sr-only" htmlFor="search-q">Search by INDUS ID or REF NO</label>
        <input
          id="search-q"
          name="q"
          defaultValue={search}
          placeholder="INDUS ID or REF NO"
          autoComplete="off"
          spellCheck={false}
        />
        <button className="ghost" type="submit">Search</button>
      </form>

      {error && (
        <p className="note error" role="alert">
          Saved entries could not be loaded. Check your connection, then reload this page.
        </p>
      )}

      <div className="chips" role="group" aria-label="Filter by stage">
        <Link className="chip" href={recordsHref({ from, to, q: search })} aria-current={!stage ? 'true' : undefined}>
          All stages
        </Link>
        {STAGE_CODES.map((code) => (
          <Link
            key={code}
            className="chip"
            href={recordsHref({ stage: code, from, to, q: search })}
            aria-current={stage === code ? 'true' : undefined}
          >
            {stageDisplay(code)}
          </Link>
        ))}
      </div>

      <DateFilters />
      {!error && records.length === 0 && (
        page > 0 ? (
          <p className="empty">
            No entries on this page.{' '}
            <Link href={recordsHref({ stage, from, to, q: search, page: page - 1 })}>
              Go to newer entries
            </Link>
            .
          </p>
        ) : (
          <p className="empty">
            {filtered
              ? 'No entries match these filters.'
              : 'No entries yet. Saved audits appear here.'}
          </p>
        )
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
            <Link href={recordsHref({ stage, from, to, q: search, page: page - 1 })}>Newer</Link>
          ) : (
            <span />
          )}
          {hasMore && <Link href={recordsHref({ stage, from, to, q: search, page: page + 1 })}>Older</Link>}
        </nav>
      )}
    </section>
  );
}
