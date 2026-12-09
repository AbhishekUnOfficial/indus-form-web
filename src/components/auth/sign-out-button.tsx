'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { getSupabaseBrowserClient } from '@/lib/supabase/browser';

export function SignOutButton() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function signOut() {
    setBusy(true);
    setError('');
    const { error: signOutError } = await getSupabaseBrowserClient().auth.signOut();
    if (signOutError) {
      setError('Could not sign out. Check your connection and try again.');
      setBusy(false);
      return;
    }
    router.replace('/login');
    router.refresh();
  }

  return (
    <div className="actions">
      <button className="ghost" type="button" onClick={signOut} disabled={busy}>
        {busy ? 'Signing out…' : 'Sign out'}
      </button>
      {error && <p className="note error" role="alert">{error}</p>}
    </div>
  );
}
