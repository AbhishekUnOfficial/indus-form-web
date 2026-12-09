/**
 * Canonical client representation of the existing database audit identity.
 * PostgreSQL remains the final authority through records_audit_key_live.
 */
export type AuditIdentityInput = {
  indusId: string;
  refNo: string;
  stage: string;
  auditDate: string;
};

export type AuditIdentity = readonly [
  indusId: string,
  refNo: string,
  stage: string,
  auditDate: string,
];

export function normalizeAuditIdentity(input: AuditIdentityInput): AuditIdentity {
  const indusId = input.indusId.trim().toUpperCase();
  const refNo = input.refNo.trim().toUpperCase();
  const stage = input.stage.trim().toUpperCase();
  const auditDate = input.auditDate.trim();

  if (!indusId || !refNo || !stage || !auditDate) {
    throw new Error('INDUS ID, REF NO, STAGE and audit date are required.');
  }

  return [indusId, refNo, stage, auditDate];
}

/** Collision-safe client key for maps and local lookups; not a server ID. */
export function serializeAuditIdentity(identity: AuditIdentity): string {
  return JSON.stringify(identity);
}

export function sameAuditIdentity(a: AuditIdentityInput, b: AuditIdentityInput): boolean {
  return serializeAuditIdentity(normalizeAuditIdentity(a)) ===
    serializeAuditIdentity(normalizeAuditIdentity(b));
}
