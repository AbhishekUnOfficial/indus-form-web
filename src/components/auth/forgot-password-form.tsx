'use client';

import { useState, type FormEvent } from 'react';
import Link from 'next/link';
import { getSupabaseBrowserClient } from '@/lib/supabase/browser';

type Step = 'identify' | 'answer' | 'done';

export function ForgotPasswordForm() {
  const [step, setStep] = useState<Step>('identify');
  const [employeeId, setEmployeeId] = useState('');
  const [question, setQuestion] = useState('');
  const [answer, setAnswer] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function findQuestion(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError('');
    if (!employeeId.trim()) {
      setError('Enter your Employee ID.');
      return;
    }

    setBusy(true);
    try {
      const { data, error: questionError } = await getSupabaseBrowserClient().rpc(
        'get_security_question',
        { p_employee_id: employeeId.trim() },
      );
      if (questionError) {
        setError(questionError.message);
        return;
      }
      setQuestion(String(data ?? ''));
      setStep('answer');
    } catch {
      setError('No connection. Check your internet and try again.');
    } finally {
      setBusy(false);
    }
  }

  async function reset(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError('');

    if (!answer.trim()) {
      setError('Answer the security question.');
      return;
    }
    if (password.length < 6) {
      setError('Use a password with at least 6 characters.');
      return;
    }
    if (password !== confirm) {
      setError('The two passwords do not match.');
      return;
    }

    setBusy(true);
    try {
      const { error: resetError } = await getSupabaseBrowserClient().rpc(
        'reset_password_with_answer',
        {
          p_employee_id: employeeId.trim(),
          p_answer: answer.trim(),
          p_new_password: password,
        },
      );
      if (resetError) {
        setError(resetError.message);
        return;
      }
      setPassword('');
      setConfirm('');
      setAnswer('');
      setStep('done');
    } catch {
      setError('No connection. Check your internet and try again.');
    } finally {
      setBusy(false);
    }
  }

  if (step === 'done') {
    return (
      <section className="panel">
        <h1>Password changed</h1>
        <p className="note" role="status">
          Sign in with your Employee ID and the new password.
        </p>
        <p className="actions">
          <Link className="button-link" href="/login">Go to sign in</Link>
        </p>
      </section>
    );
  }

  return (
    <section className="panel">
      <h1>Reset password</h1>

      {step === 'identify' ? (
        <form onSubmit={findQuestion}>
          <div className="field">
            <label htmlFor="forgot-employee-id">Employee ID</label>
            <input
              id="forgot-employee-id"
              value={employeeId}
              onChange={(event) => setEmployeeId(event.target.value)}
              autoCapitalize="characters"
              spellCheck={false}
              disabled={busy}
              required
            />
          </div>
          <button className="primary" type="submit" disabled={busy}>
            {busy ? 'Checking…' : 'Continue'}
          </button>
        </form>
      ) : (
        <form onSubmit={reset}>
          <p className="field">
            <span className="field-label">Security question</span>
            <span>{question}</span>
          </p>
          <div className="field">
            <label htmlFor="forgot-answer">Answer</label>
            <input
              id="forgot-answer"
              value={answer}
              onChange={(event) => setAnswer(event.target.value)}
              disabled={busy}
              required
            />
          </div>
          <div className="field">
            <label htmlFor="forgot-password">New password</label>
            <input
              id="forgot-password"
              type="password"
              autoComplete="new-password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              disabled={busy}
              required
            />
          </div>
          <div className="field">
            <label htmlFor="forgot-confirm">Confirm new password</label>
            <input
              id="forgot-confirm"
              type="password"
              autoComplete="new-password"
              value={confirm}
              onChange={(event) => setConfirm(event.target.value)}
              disabled={busy}
              required
            />
          </div>
          <button className="primary" type="submit" disabled={busy}>
            {busy ? 'Saving…' : 'Set new password'}
          </button>
        </form>
      )}

      {error && <p className="note error" role="alert">{error}</p>}
      <p className="actions">
        <Link className="ghost" href="/login">Back to sign in</Link>
      </p>
    </section>
  );
}
