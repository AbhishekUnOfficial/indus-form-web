import Link from 'next/link';
import { notFound } from 'next/navigation';
import { requireAuditAccess } from '@/lib/auth/profile';
import { getSupabaseServerClient } from '@/lib/supabase/server';
import { stageDisplay } from '@/domain/audit/stages';
import {
  formatAuditDate,
  identityRows,
  recordTitle,
  toAuditRecord,
  type RecordRow,
} from '@/lib/records/record';
import { reportSections } from '@/lib/records/report';
import { PrintButton } from '@/components/records/print-button';

export const dynamic = 'force-dynamic';

export default async function ReportPage({ params }: { params: Promise<{ id: string }> }) {
  await requireAuditAccess();
  const { id } = await params;

  const supabase = await getSupabaseServerClient();
  const { data, error } = await supabase
    .from('records')
    .select('id, k_indus, k_ref, k_stage, k_date, doc, updated_at_ts')
    .eq('id', id)
    .eq('deleted', false)
    .maybeSingle<RecordRow>();

  if (error) {
    return (
      <section>
        <Link className="back" href="/records">Saved entries</Link>
        <p className="note error" role="alert">This report could not be loaded. Check your connection, then reload.</p>
      </section>
    );
  }
  if (!data) notFound();

  const record = toAuditRecord(data);
  const sections = reportSections(record);
  const identity = identityRows(record);

  return (
    <section className="report">
      <div className="actions no-print">
        <Link className="back" href={`/records/${record.id}`}>Audit entry</Link>
        <PrintButton />
      </div>

      <header className="report-head">
        <p className="report-app">Indus Form · site audit report</p>
        <h1>{recordTitle(record)}</h1>
        <p className="report-meta">
          {stageDisplay(record.stage)} · {formatAuditDate(record.auditDate)}
          {record.qeName ? ` · ${record.qeName}` : ''}
        </p>
      </header>

      <table className="report-table">
        <tbody>
          {identity.map((row) => (
            <tr key={row.label}>
              <th scope="row">{row.label}</th>
              <td>{row.value || 'Not set'}</td>
            </tr>
          ))}
        </tbody>
      </table>

      {sections.map((section) => (
        <section className="report-section" key={section.title}>
          <h2>{section.title}</h2>
          <table className="report-table">
            <tbody>
              {section.rows.map((row) => (
                <tr key={row.key}>
                  <th scope="row">{row.label}</th>
                  <td>
                    {row.entries ? (
                      <ol className="entries">
                        {row.entries.map((entry, index) => (
                          <li key={`${row.key}-${index}`}>{entry}</li>
                        ))}
                      </ol>
                    ) : (
                      row.value
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      ))}

      <footer className="report-foot">
        Report from Indus Form. The saved entry is the record of work; corrections belong in the entry itself.
      </footer>
    </section>
  );
}
