'use client';

import { useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { getSupabaseBrowserClient } from '@/lib/supabase/browser';
import { createOneOffClient } from '@/lib/supabase/one-off';
import { emailForEmployeeId } from '@/lib/auth/employee-email';

export function CreateUserForm() {
  const router = useRouter();
  const [employeeId, setEmployeeId] = useState('');
  const [qeName, setQeName] = useState('');
  const [homeLocation, setHomeLocation] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [created, setCreated] = useState('');

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError('');
    setCreated('');

    const id = employeeId.trim();
    if (!id) {
      setError('Enter the Employee ID.');
      return;
    }
    if (!qeName.trim()) {
      setError('Enter the QE name.');
      return;
    }
    if (password.length < 6) {
      setError('Use a temporary password with at least 6 characters.');
      return;
    }

    setBusy(true);
    try {
      const admin = getSupabaseBrowserClient();
      const { data: token, error: inviteError } = await admin.rpc('admin_create_invite', {
        p_employee_id: id,
      });
      if (inviteError) {
        setError(inviteError.message);
        return;
      }
      if (!token) {
        setError('The invite could not be created. Try again.');
        return;
      }

      // A separate client: signing up must not replace the Admin's session.
      const oneOff = createOneOffClient();
      const { error: signUpError } = await oneOff.auth.signUp({
        email: emailForEmployeeId(id),
        password,
        options: {
          data: {
            employee_id: id,
            qe_name: qeName.trim(),
            home_location: homeLocation.trim(),
            invite_token: String(token),
          },
        },
      });
      if (signUpError) {
        setError(signUpError.message);
        return;
      }

      setCreated(`${qeName.trim()} (${id}) can sign in with the temporary password.`);
      setEmployeeId('');
      setQeName('');
      setHomeLocation('');
      setPassword('');
      router.refresh();
    } catch {
      setError('No connection, or this browser blocked the request. Try again.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit}>
      <div className="field">
        <label htmlFor="new-employee-id">Employee ID</label>
        <input
          id="new-employee-id"
          value={employeeId}
          onChange={(event) => setEmployeeId(event.target.value)}
          autoCapitalize="characters"
          spellCheck={false}
          disabled={busy}
          required
        />
      </div>
      <div className="field">
        <label htmlFor="new-qe-name">QE name</label>
        <input
          id="new-qe-name"
          value={qeName}
          onChange={(event) => setQeName(event.target.value)}
          disabled={busy}
          required
        />
      </div>
      <div className="field">
        <label htmlFor="new-home-location">Home location</label>
        <input
          id="new-home-location"
          value={homeLocation}
          onChange={(event) => setHomeLocation(event.target.value)}
          disabled={busy}
        />
      </div>
      <div className="field">
        <label htmlFor="new-password">Temporary password</label>
        <input
          id="new-password"
          type="password"
          autoComplete="new-password"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          disabled={busy}
          required
        />
        <span className="field-help">At least 6 characters. Give it to them; they can change it after signing in.</span>
      </div>

      <button className="primary" type="submit" disabled={busy}>
        {busy ? 'Creating…' : 'Create account'}
      </button>

      {created && <p className="note" role="status">{created}</p>}
      {error && <p className="note error" role="alert">{error}</p>}
    </form>
  );
}
