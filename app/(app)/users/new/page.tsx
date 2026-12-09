import Link from 'next/link';
import { requireAdmin } from '@/lib/auth/admin';
import { CreateUserForm } from '@/components/admin/create-user-form';

export const dynamic = 'force-dynamic';

export default async function NewUserPage() {
  await requireAdmin();

  return (
    <section>
      <Link className="back" href="/users">User management</Link>
      <h1 className="record-title">New user</h1>
      <p className="record-meta">
        The account is created with a temporary password. The person signs in with their Employee ID.
      </p>
      <CreateUserForm />
    </section>
  );
}
