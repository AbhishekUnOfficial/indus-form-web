import { createBrowserClient } from '@supabase/ssr';
import { getPublicEnvironment } from '@/lib/env/public';

/**
 * A client that never keeps a session. An Admin needs it to sign a new
 * employee up without replacing their own login, which is exactly what the
 * Flutter app does.
 */
export function createOneOffClient() {
  const { supabaseUrl, supabasePublishableKey } = getPublicEnvironment();
  return createBrowserClient(supabaseUrl, supabasePublishableKey, {
    isSingleton: false,
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
  });
}
