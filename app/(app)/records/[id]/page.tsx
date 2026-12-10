import Link from 'next/link';
import { notFound } from 'next/navigation';
import { requireAuditAccess } from '@/lib/auth/profile';
import { stageDisplay } from '@/domain/audit/stages';
import {
  detailRows,
  formatAuditDate,
  identityRows,
  recordTitle,
  toAuditRecord,
} from '@/lib/records/record';
import { readRecordById } from '@/lib/records/read';
import { DeleteEntryButton } from '@/components/records/delete-entry-button';

export const dynamic = 'force-dynamic';

export default async function RecordPage({ params }: { params: Promise<{ id: string }> }) {
  await requireAuditAccess();
  const { id } = await params;

  const { data, error } = await readRecordById(id);

  if (error) {
    return (
      <section>
        <Link className="back" href="/records">Saved entries</Link>
        <p className="note error" role="alert">
          This entry could not be loaded. Check your connection, then reload.
        </p>
      </section>
    );
  }
  if (!data) notFound();

  const record = toAuditRecord(data);
  const rows = detailRows(record);
  const identity = identityRows(record).filter((row) => row.label !== 'Stage');

  return (
    <section>
      <Link className="back" href="/records">Saved entries</Link>
      <div className="detail-head">
        <h1 className="record-title">{recordTitle(record)}</h1>
        <div className="detail-actions">
          <Link className="ghost" href={`/records/${record.id}/report`}>Report</Link>
          <Link className="button-link" href={`/records/${record.id}/edit`}>Edit</Link>
        </div>
      </div>
      <p className="record-meta">
        <span className="row-stage">{stageDisplay(record.stage)}</span>
        <span>{formatAuditDate(record.auditDate)}</span>
        {record.qeName && <span>{record.qeName}</span>}
      </p>

      <dl className="details">
        {identity.map((row) => (
          <div key={row.label}>
            <dt>{row.label}</dt>
            <dd>{row.value || 'Not set'}</dd>
          </div>
        ))}
        {rows.map((row) => (
          <div key={row.label}>
            <dt>{row.label}</dt>
            <dd>
              {row.entries ? (
                <ol className="entries">
                  {row.entries.map((entry, index) => (
                    <li key={`${row.label}-${index}`}>{entry}</li>
                  ))}
                </ol>
              ) : (
                row.value
              )}
            </dd>
          </div>
        ))}
      </dl>

      <DeleteEntryButton
        id={record.id}
        syncKey={data.sync_key}
        baseRev={data.server_rev}
        doc={record.details}
        label={recordTitle(record)}
      />
    </section>
  );
}
