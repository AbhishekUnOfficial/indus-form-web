'use client';

import { useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { getSupabaseBrowserClient } from '@/lib/supabase/browser';
import { SECURITY_QUESTIONS } from '@/domain/auth/security-questions';

export function SecurityQuestionForm({ currentQuestion }: { currentQuestion: string }) {
  const router = useRouter();
  const [question, setQuestion] = useState('');
  const [answer, setAnswer] = useState('');
  const [currentPassword, setCurrentPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [saved, setSaved] = useState(false);


  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError('');
    setSaved(false);

    if (!question) {
      setError('Choose a security question.');
      return;
    }
    if (!answer.trim()) {
      setError('Enter the answer.');
      return;
    }
    if (!currentPassword) {
      setError('Enter your current password to confirm the change.');
      return;
    }

    setBusy(true);
    try {
      const { error: saveError } = await getSupabaseBrowserClient().rpc('set_security_question', {
        p_question: question,
        p_answer: answer.trim(),
        p_current_password: currentPassword,
      });
      if (saveError) {
        setError(saveError.message);
        return;
      }
      setAnswer('');
      setCurrentPassword('');
      setSaved(true);
      router.refresh();
    } catch {
      setError('No connection. Check your internet and try again.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit}>
      {currentQuestion ? (
        <p className="note" role="status">
          Current question: {currentQuestion}
        </p>
      ) : (
        <p className="note">
          You have no security question yet. Without one, only an Admin can reset your password.
        </p>
      )}

      <div className="field">
        <label htmlFor="question">Question</label>
        <select
          id="question"
          value={question}
          onChange={(event) => setQuestion(event.target.value)}
          disabled={busy}
        >
          <option value="">Choose a question</option>
          {SECURITY_QUESTIONS.map((text) => (
            <option key={text} value={text}>{text}</option>
          ))}
        </select>
      </div>
      <div className="field">
        <label htmlFor="answer">Answer</label>
        <input
          id="answer"
          value={answer}
          onChange={(event) => setAnswer(event.target.value)}
          disabled={busy}
          autoComplete="off"
        />
      </div>
      <div className="field">
        <label htmlFor="current-password">Current password</label>
        <input
          id="current-password"
          type="password"
          autoComplete="current-password"
          value={currentPassword}
          onChange={(event) => setCurrentPassword(event.target.value)}
          disabled={busy}
        />
      </div>

      <button className="primary" type="submit" disabled={busy}>
        {busy ? 'Saving…' : 'Save security question'}
      </button>

      {saved && <p className="note" role="status">Security question saved.</p>}
      {error && <p className="note error" role="alert">{error}</p>}
    </form>
  );
}
