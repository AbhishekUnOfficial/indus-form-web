import 'server-only';
import { getSupabaseServerClient } from '@/lib/supabase/server';
import type { RecordListRow, RecordRow } from '@/lib/records/record';
import { isRecordId } from '@/lib/records/id';

export type RecordListInput = {
  stage?: string;
  from?: string;
  to?: string;
  search?: string;
  page: number;
  pageSize: number;
};

export type RecordWithRevision = RecordRow & {
  sync_key: string;
  server_rev: number;
};

export type RecordReadResult<T> = {
  data: T | null;
  error: boolean;
};

/**
 * Lists a bounded page of audit records under the caller's Supabase session.
 * RLS remains the authority for which rows the employee can see.
 * Only the columns the list prints are selected: the audit document itself is
 * read on the detail and report screens, not for every row of a page.
 * The extra row is intentional: callers use it to determine whether another
 * page exists without downloading the full result set.
 */
export async function readRecordPage(
  input: RecordListInput,
): Promise<RecordReadResult<RecordListRow[]>> {
  const supabase = await getSupabaseServerClient();
  let query = supabase
    .from('records')
    .select(
      'id, k_indus, k_ref, k_stage, k_date, site_name:doc->stage_details->>site_name',
    )
    .eq('deleted', false)
    .order('k_date', { ascending: false })
    .order('updated_at', { ascending: false })
    // Final tiebreak so two rows with the same date and revision cannot swap
    // places between pages.
    .order('id', { ascending: true })
    .range(input.page * input.pageSize, input.page * input.pageSize + input.pageSize);

  if (input.stage) query = query.eq('k_stage', input.stage);
  if (input.from) query = query.gte('k_date', input.from);
  if (input.to) query = query.lte('k_date', input.to);
  if (input.search) {
    query = query.or(`k_indus.ilike.%${input.search}%,k_ref.ilike.%${input.search}%`);
  }

  const { data, error } = await query;
  return { data: (data ?? []) as RecordListRow[], error: Boolean(error) };
}

/** Reads one live audit entry through the caller's RLS-scoped session. */
export async function readRecordById(id: string): Promise<RecordReadResult<RecordWithRevision>> {
  if (!isRecordId(id)) return { data: null, error: false };

  const supabase = await getSupabaseServerClient();
  const { data, error } = await supabase
    .from('records')
    .select('id, sync_key, server_rev, k_indus, k_ref, k_stage, k_date, doc, updated_at_ts')
    .eq('id', id)
    .eq('deleted', false)
    .maybeSingle<RecordWithRevision>();

  return { data, error: Boolean(error) };
}
