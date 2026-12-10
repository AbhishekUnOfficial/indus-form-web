import { LIST_KEYS, fieldsForStage, isStageCode, listEntries, refLabel } from '../../domain/audit/stages.ts';

/** A saved audit entry, parsed from the `records.doc` JSON document. */
export type AuditRecord = {
  id: string;
  indusId: string;
  refNo: string;
  stage: string;
  auditDate: string;
  siteName: string;
  qeName: string;
  details: Record<string, unknown>;
  updatedAt: string;
};

export type RecordRow = {
  id: string;
  k_indus: string | null;
  k_ref: string | null;
  k_stage: string | null;
  k_date: string | null;
  doc: unknown;
  updated_at_ts: string | null;
};

/**
 * The columns the saved-entries list needs. The document is not selected:
 * a page of audit documents is the largest thing this screen used to move.
 */
export type RecordListRow = {
  id: string;
  k_indus: string | null;
  k_ref: string | null;
  k_stage: string | null;
  k_date: string | null;
  site_name: string | null;
};

export type AuditRecordSummary = {
  id: string;
  indusId: string;
  refNo: string;
  stage: string;
  auditDate: string;
  siteName: string;
};

export function toRecordSummary(row: RecordListRow): AuditRecordSummary {
  return {
    id: row.id,
    indusId: row.k_indus ?? '',
    refNo: row.k_ref ?? '',
    stage: row.k_stage ?? '',
    auditDate: row.k_date ?? '',
    siteName: row.site_name ?? '',
  };
}

const text = (value: unknown): string => {
  if (typeof value === 'string') return value;
  if (typeof value === 'number' || typeof value === 'boolean') return String(value);
  return '';
};

const asObject = (value: unknown): Record<string, unknown> =>
  value && typeof value === 'object' && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : {};

export function toAuditRecord(row: RecordRow): AuditRecord {
  const doc = asObject(row.doc);
  const details = asObject(doc.stage_details);
  return {
    id: row.id,
    indusId: row.k_indus ?? text(doc.indus_id),
    refNo: row.k_ref ?? text(doc.ref_no),
    stage: row.k_stage ?? text(doc.stage),
    auditDate: row.k_date ?? text(details.audit_date),
    siteName: text(details.site_name),
    qeName: text(details.qe_name),
    details,
    updatedAt: row.updated_at_ts ?? '',
  };
}

/** ISO date (YYYY-MM-DD) shown as "9 Dec 2026". */
export function formatAuditDate(value: string): string {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return value || 'No date';
  return new Intl.DateTimeFormat('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(new Date(`${value}T00:00:00Z`));
}

export type DetailRow = { key: string; label: string; value: string; entries?: string[] };

/** Core identity every record shows, whatever its stage. */
export function identityRows(record: AuditRecord): DetailRow[] {
  return [
    { key: 'indus_id', label: 'INDUS ID', value: record.indusId },
    { key: 'ref_no', label: refLabel(record.stage), value: record.refNo },
    { key: 'stage', label: 'Stage', value: record.stage },
    { key: 'audit_date', label: 'Audit date', value: formatAuditDate(record.auditDate) },
  ];
}

/** Shown in the page header, not repeated in the field list. */
const HEADER_KEYS = new Set(['audit_date', 'qe_name', 'site_name']);

/**
 * Field rows in stage-form order, then any saved key the installed definition
 * does not know, so nothing a record holds is hidden from the reader.
 */
export function detailRows(record: AuditRecord): DetailRow[] {
  const fields = fieldsForStage(record.stage);
  const rows: DetailRow[] = [];
  const seen = new Set<string>();

  const push = (key: string, label: string) => {
    const raw = record.details[key];
    if (raw == null || raw === '') return;
    seen.add(key);
    if (LIST_KEYS.has(key)) {
      const entries = listEntries(raw);
      if (entries.length) rows.push({ key, label, value: '', entries });
      return;
    }
    rows.push({ key, label, value: text(raw) });
  };

  for (const field of fields) {
    if (!HEADER_KEYS.has(field.key)) push(field.key, field.label);
  }

  for (const key of Object.keys(record.details)) {
    if (seen.has(key) || HEADER_KEYS.has(key) || key === '_audit_stage_definition') continue;
    push(key, key.replaceAll('_', ' ').replace(/^./, (c) => c.toUpperCase()));
  }

  return rows;
}

export function recordTitle(record: AuditRecord): string {
  return record.siteName || record.indusId || 'Audit entry';
}

export function isKnownStage(stage: string): boolean {
  return isStageCode(stage.toUpperCase());
}
