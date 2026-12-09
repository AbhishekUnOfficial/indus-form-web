import 'server-only';

/** Server-only secrets are read only in server modules, never client bundles. */
export function getServerEnvironment() {
  return {
    supabaseServiceRoleKey: process.env.SUPABASE_SERVICE_ROLE_KEY?.trim() || null,
  } as const;
}
