import 'server-only';
import { getSupabaseServerClient } from '@/lib/supabase/server';
import { EMPTY_LOOKUPS, type LookupLists } from '@/domain/master/lookups';

/**
 * The shared name lists (master_names). Readable by every signed-in employee;
 * writes stay behind the database functions.
 */
export async function readLookups(): Promise<LookupLists> {
  const supabase = await getSupabaseServerClient();
  const { data, error } = await supabase
    .from('master_names')
    .select('kind, name')
    .eq('deleted', false)
    .order('name', { ascending: true });

  if (error || !data) return EMPTY_LOOKUPS;

  const lists: LookupLists = { tsp: [], district: [], zpm: [] };
  for (const row of data as { kind: string; name: string }[]) {
    if (row.kind === 'tsp' || row.kind === 'district' || row.kind === 'zpm') {
      lists[row.kind].push(row.name);
    }
  }
  return lists;
}
