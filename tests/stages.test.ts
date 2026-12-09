import test from 'node:test';
import assert from 'node:assert/strict';
import {
  STAGE_CODES,
  fieldsForStage,
  listEntries,
  refLabel,
  stageDisplay,
  stageFields,
} from '../src/domain/audit/stages.ts';

test('every stage code has a form with unique field keys', () => {
  for (const code of STAGE_CODES) {
    const fields = stageFields[code];
    assert.ok(fields.length >= 18, `${code} has ${fields.length} fields`);
    const keys = fields.map((field) => field.key);
    assert.equal(new Set(keys).size, keys.length, `${code} repeats a key`);
  }
});

test('C1 to C4 share one form and E1JMS shares E1', () => {
  assert.equal(stageFields.C1, stageFields.C2);
  assert.equal(stageFields.C3, stageFields.C4);
  assert.equal(stageFields.E1JMS, stageFields.E1);
  assert.equal(stageFields.ATR, stageFields.TS);
});

test('required flags follow the Flutter definitions', () => {
  const t1 = fieldsForStage('T1').filter((field) => field.required).map((field) => field.key);
  assert.ok(t1.includes('site_name'));
  assert.ok(t1.includes('tower_height'));
  assert.ok(t1.includes('check_in_time'));
  assert.ok(!t1.includes('site_location'));
  assert.ok(!t1.includes('observations'));
});

test('TM reads its reference number as a lot number', () => {
  assert.equal(refLabel('TM'), 'LOT NO');
  assert.equal(refLabel('C3'), 'REF NO');
  assert.equal(stageDisplay('E1JMS'), 'E1 JMS');
  assert.equal(stageDisplay('C3'), 'C3');
});

test('unknown stages have no fields rather than throwing', () => {
  assert.deepEqual(fieldsForStage('ZZZ'), []);
});

test('list text splits into trimmed non-empty entries', () => {
  assert.deepEqual(listEntries(' first \n\n second\n'), ['first', 'second']);
  assert.deepEqual(listEntries(null), []);
});
