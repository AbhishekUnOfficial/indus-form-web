import test from 'node:test';
import assert from 'node:assert/strict';
import {
  TA_EXTRA_SITE_AMOUNT,
  defaultTaMonth,
  formatTaAmount,
  taBaseAmount,
  taChargeError,
  taMonths,
  taRows,
  taTotal,
} from '../src/domain/ta/ta.ts';

const record = (
  day: string,
  indus: string,
  extra: Record<string, unknown> = {},
  qe = 'Anish Kumar',
) => ({
  indus_id: indus,
  stage: extra.stage ?? 'T1',
  stage_details: {
    audit_date: day,
    qe_name: qe,
    site_name: extra.site_name ?? `Site ${indus}`,
    ...extra,
  },
});

test('first site of a day carries the distance slab', () => {
  assert.equal(taBaseAmount(0), 450);
  assert.equal(taBaseAmount(99), 450);
  assert.equal(taBaseAmount(100), 650);
  assert.equal(taBaseAmount(250), 850);
  assert.equal(taBaseAmount(null), 450);
});

test('a second site in the same day is the flat extra amount', () => {
  const rows = taRows(
    [record('2026-12-09', 'A', { distance_travelled: '120' }), record('2026-12-09', 'B')],
    { qeName: 'Anish Kumar', month: '2026-12' },
  );
  assert.deepEqual(rows.map((row) => row.amount), [650, TA_EXTRA_SITE_AMOUNT]);
});

test('two stages at one site on one day are one visit', () => {
  const rows = taRows(
    [record('2026-12-09', 'A', { stage: 'T1' }), record('2026-12-09', 'A', { stage: 'C3' })],
    { qeName: 'Anish Kumar', month: '2026-12' },
  );
  assert.equal(rows.length, 1);
  assert.equal(rows[0].stage, 'T1+C3');
});

test('a repeated site on a later day is a visit of its own', () => {
  const rows = taRows(
    [record('2026-12-09', 'A'), record('2026-12-10', 'A')],
    { qeName: 'Anish Kumar', month: '2026-12' },
  );
  assert.equal(rows.length, 2);
  assert.deepEqual(rows.map((row) => row.amount), [450, 450]);
});

test('the earliest check-in and latest check-out win within a visit', () => {
  const rows = taRows(
    [
      record('2026-12-09', 'A', { check_in_time: '11:00', check_out_time: '12:00' }),
      record('2026-12-09', 'A', { check_in_time: '09:30', check_out_time: '15:15' }),
    ],
    { qeName: 'Anish Kumar', month: '2026-12' },
  );
  assert.equal(rows[0].from, '09:30');
  assert.equal(rows[0].to, '15:15');
});

test('only the chosen QE and month are counted', () => {
  const rows = taRows(
    [
      record('2026-12-09', 'A'),
      record('2026-12-09', 'B', {}, 'Rakesh Singh'),
      record('2026-11-30', 'C'),
    ],
    { qeName: 'Anish Kumar', month: '2026-12' },
  );
  assert.deepEqual(rows.map((row) => row.siteId), ['A']);
});

test('months come from audit dates, newest first', () => {
  const months = taMonths(
    [record('2026-11-02', 'A'), record('2026-12-09', 'B'), record('2026-10-01', 'C', {}, 'Other')],
    'Anish Kumar',
  );
  assert.deepEqual(months, ['2026-12', '2026-11']);
});

test('the default month is the current one when there is work in it', () => {
  const now = new Date(2026, 11, 10);
  assert.equal(defaultTaMonth(['2026-11', '2026-12'], now), '2026-12');
  assert.equal(defaultTaMonth(['2026-10', '2026-11'], now), '2026-11');
});

test('money is written with Indian digit grouping', () => {
  assert.equal(formatTaAmount(0), '0');
  assert.equal(formatTaAmount(450), '450');
  assert.equal(formatTaAmount(4500), '4,500');
  assert.equal(formatTaAmount(1234500), '12,34,500');
  assert.equal(formatTaAmount(-200), '-200');
});

test('total adds the rows and the extra charges', () => {
  const rows = taRows([record('2026-12-09', 'A'), record('2026-12-09', 'B')], {
    qeName: 'Anish Kumar',
    month: '2026-12',
  });
  assert.equal(taTotal(rows, [{ id: '1', reason: 'Parking', cost: 50 }]), 450 + 200 + 50);
});

test('extra charges are validated the way the server validates them', () => {
  assert.equal(taChargeError('Parking', '50'), null);
  assert.match(taChargeError('  ', '50') ?? '', /reason/);
  assert.match(taChargeError('Parking', '0') ?? '', /positive/);
  assert.match(taChargeError('Parking', '12.5') ?? '', /whole/);
  assert.match(taChargeError('x'.repeat(201), '50') ?? '', /200/);
  assert.match(taChargeError('Parking', '10000001') ?? '', /1,00,00,000/);
});
