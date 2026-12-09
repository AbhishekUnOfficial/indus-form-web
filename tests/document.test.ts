import test from 'node:test';
import assert from 'node:assert/strict';
import { buildRecordDocument, draftKey, missingRequiredFields } from '../src/lib/records/document.ts';
import { fieldsForStage } from '../src/domain/audit/stages.ts';

const t1 = fieldsForStage('T1');
const base = {
  stage: 'T1',
  indusId: ' ab-1 ',
  refNo: ' r-2 ',
  auditDate: '2026-12-09',
  qeName: 'Anish Kumar',
  fields: t1,
};

test('document normalises identity and keeps the QE name from the profile', () => {
  const doc = buildRecordDocument({ ...base, values: { site_name: ' Rampur ' } });
  assert.equal(doc.indus_id, 'AB-1');
  assert.equal(doc.ref_no, 'R-2');
  assert.equal(doc.stage, 'T1');
  const details = doc.stage_details as Record<string, unknown>;
  assert.equal(details.site_name, 'Rampur');
  assert.equal(details.audit_date, '2026-12-09');
  assert.equal(details.qe_name, 'Anish Kumar');
});

test('empty answers are dropped, not stored as blank strings', () => {
  const doc = buildRecordDocument({ ...base, values: { site_name: 'Rampur', zone: '   ' } });
  const details = doc.stage_details as Record<string, unknown>;
  assert.equal('zone' in details, false);
});

test('editing keeps keys this build does not know about', () => {
  const doc = buildRecordDocument({
    ...base,
    values: { site_name: 'Rampur' },
    originalDetails: { site_name: 'Old', site_notes: 'gate locked' },
  });
  const details = doc.stage_details as Record<string, unknown>;
  assert.equal(details.site_notes, 'gate locked');
  assert.equal(details.site_name, 'Rampur');
});

test('a cleared field disappears from the saved document', () => {
  const doc = buildRecordDocument({
    ...base,
    values: {},
    originalDetails: { zone: 'North', site_name: 'Rampur' },
  });
  const details = doc.stage_details as Record<string, unknown>;
  assert.equal('zone' in details, false);
  assert.equal('site_name' in details, false);
});

test('required fields are named the way the form labels them', () => {
  const missing = missingRequiredFields({
    stage: 'T1',
    indusId: '',
    refNo: '',
    auditDate: '',
    values: {},
    fields: t1,
  });
  assert.equal(missing[0], 'INDUS ID');
  assert.equal(missing[1], 'REF NO');
  assert.equal(missing[2], 'Audit date');
  assert.ok(missing.includes('Site name'));
  assert.ok(!missing.includes('Site location'));
});

test('TM asks for a lot number instead of a reference number', () => {
  const missing = missingRequiredFields({
    stage: 'TM',
    indusId: 'A',
    refNo: '',
    auditDate: '2026-12-09',
    values: {},
    fields: fieldsForStage('TM'),
  });
  assert.equal(missing[0], 'LOT NO');
});

test('draft keys ignore case and surrounding spaces', () => {
  assert.equal(draftKey('T1', ' ab ', ' r1 '), draftKey('T1', 'AB', 'R1'));
});
