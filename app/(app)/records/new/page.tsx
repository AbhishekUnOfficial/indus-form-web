import { requireAuditAccess } from '@/lib/auth/profile';
import { EntryForm } from '@/components/records/entry-form';
import { STAGE_CODES } from '@/domain/audit/stages';

export const dynamic = 'force-dynamic';

export default async function NewRecordPage() {
  const profile = await requireAuditAccess();

  return (
    <EntryForm
      mode="create"
      employeeName={profile.qeName || profile.employeeId}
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
