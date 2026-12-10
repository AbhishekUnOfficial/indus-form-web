import { formSections } from '../../domain/audit/sections.ts';
import { fieldsForStage } from '../../domain/audit/stages.ts';
import { detailRows, type AuditRecord, type DetailRow } from './record.ts';

export type ReportSection = { title: string; rows: DetailRow[] };

/**
 * The saved entry split into the same sections the form uses, plus anything
 * stored that the current form definition no longer knows about.
 */
export function reportSections(record: AuditRecord): ReportSection[] {
  const rows = detailRows(record);
  const sections = formSections(fieldsForStage(record.stage));
  const known = new Set(sections.flatMap((section) => section.fields.map((field) => field.key)));

  const out: ReportSection[] = sections.map((section) => {
    const keys = new Set(section.fields.map((field) => field.key));
    return { title: section.title, rows: rows.filter((row) => keys.has(row.key)) };
  });

  const extra = rows.filter((row) => !known.has(row.key));
  if (extra.length) out.push({ title: 'Other saved fields', rows: extra });

  return out.filter((section) => section.rows.length > 0);
}
