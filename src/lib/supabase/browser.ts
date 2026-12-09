import { createBrowserClient } from '@supabase/ssr';
import { getPublicEnvironment } from '@/lib/env/public';

/** One browser Supabase client per page runtime. */
let browserClient: ReturnType<typeof createBrowserClient> | undefined;

export function getSupabaseBrowserClient() {
  if (browserClient) return browserClient;

  const { supabaseUrl, supabasePublishableKey } = getPublicEnvironment();
  browserClient = createBrowserClient(supabaseUrl, supabasePublishableKey);
  return browserClient;
}
