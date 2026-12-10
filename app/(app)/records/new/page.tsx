import { requireAuditAccess } from '@/lib/auth/profile';
import { EntryForm } from '@/components/records/entry-form';
import { STAGE_CODES } from '@/domain/audit/stages';
import { readLookups } from '@/lib/master/names';

export const dynamic = 'force-dynamic';

export default async function NewRecordPage() {
  const profile = await requireAuditAccess();
  const lookups = await readLookups();

  return (
    <EntryForm
      mode="create"
      employeeName={profile.qeName || profile.employeeId}
      lookups={lookups}
      initial={{
        stage: STAGE_CODES[0],
        indusId: '',
        refNo: '',
        auditDate: '',
        values: {},
        qeName: profile.qeName,
      }}
    />
  );
}
