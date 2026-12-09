import { refLabel, type AuditField } from '../../domain/audit/stages.ts';

/** Fields the form shows as identity, not inside the stage details. */
export const IDENTITY_KEYS = new Set(['audit_date', 'qe_name']);

export type DocumentInput = {
  stage: string;
  indusId: string;
  refNo: string;
  auditDate: string;
  qeName: string;
  values: Record<string, string>;
  fields: AuditField[];
  /** The record being edited, so keys this build does not know survive. */
  originalDetails?: Record<string, unknown>;
};

/**
 * Builds the `records.doc` document the Flutter clients and this app share.
 * Empty answers are removed rather than stored as "", so a cleared field
 * disappears instead of shadowing an older value on another platform.
 */
export function buildRecordDocument({
  stage,
  indusId,
  refNo,
  auditDate,
  qeName,
  values,
  fields,
  originalDetails,
}: DocumentInput): Record<string, unknown> {
  const details: Record<string, unknown> = { ...(originalDetails ?? {}) };
  for (const field of fields) {
    const value = (values[field.key] ?? '').trim();
    if (value) details[field.key] = value;
    else delete details[field.key];
  }
  details.audit_date = auditDate.trim();
  details.qe_name = qeName;

  return {
    indus_id: indusId.trim().toUpperCase(),
    ref_no: refNo.trim().toUpperCase(),
    stage: stage.trim().toUpperCase(),
    stage_details: details,
  };
}

export function missingRequiredFields(input: {
  stage: string;
  indusId: string;
  refNo: string;
  auditDate: string;
  values: Record<string, string>;
  fields: AuditField[];
}): string[] {
  const missing: string[] = [];
  if (!input.indusId.trim()) missing.push('INDUS ID');
  if (!input.refNo.trim()) missing.push(refLabel(input.stage));
  if (!input.auditDate.trim()) missing.push('Audit date');
  for (const field of input.fields) {
    if (field.required && !(input.values[field.key] ?? '').trim()) missing.push(field.label);
  }
  return missing;
}

export function draftKey(stage: string, indusId: string, refNo: string): string {
  return `indus-form:draft:${stage}:${indusId.trim().toUpperCase()}:${refNo.trim().toUpperCase()}`;
}
