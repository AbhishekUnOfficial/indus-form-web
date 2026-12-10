import 'server-only';
import { cache } from 'react';
import { redirect } from 'next/navigation';
import { getSupabaseServerClient } from '@/lib/supabase/server';

export type EmployeeProfile = {
  id: string;
  employeeId: string;
  qeName: string;
  homeLocation: string;
  role: 'admin' | 'engineer';
  mustChangePassword: boolean;
};

type ProfileRow = {
  id: string;
  employee_id: string;
  qe_name: string | null;
  home_location: string | null;
  role: string;
  must_change_password: boolean | null;
};

function toProfile(row: ProfileRow): EmployeeProfile {
  return {
    id: row.id,
    employeeId: row.employee_id,
    qeName: row.qe_name ?? '',
    homeLocation: row.home_location ?? '',
    role: row.role === 'admin' ? 'admin' : 'engineer',
    mustChangePassword: row.must_change_password === true,
  };
}

/**
 * The signed-in employee's profile, read through RLS by Auth user id.
 * React cache deduplicates this read within one server render/request only;
 * it does not persist profile data between requests or across employees.
 * Returns null when there is no session or no profile row.
 */
export const readProfile = cache(async (): Promise<EmployeeProfile | null> => {
  const supabase = await getSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;

  const { data } = await supabase
    .from('profiles')
    .select('id, employee_id, qe_name, home_location, role, must_change_password')
    .eq('id', user.id)
    .maybeSingle<ProfileRow>();

  return data ? toProfile(data) : null;
});

/** Any signed-in screen: redirects to /login when there is no profile. */
export async function requireProfile(): Promise<EmployeeProfile> {
  const profile = await readProfile();
  if (!profile) redirect('/login');
  return profile;
}

/**
 * Audit screens. A forced password change blocks them, as it does in the
 * Flutter app, until /change-password has run.
 */
export async function requireAuditAccess(): Promise<EmployeeProfile> {
  const profile = await requireProfile();
  if (profile.mustChangePassword) redirect('/change-password');
  return profile;
}
