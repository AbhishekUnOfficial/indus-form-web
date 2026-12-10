import Link from 'next/link';
import { requireAuditAccess } from '@/lib/auth/profile';
import { stageDisplay } from '@/domain/audit/stages';
import { formatTaAmount } from '@/domain/ta/ta';
import { readEmployeeChoices, readTaStatement } from '@/lib/ta/read';
import { TaMonthPicker } from '@/components/ta/ta-month-picker';
import { TaEmployeePicker } from '@/components/ta/ta-employee-picker';
import { TaCharges } from '@/components/ta/ta-charges';

export const dynamic = 'force-dynamic';

export default async function TaPage({
  searchParams,
}: {
  searchParams: Promise<{ month?: string; employee?: string }>;
}) {
  const profile = await requireAuditAccess();
  const { month, employee } = await searchParams;
  const requested = profile.role === 'admin' && employee ? employee : profile.employeeId;

  const [statement, choices] = await Promise.all([
    readTaStatement(profile, { month, employeeId: requested }),
    profile.role === 'admin' ? readEmployeeChoices() : Promise.resolve([]),
  ]);

  const reportHref = `/ta/report?month=${statement.month}&employee=${encodeURIComponent(statement.employeeId)}`;

  return (
    <section>
      <div className="page-head">
        <h1>Travel allowance</h1>
        {!statement.error && (
          <p className="page-count">
            {statement.rows.length} {statement.rows.length === 1 ? 'visit' : 'visits'} ·{' '}
            {formatTaAmount(statement.rowsTotal)}
          </p>
        )}
      </div>

      <p className="record-meta">
        <span>{statement.displayName}</span>
        <span>First site of a day: 450 up to 99 km, 200 for each further 100 km. Every further site that day: 200.</span>
      </p>

      <div className="ta-controls">
        <TaMonthPicker month={statement.month} employeeId={statement.employeeId} />
        {profile.role === 'admin' && (
          <TaEmployeePicker
            choices={choices}
            employeeId={statement.employeeId}
            month={statement.month}
          />
        )}
        {!statement.error && (
          <Link className="ghost" href={reportHref}>Statement</Link>
        )}
      </div>

      {statement.error && (
        <p className="note error" role="alert">{statement.error}</p>
      )}

      {!statement.error && statement.rows.length === 0 && (
        <p className="empty">No audits saved in {statement.month}.</p>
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
                <td>
                  {row.siteName || row.siteId}
                  <span className="row-sub">{row.siteId}</span>
                </td>
                <td>{stageDisplay(row.stage)}</td>
                <td>{row.from && row.to ? `${row.from} – ${row.to}` : row.from || row.to || '—'}</td>
                <td>{row.km ?? '—'}</td>
                <td>{formatTaAmount(row.amount)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}

      {!statement.error && (
        <TaCharges
          month={statement.month}
          initialCharges={statement.charges}
          initialRev={statement.rev}
          rowsTotal={statement.rowsTotal}
          readOnly={!statement.canEditCharges}
        />
      )}

      <p className="actions">
        <Link className="ghost" href="/records">Saved entries</Link>
      </p>
    </section>
  );
}
