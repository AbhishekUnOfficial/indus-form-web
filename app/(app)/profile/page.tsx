import Link from 'next/link';
import { requireProfile } from '@/lib/auth/profile';
import { SignOutButton } from '@/components/auth/sign-out-button';

export const dynamic = 'force-dynamic';

export default async function ProfilePage() {
  const profile = await requireProfile();

  return (
    <section>
      <h1 className="record-title">{profile.qeName || profile.employeeId}</h1>
      <p className="record-meta">
        <span>{profile.role === 'admin' ? 'Admin' : 'Engineer'}</span>
        {profile.homeLocation && <span>{profile.homeLocation}</span>}
      </p>

      <dl className="details">
        <div><dt>Employee ID</dt><dd>{profile.employeeId}</dd></div>
        <div><dt>Role</dt><dd>{profile.role === 'admin' ? 'Admin' : 'Engineer'}</dd></div>
        <div><dt>Home location</dt><dd>{profile.homeLocation || 'Not set'}</dd></div>
      </dl>

      {profile.mustChangePassword && (
        <p className="note warning" role="alert">
          Your password was reset by an Admin. Change it before you use the audit screens.
        </p>
      )}

      <div className="actions">
        <Link className="ghost" href="/change-password">Change password</Link>
        <Link className="ghost" href="/security-question">Password recovery</Link>
        {profile.role === 'admin' && <Link className="ghost" href="/users">User management</Link>}
        {profile.role === 'admin' && <Link className="ghost" href="/master-names">Shared names</Link>}
        <SignOutButton />
      </div>
    </section>
  );
}
