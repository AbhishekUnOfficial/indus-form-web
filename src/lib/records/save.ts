import { getSupabaseBrowserClient } from '@/lib/supabase/browser';

export type PushResult =
  | { ok: true; id: string }
  | { ok: false; message: string; duplicate?: boolean };

type PushResponse = {
  accepted?: unknown;
  rejected?: unknown;
  conflicts?: unknown;
  rejections?: Record<string, string> | null;
};

function asStringArray(value: unknown): string[] {
  return Array.isArray(value) ? value.filter((item): item is string => typeof item === 'string') : [];
}

/**
 * Sends one record through the `push_records` RPC and reads its answer.
 * `base_rev` is the `server_rev` the form was opened at, which is how the
 * server refuses to overwrite a newer report written on another device.
 */
export async function pushRecord(input: {
  id?: string;
  syncKey: string;
  baseRev: number;
  doc: Record<string, unknown>;
  deleted?: boolean;
}): Promise<PushResult> {
  const item: Record<string, unknown> = {
    sync_key: input.syncKey,
    base_rev: input.baseRev,
    updated_at: Date.now(),
    deleted: input.deleted === true,
    doc: input.doc,
  };
  if (input.id) item.id = input.id;

  const supabase = getSupabaseBrowserClient();
  const { data, error } = await supabase.rpc('push_records', { payload: [item] });

  if (error) {
    return { ok: false, message: readablePushError(error.message) };
  }

  const response = (data ?? {}) as PushResponse;
  if (asStringArray(response.accepted).includes(input.syncKey)) {
    return { ok: true, id: input.id ?? '' };
  }

  const rejection = response.rejections?.[input.syncKey];
  if (rejection) return { ok: false, message: rejection };

  if (Array.isArray(response.conflicts) && response.conflicts.length > 0) {
    const isNew = input.baseRev === 0;
    return {
      ok: false,
      duplicate: isNew,
      message: isNew
        ? 'An entry with this INDUS ID, REF NO, stage and audit date already exists. Open it from Saved entries to work on that copy.'
        : 'This entry was changed on the server after you opened it. Open it again from Saved entries and reapply your changes.',
    };
  }

  return {
    ok: false,
    message: 'The server did not accept this entry. Reload Saved entries, then try again.',
  };
}

function readablePushError(message: string): string {
  const normalized = message.toLowerCase();
  if (normalized.includes('change your password')) {
    return 'Change your password before saving entries.';
  }
  if (normalized.includes('network') || normalized.includes('fetch')) {
    return 'No connection. Your work is kept on this device; try again when you are online.';
  }
  return message;
}
