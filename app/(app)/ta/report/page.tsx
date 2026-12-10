import Link from 'next/link';
import { notFound } from 'next/navigation';
import type { ReactNode } from 'react';
import { requireAuditAccess } from '@/lib/auth/profile';
import { readTaStatement } from '@/lib/ta/read';
import { formatTaAmount } from '@/domain/ta/ta';
import { stageDisplay } from '@/domain/audit/stages';
import { PrintButton } from '@/components/records/print-button';

export const dynamic = 'force-dynamic';

function monthLabel(month: string): string {
  if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(month)) return month;
  return new Intl.DateTimeFormat('en-IN', {
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(new Date(`${month}-01T00:00:00Z`));
}

export default async function TaStatementPage({
  searchParams,
}: {
  searchParams: Promise<{ month?: string; employee?: string }>;
}) {
  const profile = await requireAuditAccess();
  const { month, employee } = await searchParams;
  const employeeId = employee?.trim() || profile.employeeId;

  const isSelf = employeeId.toUpperCase() === profile.employeeId.toUpperCase();
  if (!isSelf && profile.role !== 'admin') notFound();

  const statement = await readTaStatement(profile, { month, employeeId });
  const chargesTotal = statement.charges.reduce((sum, charge) => sum + charge.cost, 0);

  const head: ReactNode = (
    <>
      <div className="actions no-print">
        <Link
          className="back"
          href={`/ta?month=${statement.month}&employee=${encodeURIComponent(statement.employeeId)}`}
        >
          Travel allowance
        </Link>
        <PrintButton />
      </div>

      <header className="report-head">
        <p className="report-app">Indus Form · travel allowance statement</p>
        <h1>{statement.displayName}</h1>
        <p className="report-meta">
          {statement.employeeId} · {monthLabel(statement.month)}
        </p>
      </header>
    </>
  );

  // A failed read must not print a statement claiming zero.
  if (statement.error) {
    return (
      <section className="report">
        {head}
        <p className="note error" role="alert">{statement.error}</p>
      </section>
    );
  }

  return (
    <section className="report">
      {head}

      {statement.rows.length === 0 && (
        <p className="empty">No audits saved in {monthLabel(statement.month)}.</p>
      )}

      {statement.rows.length > 0 && (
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
            {statement.rows.map((row, index) => (
              <tr key={`${row.date}-${row.siteId}-${index}`}>
                <td>{row.date}</td>
                <td>{row.siteName || row.siteId}</td>
                <td>{stageDisplay(row.stage)}</td>
                <td>{row.from && row.to ? `${row.from} – ${row.to}` : row.from || row.to || '—'}</td>
                <td>{row.km ?? '—'}</td>
                <td>{formatTaAmount(row.amount)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}

      <section className="report-section">
        <h2>Extra charges</h2>
        {statement.charges.length > 0 ? (
          <table className="report-table">
            <tbody>
              {statement.charges.map((charge) => (
                <tr key={charge.id}>
                  <th scope="row">{charge.reason}</th>
                  <td>{formatTaAmount(charge.cost)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <p className="field-help">None.</p>
        )}
      </section>

      <div className="ta-total">
        <span>Audit rows {formatTaAmount(statement.rowsTotal)}</span>
        <span>Extra charges {formatTaAmount(chargesTotal)}</span>
        <strong>Total {formatTaAmount(statement.rowsTotal + chargesTotal)}</strong>
      </div>

      <div className="statement-sign">
        <span>Employee signature</span>
        <span>Approved by</span>
      </div>

      <footer className="report-foot">
        Amounts follow the travel allowance rules in force when this statement was produced: 450 for the
        first site of a day up to 99 km plus 200 for each further 100 km, and 200 for every further site that day.
      </footer>
    </section>
  );
}
