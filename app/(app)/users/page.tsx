import Link from 'next/link';
import { requireAdmin } from '@/lib/auth/admin';
import { getSupabaseServerClient } from '@/lib/supabase/server';
import { UsersTable, type ManagedUser } from '@/components/admin/users-table';

export const dynamic = 'force-dynamic';

type ProfileRow = {
  id: string;
  employee_id: string;
  qe_name: string | null;
  home_location: string | null;
  role: string;
};

export default async function UsersPage() {
  const profile = await requireAdmin();

  const supabase = await getSupabaseServerClient();
  const { data, error } = await supabase
    .from('profiles')
    .select('id, employee_id, qe_name, home_location, role')
    .order('qe_name', { ascending: true });

  const users: ManagedUser[] = ((data ?? []) as ProfileRow[]).map((row) => ({
    id: row.id,
    employeeId: row.employee_id,
    qeName: row.qe_name ?? '',
    homeLocation: row.home_location ?? '',
    role: row.role === 'admin' ? 'admin' : 'engineer',
  }));

  return (
    <section>
      <Link className="back" href="/profile">Profile</Link>
      <div className="page-head">
        <h1>User management</h1>
        <Link className="button-link" href="/users/new">New user</Link>
      </div>

      {error && (
        <p className="note error" role="alert">
          Accounts could not be loaded. Check your connection, then reload this page.
        </p>
      )}

      {!error && users.length === 0 && <p className="empty">No accounts yet.</p>}

      {users.length > 0 && <UsersTable users={users} currentId={profile.id} />}
    </section>
  );
}
