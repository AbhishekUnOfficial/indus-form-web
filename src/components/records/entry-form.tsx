'use client';

import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  LIST_KEYS,
  STAGE_CODES,
  fieldsForStage,
  refLabel,
  stageDisplay,
  type AuditField,
} from '@/domain/audit/stages';
import { pushRecord } from '@/lib/records/save';
import {
  IDENTITY_KEYS,
  buildRecordDocument,
  draftKey,
  missingRequiredFields,
} from '@/lib/records/document';

type EntryFormProps = {
  mode: 'create' | 'edit';
  employeeName: string;
  initial: {
    stage: string;
    indusId: string;
    refNo: string;
    auditDate: string;
    values: Record<string, string>;
    qeName: string;
  };
  record?: { id: string; syncKey: string; baseRev: number; details: Record<string, unknown> };
};

export function EntryForm({ mode, employeeName, initial, record }: EntryFormProps) {
  const router = useRouter();
  const [stage, setStage] = useState(initial.stage);
  const [indusId, setIndusId] = useState(initial.indusId);
  const [refNo, setRefNo] = useState(initial.refNo);
  const [auditDate, setAuditDate] = useState(initial.auditDate);
  const [values, setValues] = useState<Record<string, string>>(initial.values);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [restored, setRestored] = useState(false);
  const loadedDraft = useRef(false);
  const errorRef = useRef<HTMLParagraphElement>(null);

  function showError(message: string) {
    setError(message);
    requestAnimationFrame(() => {
      errorRef.current?.scrollIntoView({ block: 'center', behavior: 'smooth' });
      errorRef.current?.focus({ preventScroll: true });
    });
  }

  const fields = useMemo(
    () => fieldsForStage(stage).filter((field) => !IDENTITY_KEYS.has(field.key)),
    [stage],
  );

  // The audit date defaults to the device's local date, not the server's.
  useEffect(() => {
    if (mode !== 'create') return;
    setAuditDate((current) => {
      if (current) return current;
      const now = new Date();
      const month = String(now.getMonth() + 1).padStart(2, '0');
      const day = String(now.getDate()).padStart(2, '0');
      return `${now.getFullYear()}-${month}-${day}`;
    });
  }, [mode]);

  // Drafts belong to unsaved work only; an opened record is already saved.
  useEffect(() => {
    if (mode !== 'create' || loadedDraft.current) return;
    loadedDraft.current = true;
    try {
      const raw = localStorage.getItem(draftKey(stage, indusId, refNo));
      if (!raw) return;
      const draft = JSON.parse(raw) as {
        auditDate?: string;
        values?: Record<string, string>;
        stage?: string;
      };
      if (draft.values) setValues(draft.values);
      if (draft.auditDate) setAuditDate(draft.auditDate);
      if (draft.stage) setStage(draft.stage);
      setRestored(true);
    } catch {
      // A corrupt draft is not worth blocking the form.
    }
  }, [mode, stage, indusId, refNo]);

  useEffect(() => {
    if (mode !== 'create') return;
    if (!indusId.trim() || !refNo.trim()) return;
    const timer = setTimeout(() => {
      try {
        localStorage.setItem(
          draftKey(stage, indusId, refNo),
          JSON.stringify({ stage, auditDate, values, savedAt: Date.now() }),
        );
      } catch {
        // Storage full or blocked: the form still works, it just will not restore.
      }
    }, 600);
    return () => clearTimeout(timer);
  }, [mode, stage, indusId, refNo, auditDate, values]);

  function setValue(key: string, value: string) {
    setValues((current) => ({ ...current, [key]: value }));
  }

  function missingFields(): string[] {
    return missingRequiredFields({ stage, indusId, refNo, auditDate, values, fields });
  }

  function buildDocument() {
    return buildRecordDocument({
      stage,
      indusId,
      refNo,
      auditDate,
      qeName: initial.qeName,
      values,
      fields,
      originalDetails: record?.details,
    });
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError('');

    const missing = missingFields();
    if (missing.length) {
      showError(`Fill in ${missing.slice(0, 4).join(', ')}${missing.length > 4 ? ` and ${missing.length - 4} more` : ''}.`);
      return;
    }

    setSaving(true);
    try {
      const id = record?.id ?? crypto.randomUUID();
      const result = await pushRecord({
        id,
        syncKey: record?.syncKey ?? crypto.randomUUID(),
        baseRev: record?.baseRev ?? 0,
        doc: buildDocument(),
      });

      if (!result.ok) {
        showError(result.message);
        return;
      }

      if (mode === 'create') {
        try {
          localStorage.removeItem(draftKey(stage, indusId, refNo));
        } catch {
          // Nothing to clean up.
        }
      }
      router.replace(`/records/${id}`);
      router.refresh();
    } catch {
      showError('Could not save this entry. Check your connection and try again.');
    } finally {
      setSaving(false);
    }
  }

  function discardDraft() {
    try {
      localStorage.removeItem(draftKey(stage, indusId, refNo));
    } catch {
      // Ignore.
    }
    setValues({});
    setRestored(false);
  }

  return (
    <section>
      <Link className="back" href="/records">Saved entries</Link>
      <h1 className="record-title">{mode === 'create' ? 'New entry' : 'Edit entry'}</h1>
      <p className="record-meta">
        <span className="row-stage">{stageDisplay(stage)}</span>
        <span>{employeeName}</span>
      </p>

      {restored && (
        <p className="note" role="status">
          Draft restored from this device. <button type="button" className="link-button" onClick={discardDraft}>Discard it</button>
        </p>
      )}

      <form onSubmit={submit} noValidate>
        {mode === 'create' && (
          <fieldset className="stage-picker">
            <legend className="field-label">Stage</legend>
            <div className="chips">
              {STAGE_CODES.map((code) => (
                <button
                  key={code}
                  type="button"
                  className="chip"
                  aria-pressed={stage === code}
                  onClick={() => setStage(code)}
                >
                  {stageDisplay(code)}
                </button>
              ))}
            </div>
          </fieldset>
        )}

        <div className="form-grid">
          <div className="field">
            <label htmlFor="indus-id">INDUS ID</label>
            <input
              id="indus-id"
              value={indusId}
              onChange={(event) => setIndusId(event.target.value)}
              autoCapitalize="characters"
              spellCheck={false}
              required
            />
          </div>
          <div className="field">
            <label htmlFor="ref-no">{refLabel(stage)}</label>
            <input
              id="ref-no"
              value={refNo}
              onChange={(event) => setRefNo(event.target.value)}
              autoCapitalize="characters"
              spellCheck={false}
              required
            />
          </div>
          <div className="field">
            <label htmlFor="audit-date">Audit date</label>
            <input
              id="audit-date"
              type="date"
              value={auditDate}
              onChange={(event) => setAuditDate(event.target.value)}
              required
            />
          </div>
        </div>

        {fields.map((field) => (
          <FieldInput
            key={field.key}
            field={field}
            value={values[field.key] ?? ''}
            onChange={(value) => setValue(field.key, value)}
            disabled={saving}
          />
        ))}

        <button className="primary" type="submit" disabled={saving}>
          {saving ? 'Saving…' : 'Save report'}
        </button>
        {error && <p className="note error" role="alert" tabIndex={-1} ref={errorRef}>{error}</p>}
      </form>
    </section>
  );
}

function FieldInput({
  field,
  value,
  onChange,
  disabled,
}: {
  field: AuditField;
  value: string;
  onChange: (value: string) => void;
  disabled: boolean;
}) {
  const id = `field-${field.key}`;
  const isList = field.kind === 'list' || LIST_KEYS.has(field.key);

  return (
    <div className="field">
      <label htmlFor={id}>
        {field.label}
        {field.required && <span aria-hidden="true"> *</span>}
      </label>

      {field.kind === 'select' ? (
        <select
          id={id}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          disabled={disabled}
        >
          <option value="">Select</option>
          {field.options?.map((option) => (
            <option key={option} value={option}>{option}</option>
          ))}
        </select>
      ) : isList ? (
        <textarea
          id={id}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          disabled={disabled}
          rows={Math.max(3, value.split('\n').length)}
          placeholder="One entry per line"
        />
      ) : (
        <input
          id={id}
          type={field.kind === 'date' ? 'date' : field.kind === 'time' ? 'time' : 'text'}
          inputMode={field.kind === 'number' ? 'decimal' : undefined}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          disabled={disabled}
        />
      )}
    </div>
  );
}
