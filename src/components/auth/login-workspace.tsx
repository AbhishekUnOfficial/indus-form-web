'use client';

import { useEffect, useState, type FormEvent } from 'react';
import type { AuthChangeEvent, AuthError, Session } from '@supabase/supabase-js';
import { getSupabaseBrowserClient } from '@/lib/supabase/browser';
import { emailForEmployeeId } from '@/lib/auth/employee-email';

type EmployeeProfile = {
  id: string;
  employee_id: string;
  qe_name: string;
  home_location: string;
  role: 'admin' | 'engineer';
  security_question: string;
  must_change_password: boolean;
};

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

export function LoginWorkspace() {
  const [employeeId, setEmployeeId] = useState('');
  const [password, setPassword] = useState('');
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<EmployeeProfile | null>(null);
  const [profileLoading, setProfileLoading] = useState(false);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [profileError, setProfileError] = useState('');

  useEffect(() => {
    let active = true;
    let unsubscribe = () => {};
    let supabase: ReturnType<typeof getSupabaseBrowserClient> | null = null;
    try {
      supabase = getSupabaseBrowserClient();
    } catch {
      setError('This app is not configured yet. Contact an Admin.');
      setLoading(false);
      return () => { active = false; };
    }

    void supabase.auth.getSession()
      .then(({ data, error: sessionError }: { data: { session: Session | null }; error: AuthError | null }) => {
        if (!active) return;
        if (sessionError) setError('Could not restore your sign-in session.');
        setSession(data.session);
        setLoading(false);
      })
      .catch(() => {
        if (!active) return;
        setError('Could not restore your sign-in session.');
        setLoading(false);
      });

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event: AuthChangeEvent, nextSession) => {
      if (active) setSession(nextSession);
    });
    unsubscribe = () => subscription.unsubscribe();

    return () => {
      active = false;
      unsubscribe();
    };
  }, []);

  useEffect(() => {
    if (!session) {
      setProfile(null);
      setProfileLoading(false);
      return;
    }

    let active = true;
    setProfileLoading(true);
    const supabase = getSupabaseBrowserClient();

    // PostgREST builders are PromiseLike, so wrap to get catch().
    void Promise.resolve(
      supabase
        .from('profiles')
        .select('id, employee_id, qe_name, home_location, role, security_question, must_change_password')
        .eq('id', session.user.id)
        .maybeSingle(),
    )
      .then(async ({ data, error: queryError }) => {
        if (!active) return;
        if (queryError || !data) {
          setProfile(null);
          setProfileError('Signed in, but your employee profile is missing. Ask an Admin to check it.');
          setProfileLoading(false);
          await supabase.auth.signOut();
          return;
        }

        const role = data.role === 'admin' ? 'admin' : 'engineer';
        setProfile({
          id: data.id,
          employee_id: data.employee_id,
          qe_name: data.qe_name ?? '',
          home_location: data.home_location ?? '',
          role,
          security_question: data.security_question ?? '',
          must_change_password: data.must_change_password === true,
        });
        setProfileError('');
        setProfileLoading(false);
      })
      .catch(async () => {
        if (!active) return;
        setProfile(null);
        setProfileError('Could not load your profile. Check your connection and try again.');
        setProfileLoading(false);
        await supabase.auth.signOut();
      });

    return () => {
      active = false;
    };
  }, [session]);

  async function handleSignIn(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError('');
    setProfileError('');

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
      setSession(data.session);
    } catch {
      setError('Could not sign in. Check your connection and try again.');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleSignOut() {
    setError('');
    const { error: signOutError } = await getSupabaseBrowserClient().auth.signOut();
    if (signOutError) {
      setError('Could not sign out. Check your connection and try again.');
      return;
    }
    setSession(null);
    setProfile(null);
  }

  /* eslint-disable-next-line @next/next/no-img-element -- the app icon is an SVG, which next/image will not optimise */
  const mark = <img className="mark" src="/icons/icon.svg" alt="" width={32} height={32} />;

  if (loading) {
    return (
      <main className="page">
        <section className="panel" role="status">Restoring your session.</section>
      </main>
    );
  }

  if (session && profileLoading) {
    return (
      <main className="page">
        <section className="panel" role="status">Loading your profile.</section>
      </main>
    );
  }

  if (session && profile) {
    return (
      <main className="page">
        <section className="panel" aria-labelledby="workspace-title">
          <div className="topline">
            <div className="app-id">{mark}<span>Indus Form</span></div>
            <button className="ghost" type="button" onClick={handleSignOut}>Sign out</button>
          </div>
          <h1 className="workspace-title" id="workspace-title">
            {profile.qe_name || profile.employee_id}
          </h1>
          <dl className="details">
            <div><dt>Employee ID</dt><dd>{profile.employee_id}</dd></div>
            <div><dt>Role</dt><dd>{profile.role === 'admin' ? 'Admin' : 'Engineer'}</dd></div>
            <div><dt>Home location</dt><dd>{profile.home_location || 'Not set'}</dd></div>
          </dl>
          {profile.must_change_password && (
            <p className="note warning" role="alert">
              Your password was reset by an Admin. Change it before you use the audit screens.
            </p>
          )}
          <p className="note">Audit screens are not available in this build yet.</p>
          {profileError && <p className="note error" role="alert">{profileError}</p>}
          {error && <p className="note error" role="alert">{error}</p>}
        </section>
      </main>
    );
  }

  return (
    <main className="page">
      <section className="panel" aria-labelledby="sign-in-title">
        <header className="app-header">
          {mark}
          <div>
            <h1 id="sign-in-title">Indus Form</h1>
            <p className="app-purpose">Telecom site audits</p>
          </div>
        </header>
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
        {error && <p className="note error" role="alert">{error}</p>}
        {profileError && <p className="note error" role="alert">{profileError}</p>}
      </section>
    </main>
  );
}
