import test from 'node:test';
import assert from 'node:assert/strict';
import { emailForEmployeeId } from '../src/lib/auth/employee-email.ts';

test('maps a simple employee ID to the existing synthetic email format', () => {
  assert.equal(emailForEmployeeId(' EMP001 '), 'e656d70303031@indusform.com');
});

test('mapping is case-insensitive', () => {
  assert.equal(emailForEmployeeId('emp001'), emailForEmployeeId('EMP001'));
});

test('mapping uses UTF-8 bytes for non-ASCII employee IDs', () => {
  assert.equal(emailForEmployeeId('é'), 'ec3a9@indusform.com');
});

test('empty input still maps deterministically; form validation rejects it', () => {
  assert.equal(emailForEmployeeId('  '), 'e@indusform.com');
});
