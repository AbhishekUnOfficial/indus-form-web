'use client';

import { useEffect, useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { getSupabaseBrowserClient } from '@/lib/supabase/browser';
import { emailForEmployeeId } from '@/lib/auth/employee-email';

function readableAuthError(message: string): string {
  const normalized = message.toLowerCase();
  if (normalized.includes('invalid login credentials')) {
    return 'Employee ID or password is incorrect.';
  }
  if (normalized.includes('email not confirmed')) {
    return 'Ask an Admin to confirm your account.';
  }
  if (normalized.includes('network') || normalized.includes('fetch')) {
    return 'No connection. Check your internet and try again.';
  }
  return message;
}

export function LoginWorkspace({ notice }: { notice?: string }) {
  const router = useRouter();
  const [employeeId, setEmployeeId] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    let subscription: { unsubscribe: () => void } | undefined;
    try {
      const supabase = getSupabaseBrowserClient();
      subscription = supabase.auth.onAuthStateChange((event, session) => {
        if (event === 'SIGNED_IN' && session) router.replace('/records');
      }).data.subscription;
    } catch {
      setError('This app is not configured yet. Contact an Admin.');
    }
    return () => subscription?.unsubscribe();
  }, [router]);

  async function handleSignIn(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError('');

    const id = employeeId.trim();
    if (!id) {
      setError('Enter your Employee ID.');
      return;
    }
    if (!password) {
      setError('Enter your password.');
      return;
    }

    setSubmitting(true);
    try {
      const supabase = getSupabaseBrowserClient();
      const { data, error: signInError } = await supabase.auth.signInWithPassword({
        email: emailForEmployeeId(id),
        password,
      });

      if (signInError) {
        setError(readableAuthError(signInError.message));
        return;
      }
      if (!data.session) {
        setError('Sign-in did not return a session. Try again.');
        return;
      }

      setPassword('');
      router.replace('/records');
      router.refresh();
    } catch {
      setError('Could not sign in. Check your connection and try again.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="page">
      <section className="panel" aria-labelledby="sign-in-title">
        <header className="app-header">
          {/* eslint-disable-next-line @next/next/no-img-element -- the app icon is an SVG, which next/image will not optimise */}
          <img className="mark" src="/icons/icon.svg" alt="" width={32} height={32} />
          <div>
            <h1 id="sign-in-title">Indus Form</h1>
            <p className="app-purpose">Telecom site audits</p>
          </div>
        </header>
        {notice && <p className="note" role="status">{notice}</p>}
        <form onSubmit={handleSignIn}>
          <div className="field">
            <label htmlFor="employee-id">Employee ID</label>
            <input
              id="employee-id"
              name="employeeId"
              autoComplete="username"
              autoCapitalize="characters"
              spellCheck={false}
              value={employeeId}
              onChange={(event) => setEmployeeId(event.target.value)}
              disabled={submitting}
              required
            />
          </div>
          <div className="field">
            <label htmlFor="password">Password</label>
            <input
              id="password"
              name="password"
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              disabled={submitting}
              required
            />
          </div>
          <button className="primary" type="submit" disabled={submitting}>
            {submitting ? 'Signing in…' : 'Sign in'}
          </button>
        </form>
        <p className="auth-links">
          <Link href="/forgot">Forgot password?</Link>
        </p>
        {error && <p className="note error" role="alert">{error}</p>}
      </section>
    </main>
  );
}
