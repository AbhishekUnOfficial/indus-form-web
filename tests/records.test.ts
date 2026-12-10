import test from 'node:test';
import assert from 'node:assert/strict';
import {
  detailRows,
  formatAuditDate,
  identityRows,
  toAuditRecord,
  toRecordSummary,
} from '../src/lib/records/record.ts';
import { parsePageParam, recordsHref, safeSearchTerm } from '../src/lib/records/filter.ts';
import { isRecordId } from '../src/lib/records/id.ts';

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
      tower_height: '42',
      punch_points: 'Mast bent\nCable tray loose',
    },
  },
};

test('reads identity from the generated columns and the document', () => {
  const record = toAuditRecord(row);
  assert.equal(record.indusId, 'AB-1');
  assert.equal(record.refNo, 'R-2');
  assert.equal(record.stage, 'T1');
  assert.equal(record.auditDate, '2026-12-09');
  assert.equal(record.siteName, 'Rampur');
  assert.equal(record.qeName, 'Anish Kumar');
});

test('identity rows use the canonical reference label for each stage', () => {
  const ordinary = identityRows(toAuditRecord(row));
  assert.equal(ordinary[1]?.label, 'REF NO');

  const towerMaterial = identityRows(toAuditRecord({ ...row, k_stage: 'TM' }));
  assert.equal(towerMaterial[1]?.label, 'LOT NO');
});

test('a malformed document still yields a usable record', () => {
  const record = toAuditRecord({ ...row, doc: 'not json' });
  assert.equal(record.siteName, '');
  assert.deepEqual(record.details, {});
});

test('field rows keep stage-form order and hide header fields', () => {
  const labels = detailRows(toAuditRecord(row)).map((entry) => entry.label);
  assert.ok(!labels.includes('Audit date'));
  assert.ok(!labels.includes('Site name'));
  assert.ok(labels.includes('Tower height (m)'));
  assert.ok(labels.indexOf('ZPM name') < labels.indexOf('Tower height (m)'));
});

test('list fields become entries and unknown keys are kept at the end', () => {
  const record = toAuditRecord({
    ...row,
    doc: {
      ...row.doc,
      stage_details: { ...row.doc.stage_details, site_notes: 'gate locked' },
    },
  });
  const rows = detailRows(record);
  const punch = rows.find((entry) => entry.label === 'Open punch points');
  assert.deepEqual(punch?.entries, ['Mast bent', 'Cable tray loose']);
  assert.equal(rows.at(-1)?.label, 'Site notes');
  assert.equal(rows.at(-1)?.value, 'gate locked');
});

test('audit dates format deterministically and non-dates pass through', () => {
  assert.equal(formatAuditDate('2026-12-09'), '9 Dec 2026');
  assert.equal(formatAuditDate(''), 'No date');
  assert.equal(formatAuditDate('Not dated'), 'Not dated');
});

test('filter links only carry valid ISO dates', () => {
  assert.equal(recordsHref({}), '/records');
  assert.equal(recordsHref({ stage: 'C3' }), '/records?stage=C3');
  assert.equal(
    recordsHref({ stage: 'C3', from: '2026-12-01', to: '2026-12-09' }),
    '/records?stage=C3&from=2026-12-01&to=2026-12-09',
  );
  assert.equal(recordsHref({ from: 'yesterday', to: '' }), '/records');
  assert.equal(recordsHref({ stage: 'C3', page: 2 }), '/records?stage=C3&page=2');
  assert.equal(recordsHref({ page: 0 }), '/records');
  assert.equal(recordsHref({ stage: 'C3', q: 'AB-1' }), '/records?stage=C3&q=AB-1');
});

test('search terms cannot smuggle PostgREST filter syntax', () => {
  assert.equal(safeSearchTerm('ab-1'), 'ab-1');
  assert.equal(safeSearchTerm(' a,b(c)*d% '), 'a b c  d');
  assert.equal(safeSearchTerm(undefined), '');
  assert.equal(safeSearchTerm('x'.repeat(80)).length, 40);
});

test('page numbers from the URL are clamped and never NaN', () => {
  assert.equal(parsePageParam(undefined), 0);
  assert.equal(parsePageParam(''), 0);
  assert.equal(parsePageParam('2'), 2);
  assert.equal(parsePageParam('-3'), 0);
  assert.equal(parsePageParam('abc'), 0);
});

test('only a UUID can be used as a record id', () => {
  assert.equal(isRecordId('7f4a9d62-1c3b-4e5f-8a90-4d2c6b1e0f33'), true);
  assert.equal(isRecordId('7F4A9D62-1C3B-4E5F-8A90-4D2C6B1E0F33'), true);
  assert.equal(isRecordId('new'), false);
  assert.equal(isRecordId(''), false);
  assert.equal(isRecordId('7f4a9d62-1c3b-4e5f-8a90'), false);
});

test('the list summary uses the projected columns, not the document', () => {
  assert.deepEqual(
    toRecordSummary({
      id: 'rec-9',
      k_indus: 'AB-1',
      k_ref: 'R-2',
      k_stage: 'TM',
      k_date: '2026-12-09',
      site_name: 'Rampur',
    }),
    {
      id: 'rec-9',
      indusId: 'AB-1',
      refNo: 'R-2',
      stage: 'TM',
      auditDate: '2026-12-09',
      siteName: 'Rampur',
    },
  );

  const empty = toRecordSummary({
    id: 'rec-10',
    k_indus: null,
    k_ref: null,
    k_stage: null,
    k_date: null,
    site_name: null,
  });
  assert.equal(empty.siteName, '');
  assert.equal(empty.stage, '');
});
