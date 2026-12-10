import type { AuditField } from './stages.ts';

export type FormSection = { id: string; title: string; fields: AuditField[] };

/** The part of a form that identifies the site and the parties on it. */
const SITE_KEYS = new Set([
  'site_name',
  'site_location',
  'district',
  'zone',
  'circle',
  'partner_name',
  'tsp_name',
  'zpm_name',
  'tower_supplier_name',
  'tower_erection_partner_name',
  'pdi_no',
  'site_type',
  'tower_type',
  'tower_drawing_no',
  'drawing_no',
  'lat_long',
  'audit_agency',
  'project',
  'visit_type',
  'audit_mode',
]);

/** Visit bookkeeping that belongs together at the end of the form. */
const TRAVEL_KEYS = new Set([
  'check_in_time',
  'check_out_time',
  'distance_travelled',
  'mode_of_transport',
  'site_status',
]);

/**
 * Groups a stage form into readable sections. The database keys and order are
 * untouched; this only decides what the form shows above what.
 */
export function formSections(fields: AuditField[]): FormSection[] {
  const site: AuditField[] = [];
  const lists: AuditField[] = [];
  const travel: AuditField[] = [];
  const checks: AuditField[] = [];

  for (const field of fields) {
    if (TRAVEL_KEYS.has(field.key)) travel.push(field);
    else if (field.kind === 'list') lists.push(field);
    else if (SITE_KEYS.has(field.key)) site.push(field);
    else checks.push(field);
  }

  return [
    { id: 'site', title: 'Site and parties', fields: site },
    { id: 'checks', title: 'Checks', fields: checks },
    { id: 'notes', title: 'Punch points and notes', fields: lists },
    { id: 'travel', title: 'Travel and times', fields: travel },
  ].filter((section) => section.fields.length > 0);
}
