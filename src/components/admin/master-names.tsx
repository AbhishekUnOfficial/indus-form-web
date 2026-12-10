'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { getSupabaseBrowserClient } from '@/lib/supabase/browser';

export type MasterName = { id: string; kind: 'tsp' | 'district' | 'zpm'; name: string; rev: number };

const KINDS: { kind: MasterName['kind']; title: string; hint: string }[] = [
  { kind: 'district', title: 'Districts', hint: 'Used by the District field.' },
  { kind: 'tsp', title: 'TSP and partners', hint: 'Used by TSP name, partner name and tower erection partner name.' },
  { kind: 'zpm', title: 'ZPM names', hint: 'Used by the ZPM name field.' },
];

export function MasterNames({ items }: { items: MasterName[] }) {
  return (
    <div className="master-lists">
      {KINDS.map(({ kind, title, hint }) => (
        <MasterList key={kind} kind={kind} title={title} hint={hint} items={items.filter((item) => item.kind === kind)} />
      ))}
    </div>
  );
}

function MasterList({
  kind,
  title,
  hint,
  items,
}: {
  kind: MasterName['kind'];
  title: string;
  hint: string;
  items: MasterName[];
}) {
  const router = useRouter();
  const [newName, setNewName] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function add(event: React.FormEvent) {
    event.preventDefault();
    setError('');
    if (!newName.trim()) return;
    setBusy(true);
    const { error: addError } = await getSupabaseBrowserClient().rpc('master_add_many', {
      p_items: [{ kind, name: newName.trim() }],
    });
    setBusy(false);
    if (addError) {
      setError(addError.message);
      return;
    }
    setNewName('');
    router.refresh();
  }

  return (
    <section className="master-list">
      <h2 className="section-title">{title}</h2>
      <p className="field-help">{hint}</p>

      <form className="inline-control" onSubmit={add}>
        <label className="sr-only" htmlFor={`add-${kind}`}>Add to {title}</label>
        <input
          id={`add-${kind}`}
          value={newName}
          onChange={(event) => setNewName(event.target.value)}
          placeholder="Add a name"
          disabled={busy}
        />
        <button className="ghost" type="submit" disabled={busy || !newName.trim()}>Add</button>
      </form>

      {items.length > 0 ? (
        <ul className="list">
          {items.map((item) => (
            <NameRow key={item.id} item={item} />
          ))}
        </ul>
      ) : (
        <p className="empty">No names yet.</p>
      )}

      {error && <p className="note error" role="alert">{error}</p>}
    </section>
  );
}

function NameRow({ item }: { item: MasterName }) {
  const router = useRouter();
  const [name, setName] = useState(item.name);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function save() {
    const value = name.trim();
    if (!value || value === item.name) return;
    setBusy(true);
    setError('');
    const { error: renameError } = await getSupabaseBrowserClient().rpc('master_rename', {
      p_id: item.id,
      p_name: value,
      p_expected_rev: item.rev,
    });
    setBusy(false);
    if (renameError) {
      setError(renameError.message);
      return;
    }
    router.refresh();
  }

  async function remove() {
    if (!window.confirm(`Remove "${item.name}" from the list? Entries that already use it keep the name.`)) return;
    setBusy(true);
    setError('');
    const { error: deleteError } = await getSupabaseBrowserClient().rpc('master_delete', {
      p_id: item.id,
      p_expected_rev: item.rev,
    });
    setBusy(false);
    if (deleteError) {
      setError(deleteError.message);
      return;
    }
    router.refresh();
  }

  return (
    <li>
      <div className="master-row">
        <label className="sr-only" htmlFor={`name-${item.id}`}>{item.name}</label>
        <input
          id={`name-${item.id}`}
          value={name}
          onChange={(event) => setName(event.target.value)}
          disabled={busy}
        />
        <button className="ghost" type="button" onClick={save} disabled={busy || name.trim() === item.name}>
          Rename
        </button>
        <button className="danger-button" type="button" onClick={remove} disabled={busy}>
          Remove
        </button>
      </div>
      {error && <p className="note error" role="alert">{error}</p>}
    </li>
  );
}
