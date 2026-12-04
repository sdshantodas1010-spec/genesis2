import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const rules = fs.readFileSync(path.join(ROOT, 'firestore.rules'), 'utf8');
const blueprintRaw = fs.readFileSync(path.join(ROOT, 'firebase-blueprint.json'), 'utf8');

test('firebase-blueprint.json defines valid entities and firestore collection paths', () => {
  const bp = JSON.parse(blueprintRaw);
  assert.ok(bp.entities?.StudentWorkspace, 'StudentWorkspace entity must exist');
  assert.ok(bp.entities?.AdminRecord, 'AdminRecord entity must exist');
  assert.ok(bp.entities?.HubPublicSnapshot, 'HubPublicSnapshot entity must exist');
  assert.ok(bp.entities?.ConnectionProbe, 'ConnectionProbe entity must exist');

  for (const colPath of ['/students/{userId}', '/admins/{userId}', '/hub_public/{docId}', '/test/{docId}']) {
    assert.ok(bp.firestore?.[colPath], `Blueprint should declare ${colPath}`);
  }
});

test('firestore.rules enforces Eight Pillars and maps every blueprint collection', () => {
  assert.match(rules, /rules_version\s*=\s*['"]2['"];/);
  assert.match(rules, /match\s*\/\{document=\*\*\}\s*\{\s*allow\s+read,\s*write:\s*if\s+false;\s*\}/);

  for (const matchPattern of [
    /match\s+\/students\/\{userId\}/,
    /match\s+\/admins\/\{userId\}/,
    /match\s+\/hub_public\/\{docId\}/,
    /match\s+\/test\/\{docId\}/,
  ]) {
    assert.match(rules, matchPattern, `Missing match rule for ${matchPattern}`);
  }

  // Zero-trust & Dirty Dozen assertions
  assert.doesNotMatch(rules, /allow\s+read,\s*write:\s*if\s+true\s*;/);
  assert.doesNotMatch(rules, /allow\s+read:\s*if\s+isSignedIn\(\)\s*;/);
  assert.doesNotMatch(rules, /allow\s+write:\s*if\s+isSignedIn\(\)\s*;/);

  // List blocked explicitly on PII / bounded docs
  const listDeniedMatches = rules.match(/allow\s+list\b[^;]*:\s*if\s+false;/g) || [];
  assert.ok(listDeniedMatches.length >= 4, 'Expected explicit list denial on all collections');

  // Verified email, UID path validation, server timestamps, and field immutability checks
  assert.match(rules, /request\.auth\.token\.email_verified\s*==\s*true/);
  assert.match(rules, /function\s+isValidId\(id\)/);
  assert.match(rules, /request\.time/);
  assert.match(rules, /affectedKeys\(\)\.hasOnly\(/);
});
