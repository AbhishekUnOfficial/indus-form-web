import Link from 'next/link';
import { requireProfile } from '@/lib/auth/profile';
import { getSupabaseServerClient } from '@/lib/supabase/server';
import { SecurityQuestionForm } from '@/components/auth/security-question-form';

export const dynamic = 'force-dynamic';

export default async function SecurityQuestionPage() {
  const profile = await requireProfile();

  const supabase = await getSupabaseServerClient();
  const { data } = await supabase
    .from('profiles')
    .select('security_question')
    .eq('id', profile.id)
    .maybeSingle<{ security_question: string | null }>();

  return (
    <section>
      <Link className="back" href="/profile">Profile</Link>
      <h1 className="record-title">Password recovery</h1>
      <p className="record-meta">
        Set the question used on the sign-in screen when you forget your password.
      </p>
      <SecurityQuestionForm currentQuestion={data?.security_question ?? ''} />
    </section>
  );
}
