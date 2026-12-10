import test from 'node:test';
import assert from 'node:assert/strict';
import { reportSections } from '../src/lib/records/report.ts';
import { toAuditRecord } from '../src/lib/records/record.ts';

const row = {
  id: 'rec-1',
  k_indus: 'AB-1',
  k_ref: 'R-2',
  k_stage: 'T1',
  k_date: '2026-12-09',
  updated_at_ts: '2026-12-09T10:00:00+00:00',
  doc: {
    indus_id: 'AB-1',
    ref_no: 'R-2',
    stage: 'T1',
    stage_details: {
      audit_date: '2026-12-09',
      qe_name: 'Anish Kumar',
      site_name: 'Rampur',
      district: 'Patna',
      tower_height: '42',
      punch_points: 'Mast bent',
      site_notes: 'gate locked',
    },
  },
};

test('report groups rows into the form sections that were filled', () => {
  const sections = reportSections(toAuditRecord(row));
  assert.deepEqual(
    sections.map((section) => section.title),
    ['Site and parties', 'Checks', 'Punch points and notes', 'Other saved fields'],
  );
  assert.deepEqual(sections[0].rows.map((entry) => entry.label), ['District']);
  assert.deepEqual(sections[3].rows.map((entry) => entry.label), ['Site notes']);
});

test('report sections skip empty groups rather than printing blank headings', () => {
  for (const section of reportSections(toAuditRecord(row))) {
    assert.ok(section.rows.length > 0, `${section.title} is empty`);
  }
});
