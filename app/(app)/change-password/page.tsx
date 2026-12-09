import { requireProfile } from '@/lib/auth/profile';
import { ChangePasswordForm } from '@/components/auth/change-password-form';

export const dynamic = 'force-dynamic';

export default async function ChangePasswordPage() {
  const profile = await requireProfile();

  return (
    <section>
      <h1 className="record-title">Change password</h1>
      {profile.mustChangePassword ? (
        <p className="note warning" role="alert">
          An Admin reset your password. Choose a new one to open the audit screens.
        </p>
      ) : (
        <p className="record-meta">Choose a new password with at least 6 characters.</p>
      )}
      <ChangePasswordForm />
    </section>
  );
}
