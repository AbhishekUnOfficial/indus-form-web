import Link from 'next/link';
import { notFound } from 'next/navigation';
import { requireAuditAccess } from '@/lib/auth/profile';
import { getSupabaseServerClient } from '@/lib/supabase/server';
import { EntryForm } from '@/components/records/entry-form';
import { toAuditRecord, type RecordRow } from '@/lib/records/record';
import { readLookups } from '@/lib/master/names';

export const dynamic = 'force-dynamic';

type EditRow = RecordRow & { sync_key: string; server_rev: number };

export default async function EditRecordPage({ params }: { params: Promise<{ id: string }> }) {
  const profile = await requireAuditAccess();
  const { id } = await params;

  const supabase = await getSupabaseServerClient();
  const { data, error } = await supabase
    .from('records')
    .select('id, sync_key, server_rev, k_indus, k_ref, k_stage, k_date, doc, updated_at_ts')
    .eq('id', id)
    .eq('deleted', false)
    .maybeSingle<EditRow>();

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
  const lookups = await readLookups();
  const values: Record<string, string> = {};
  for (const [key, raw] of Object.entries(record.details)) {
    if (Array.isArray(raw)) values[key] = raw.join('\n');
    else if (raw == null) continue;
    else values[key] = typeof raw === 'string' ? raw : String(raw);
  }

  return (
    <EntryForm
      mode="edit"
      employeeName={profile.qeName || profile.employeeId}
      lookups={lookups}
      initial={{
        stage: record.stage,
        indusId: record.indusId,
        refNo: record.refNo,
        auditDate: record.auditDate,
        values,
        qeName: record.qeName,
      }}
      record={{
        id: data.id,
        syncKey: data.sync_key,
        baseRev: data.server_rev,
        details: record.details,
      }}
    />
  );
}
