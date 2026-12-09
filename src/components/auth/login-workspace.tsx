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
    return 'This account needs an administrator to check its Supabase confirmation settings.';
  }
  if (normalized.includes('network') || normalized.includes('fetch')) {
    return 'Unable to connect. Check your internet connection and try again.';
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
      setError('Supabase is not configured. Add the project URL and publishable key to the deployment environment.');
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
          setProfileError(
            'Your Supabase login succeeded, but your employee profile could not be loaded. Contact an Admin.',
          );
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
        setProfileError('Unable to load your employee profile. Check your connection and try again.');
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
        setError('Supabase did not return a signed-in session.');
        return;
      }

      setPassword('');
      setSession(data.session);
    } catch {
      setError('Unable to sign in right now. Check your connection and try again.');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleSignOut() {
    setError('');
    const { error: signOutError } = await getSupabaseBrowserClient().auth.signOut();
    if (signOutError) {
      setError('Could not sign out cleanly. Please retry while connected.');
      return;
    }
    setSession(null);
    setProfile(null);
  }

  if (loading) {
    return <main className="page-shell"><section className="loading-panel" role="status">Restoring your session…</section></main>;
  }

  if (session && profileLoading) {
    return <main className="page-shell"><section className="loading-panel" role="status">Verifying your employee profile…</section></main>;
  }

  if (session && profile) {
    return (
      <main className="page-shell">
        <section className="workspace-panel" aria-labelledby="workspace-title">
          <div className="workspace-topline">
            <div className="brand-mark" aria-hidden="true">I</div>
            <button className="text-button" type="button" onClick={handleSignOut}>Sign out</button>
          </div>
          <p className="eyebrow">SIGNED IN WORKSPACE</p>
          <h1 id="workspace-title">Welcome, {profile.qe_name || profile.employee_id}</h1>
          <p className="workspace-copy">Your employee identity has been verified by Supabase.</p>
          <dl className="profile-details">
            <div><dt>Employee ID</dt><dd>{profile.employee_id}</dd></div>
            <div><dt>Role</dt><dd>{profile.role === 'admin' ? 'Admin' : 'Engineer'}</dd></div>
            <div><dt>Home location</dt><dd>{profile.home_location || 'Not set'}</dd></div>
          </dl>
          {profile.must_change_password ? (
            <p className="warning-note" role="alert">
              Your password was reset by an Admin. You must change it before using the audit workspace.
              The password-change screen is a separate next step and is not bypassed here.
            </p>
          ) : (
            <p className="setup-note" role="status">
              Authentication is connected. Audit screens and data operations are not enabled yet.
            </p>
          )}
          {profileError && <p className="error-note" role="alert">{profileError}</p>}
          {error && <p className="error-note" role="alert">{error}</p>}
        </section>
      </main>
    );
  }

  return (
    <main className="page-shell">
      <section className="login-layout" aria-labelledby="page-title">
        <div className="brand-panel">
          <div className="brand-mark" aria-hidden="true">I</div>
          <p className="eyebrow">FIELD AUDIT WORKSPACE</p>
          <h1 id="page-title">Indus Form</h1>
          <p className="brand-copy">
            A focused workspace for telecom site audits, field records and reporting.
          </p>
          <div className="feature-list" aria-label="Application principles">
            <div><span className="feature-dot" /> One consistent audit workflow</div>
            <div><span className="feature-dot" /> Secure employee access</div>
            <div><span className="feature-dot" /> Controlled, change-driven sync</div>
          </div>
          <p className="brand-footnote">Built for the field. Designed to stay clear.</p>
        </div>
        <div className="form-panel">
          <div className="form-heading">
            <p className="eyebrow">WELCOME BACK</p>
            <h2>Sign in to continue</h2>
            <p>Use your employee credentials to access Indus Form.</p>
          </div>
          <form className="login-form" onSubmit={handleSignIn}>
            <label htmlFor="employee-id">Employee ID</label>
            <input
              id="employee-id"
              name="employeeId"
              autoComplete="username"
              placeholder="Enter employee ID"
              value={employeeId}
              onChange={(event) => setEmployeeId(event.target.value)}
              disabled={submitting}
              required
            />
            <label htmlFor="password">Password</label>
            <input
              id="password"
              name="password"
              type="password"
              autoComplete="current-password"
              placeholder="Enter password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              disabled={submitting}
              required
            />
            <button type="submit" disabled={submitting}>
              {submitting ? 'Signing in…' : 'Sign in'}
            </button>
          </form>
          {error && <p className="error-note" role="alert">{error}</p>}
          {profileError && <p className="error-note" role="alert">{profileError}</p>}
          <p className="setup-note">
            Sign-in uses your existing Indus Form Supabase account. No email address or OTP is required.
          </p>
          <div className="security-note">
            <span aria-hidden="true">◆</span>
            Your role and permissions are loaded from your protected employee profile.
          </div>
        </div>
      </section>
      <footer className="page-footer">INDUS FORM <span>·</span> PWA</footer>
    </main>
  );
}
