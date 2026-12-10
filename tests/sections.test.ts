import test from 'node:test';
import assert from 'node:assert/strict';
import { formSections } from '../src/domain/audit/sections.ts';
import { STAGE_CODES, fieldsForStage } from '../src/domain/audit/stages.ts';

test('every stage field lands in exactly one section', () => {
  for (const code of STAGE_CODES) {
    const fields = fieldsForStage(code);
    const sections = formSections(fields);
    const grouped = sections.flatMap((section) => section.fields.map((field) => field.key));
    assert.equal(grouped.length, fields.length, `${code} dropped or duplicated a field`);
    assert.deepEqual([...grouped].sort(), fields.map((field) => field.key).sort(), `${code} keys`);
  }
});

test('sections keep the order a field engineer reads them in', () => {
  const sections = formSections(fieldsForStage('T1'));
  assert.deepEqual(
    sections.map((section) => section.id),
    ['site', 'checks', 'notes', 'travel'],
  );
  assert.ok(sections[0].fields.some((field) => field.key === 'site_name'));
  assert.ok(sections[1].fields.some((field) => field.key === 'tower_height'));
  assert.ok(sections[2].fields.some((field) => field.key === 'punch_points'));
  assert.ok(sections[3].fields.some((field) => field.key === 'distance_travelled'));
});

test('empty sections are dropped, not rendered empty', () => {
  const sections = formSections(fieldsForStage('EB'));
  assert.ok(sections.every((section) => section.fields.length > 0));
});
