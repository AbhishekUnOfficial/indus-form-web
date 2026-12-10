'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { pushRecord } from '@/lib/records/save';

export function DeleteEntryButton({
  id,
  syncKey,
  baseRev,
  doc,
  label,
}: {
  id: string;
  syncKey: string;
  baseRev: number;
  doc: Record<string, unknown>;
  label: string;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function remove() {
    if (!window.confirm(`Delete the entry for ${label}? An Admin can still see that it existed.`)) return;
    setBusy(true);
    setError('');
    const result = await pushRecord({ id, syncKey, baseRev, doc, deleted: true });
    if (!result.ok) {
      setError(result.message);
      setBusy(false);
      return;
    }
    router.replace('/records');
    router.refresh();
  }

  return (
    <div className="actions">
      <button className="danger-button" type="button" onClick={remove} disabled={busy}>
        {busy ? 'Deleting…' : 'Delete entry'}
      </button>
      {error && <p className="note error" role="alert">{error}</p>}
    </div>
  );
}
