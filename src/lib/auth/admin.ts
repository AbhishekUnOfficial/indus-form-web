import 'server-only';
import { notFound } from 'next/navigation';
import { requireAuditAccess, type EmployeeProfile } from '@/lib/auth/profile';

/** Admin-only screens. A non-admin gets the 404, not a hint that it exists. */
export async function requireAdmin(): Promise<EmployeeProfile> {
  const profile = await requireAuditAccess();
  if (profile.role !== 'admin') notFound();
  return profile;
}
