import Link from 'next/link';
import { requireAdmin } from '@/lib/auth/admin';
import { getSupabaseServerClient } from '@/lib/supabase/server';
import { MasterNames, type MasterName } from '@/components/admin/master-names';

export const dynamic = 'force-dynamic';

export default async function MasterNamesPage() {
  await requireAdmin();

  const supabase = await getSupabaseServerClient();
  const { data, error } = await supabase
    .from('master_names')
    .select('id, kind, name, rev')
    .eq('deleted', false)
    .order('name', { ascending: true });

  const items = (data ?? []) as MasterName[];

  return (
    <section>
      <Link className="back" href="/profile">Profile</Link>
      <h1 className="record-title">Shared names</h1>
      <p className="record-meta">
        The lists behind District, TSP and ZPM. Renaming updates the entries that already use the old name.
      </p>

      {error && (
        <p className="note error" role="alert">
          The lists could not be loaded. Check your connection, then reload this page.
        </p>
      )}

      <MasterNames items={items} />
    </section>
  );
}
