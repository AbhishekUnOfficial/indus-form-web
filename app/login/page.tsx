import { redirect } from 'next/navigation';
import { LoginWorkspace } from '@/components/auth/login-workspace';
import { readProfile } from '@/lib/auth/profile';

export const dynamic = 'force-dynamic';

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ changed?: string }>;
}) {
  if (await readProfile()) redirect('/records');
  const { changed } = await searchParams;
  return (
    <LoginWorkspace
      notice={changed === '1' ? 'Password changed. Sign in with your new password.' : undefined}
    />
  );
}
