'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { getSupabaseBrowserClient } from '@/lib/supabase/browser';

export type ManagedUser = {
  id: string;
  employeeId: string;
  qeName: string;
  homeLocation: string;
  role: 'admin' | 'engineer';
};

export function UsersTable({ users, currentId }: { users: ManagedUser[]; currentId: string }) {
  return (
    <ul className="list">
      {users.map((user) => (
        <li key={user.id}>
          <details className="user-manage">
            <summary>
              <span className="row-main">
                {user.qeName || user.employeeId}
                <span className="row-sub">
                  {user.employeeId} · {user.role === 'admin' ? 'Admin' : 'Engineer'}
                </span>
              </span>
              <span className="ghost">Manage</span>
            </summary>
            <UserControls user={user} isSelf={user.id === currentId} />
          </details>
        </li>
      ))}
    </ul>
  );
}

function UserControls({ user, isSelf }: { user: ManagedUser; isSelf: boolean }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [role, setRole] = useState(user.role);
  const [employeeId, setEmployeeId] = useState(user.employeeId);
  const [qeName, setQeName] = useState(user.qeName);
  const [homeLocation, setHomeLocation] = useState(user.homeLocation);
  const [tempPassword, setTempPassword] = useState('');
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const detailsChanged =
    employeeId.trim() !== user.employeeId ||
    qeName.trim() !== user.qeName ||
    homeLocation.trim() !== user.homeLocation;

  async function saveDetails() {
    setError('');
    setNotice('');
    if (!employeeId.trim()) {
      setError('The Employee ID cannot be empty.');
      return;
    }
    if (!qeName.trim()) {
      setError('The QE name cannot be empty.');
      return;
    }
    setBusy(true);
    const { error: updateError } = await getSupabaseBrowserClient().rpc('admin_update_user', {
      p_target_employee_id: user.employeeId,
      p_employee_id: employeeId.trim(),
      p_qe_name: qeName.trim(),
      p_home_location: homeLocation.trim(),
    });
    setBusy(false);
    if (updateError) {
      setError(updateError.message);
      return;
    }
    setNotice(
      employeeId.trim() !== user.employeeId
        ? 'Saved. Their login ID changed, so they sign in with the new one from now on.'
        : 'Saved.',
    );
    startTransition(() => router.refresh());
  }

  async function saveRole() {
    setError('');
    setNotice('');
    setBusy(true);
    const { error: roleError } = await getSupabaseBrowserClient().rpc('set_user_role', {
      target_employee_id: user.employeeId,
      new_role: role,
    });
    setBusy(false);
    if (roleError) {
      setError(roleError.message);
      setRole(user.role);
      return;
    }
    setNotice(`Role set to ${role === 'admin' ? 'Admin' : 'Engineer'}.`);
    startTransition(() => router.refresh());
  }

  async function resetPassword() {
    setError('');
    setNotice('');
    if (tempPassword.length < 6) {
      setError('Use a temporary password with at least 6 characters.');
      return;
    }
    setBusy(true);
    const { error: resetError } = await getSupabaseBrowserClient().rpc('admin_reset_password', {
      p_target_employee_id: user.employeeId,
      p_temp_password: tempPassword,
    });
    setBusy(false);
    if (resetError) {
      setError(resetError.message);
      return;
    }
    setTempPassword('');
    setNotice('Temporary password set. They must choose a new one at next sign-in.');
  }

  async function deleteUser() {
    if (!window.confirm(`Delete ${user.qeName || user.employeeId}? Their saved entries are kept.`)) return;
    setError('');
    setNotice('');
    setBusy(true);
    const { error: deleteError } = await getSupabaseBrowserClient().rpc('admin_delete_user', {
      p_target_employee_id: user.employeeId,
    });
    setBusy(false);
    if (deleteError) {
      setError(deleteError.message);
      return;
    }
    startTransition(() => router.refresh());
  }

  return (
    <div className="user-controls">
      <div className="field">
        <span className="field-label">Details</span>
        <div className="detail-grid">
          <div className="field">
            <label htmlFor={`qe-${user.id}`}>QE name</label>
            <input
              id={`qe-${user.id}`}
              value={qeName}
              onChange={(event) => setQeName(event.target.value)}
              disabled={busy || pending}
            />
          </div>
          <div className="field">
            <label htmlFor={`emp-${user.id}`}>Employee ID</label>
            <input
              id={`emp-${user.id}`}
              value={employeeId}
              onChange={(event) => setEmployeeId(event.target.value)}
              autoCapitalize="characters"
              spellCheck={false}
              disabled={busy || pending}
            />
          </div>
          <div className="field">
            <label htmlFor={`home-${user.id}`}>Home location</label>
            <input
              id={`home-${user.id}`}
              value={homeLocation}
              onChange={(event) => setHomeLocation(event.target.value)}
              disabled={busy || pending}
            />
          </div>
        </div>
        <div className="inline-control">
          <button className="ghost" type="button" onClick={saveDetails} disabled={busy || pending || !detailsChanged}>
            Save details
          </button>
        </div>
        <span className="field-help">
          Changing the Employee ID changes their login. {isSelf ? 'Changing your own ID would sign you out.' : ''}
        </span>
      </div>

      <div className="field">
        <label htmlFor={`role-${user.id}`}>Role</label>
        <div className="inline-control">
          <select
            id={`role-${user.id}`}
            value={role}
            onChange={(event) => setRole(event.target.value as 'admin' | 'engineer')}
            disabled={busy || pending || isSelf}
          >
            <option value="engineer">Engineer</option>
            <option value="admin">Admin</option>
          </select>
          <button className="ghost" type="button" onClick={saveRole} disabled={busy || pending || isSelf || role === user.role}>
            Change role
          </button>
        </div>
        {isSelf && <span className="field-help">You cannot change your own role.</span>}
      </div>

      <div className="field">
        <label htmlFor={`temp-${user.id}`}>Temporary password</label>
        <div className="inline-control">
          <input
            id={`temp-${user.id}`}
            type="password"
            autoComplete="new-password"
            value={tempPassword}
            onChange={(event) => setTempPassword(event.target.value)}
            disabled={busy || pending}
          />
          <button className="ghost" type="button" onClick={resetPassword} disabled={busy || pending}>
            Reset password
          </button>
        </div>
        <span className="field-help">They must choose a new password when they next sign in.</span>
      </div>

      {!isSelf && (
        <div className="field">
          <button className="danger-button" type="button" onClick={deleteUser} disabled={busy || pending}>
            Delete account
          </button>
          <span className="field-help">Their saved entries are kept. This cannot be undone.</span>
        </div>
      )}

      {notice && <p className="note" role="status">{notice}</p>}
      {error && <p className="note error" role="alert">{error}</p>}
    </div>
  );
}
