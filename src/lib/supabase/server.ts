import 'server-only';
import { cookies } from 'next/headers';
import { createServerClient } from '@supabase/ssr';
import { getPublicEnvironment } from '@/lib/env/public';

/**
 * Server Supabase client bound to the request cookies. RLS still applies: the
 * publishable key and the signed-in user's JWT are all it carries.
 */
export async function getSupabaseServerClient() {
  const cookieStore = await cookies();
  const { supabaseUrl, supabasePublishableKey } = getPublicEnvironment();

  return createServerClient(supabaseUrl, supabasePublishableKey, {
    cookies: {
      getAll: () => cookieStore.getAll(),
      setAll: (cookiesToSet) => {
        try {
          for (const { name, value, options } of cookiesToSet) {
            cookieStore.set(name, value, options);
          }
        } catch {
          // Called from a server component: the middleware already refreshed
          // the session, so a failed write here is harmless.
        }
      },
    },
  });
}
