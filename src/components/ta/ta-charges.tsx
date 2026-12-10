'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { getSupabaseBrowserClient } from '@/lib/supabase/browser';
import {
  formatTaAmount,
  taChargeError,
  type TaCharge,
} from '@/domain/ta/ta';

type PushResult = { status?: string; rev?: number; charges?: unknown };

export function TaCharges({
  month,
  initialCharges,
  initialRev,
  rowsTotal,
  readOnly = false,
}: {
  month: string;
  initialCharges: TaCharge[];
  initialRev: number;
  rowsTotal: number;
  readOnly?: boolean;
}) {
  const router = useRouter();
  const [charges, setCharges] = useState<TaCharge[]>(initialCharges);
  const [rev, setRev] = useState(initialRev);
  const [reason, setReason] = useState('');
  const [cost, setCost] = useState('');
  const [dirty, setDirty] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const chargesTotal = charges.reduce((sum, charge) => sum + charge.cost, 0);

  function add(event: React.FormEvent) {
    event.preventDefault();
    setError('');
    setNotice('');
    const problem = taChargeError(reason, cost);
    if (problem) {
      setError(problem);
      return;
    }
    setCharges((current) => [
      ...current,
      { id: crypto.randomUUID(), reason: reason.trim(), cost: Number(cost.trim()) },
    ]);
    setReason('');
    setCost('');
    setDirty(true);
  }

  function remove(id: string) {
    setCharges((current) => current.filter((charge) => charge.id !== id));
    setDirty(true);
    setNotice('');
  }

  async function save() {
    setBusy(true);
    setError('');
    setNotice('');
    const { data, error: pushError } = await getSupabaseBrowserClient().rpc('ta_push_charges', {
      p_month: month,
      p_charges: charges.map(({ reason: text, cost: amount }) => ({ reason: text, cost: amount })),
      p_base_rev: rev,
    });
    setBusy(false);

    if (pushError) {
      setError(pushError.message);
      return;
    }

    const result = (data ?? {}) as PushResult;
    if (result.status === 'conflict') {
      setError('These charges were changed on another device. Reload to see the saved list, then add yours again.');
      return;
    }
    if (typeof result.rev === 'number') setRev(result.rev);
    setDirty(false);
    setNotice('Extra charges saved.');
    router.refresh();
  }

  return (
    <section className="ta-charges">
      <h2 className="section-title">Extra charges</h2>

      {charges.length > 0 ? (
        <ul className="list">
          {charges.map((charge) => (
            <li key={charge.id}>
              <div className="charge-row">
                <span>{charge.reason}</span>
                <span className="charge-amount">{formatTaAmount(charge.cost)}</span>
                <button className="ghost" type="button" onClick={() => remove(charge.id)} disabled={busy}>
                  Remove
                </button>
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <p className="empty">No extra charges this month.</p>
      )}

      <form className="charge-form" onSubmit={add} hidden={readOnly}>
        <div className="field">
          <label htmlFor="charge-reason">Reason</label>
          <input
            id="charge-reason"
            value={reason}
            onChange={(event) => setReason(event.target.value)}
            disabled={busy}
            maxLength={200}
          />
        </div>
        <div className="field">
          <label htmlFor="charge-cost">Cost</label>
          <input
            id="charge-cost"
            value={cost}
            onChange={(event) => setCost(event.target.value)}
            inputMode="numeric"
            disabled={busy}
          />
        </div>
        <button className="ghost" type="submit" disabled={busy}>Add charge</button>
      </form>

      <div className="ta-total">
        <span>Audit rows {formatTaAmount(rowsTotal)}</span>
        <span>Extra charges {formatTaAmount(chargesTotal)}</span>
        <strong>Total {formatTaAmount(rowsTotal + chargesTotal)}</strong>
      </div>

      <div className="actions">
        {readOnly ? (
          <span className="field-help">Extra charges are entered by the employee.</span>
        ) : (
          <>
            <button className="primary" type="button" onClick={save} disabled={busy || !dirty}>
              {busy ? 'Saving…' : 'Save extra charges'}
            </button>
            {dirty && <span className="field-help">Unsaved changes.</span>}
          </>
        )}
      </div>

      {notice && <p className="note" role="status">{notice}</p>}
      {error && <p className="note error" role="alert">{error}</p>}
    </section>
  );
}
