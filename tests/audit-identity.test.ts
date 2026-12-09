import test from 'node:test';
import assert from 'node:assert/strict';
import {
  normalizeAuditIdentity,
  sameAuditIdentity,
  serializeAuditIdentity,
} from '../src/domain/audits/identity.ts';

test('normalizes case and surrounding whitespace for text identifiers', () => {
  assert.deepEqual(
    normalizeAuditIdentity({ indusId: ' ab-1 ', refNo: ' r-2 ', stage: ' c3 ', auditDate: '2026-12-09' }),
    ['AB-1', 'R-2', 'C3', '2026-12-09'],
  );
});

test('audit date participates in duplicate identity', () => {
  assert.equal(
    sameAuditIdentity(
      { indusId: 'A', refNo: 'B', stage: 'C3', auditDate: '2026-12-08' },
      { indusId: 'A', refNo: 'B', stage: 'C3', auditDate: '2026-12-09' },
    ),
    false,
  );
});

test('case differences do not create a different identity', () => {
  assert.equal(
    sameAuditIdentity(
      { indusId: 'ab', refNo: 'r1', stage: 'c3', auditDate: '2026-12-09' },
      { indusId: 'AB', refNo: 'R1', stage: 'C3', auditDate: '2026-12-09' },
    ),
    true,
  );
});

test('requires all identity fields', () => {
  assert.throws(
    () => normalizeAuditIdentity({ indusId: '', refNo: 'R1', stage: 'C3', auditDate: '2026-12-09' }),
    /required/,
  );
});

test('JSON tuple serialization avoids delimiter collisions', () => {
  assert.notEqual(
    serializeAuditIdentity(['A|B', 'C', 'D', '2026-12-09']),
    serializeAuditIdentity(['A', 'B|C', 'D', '2026-12-09']),
  );
});
