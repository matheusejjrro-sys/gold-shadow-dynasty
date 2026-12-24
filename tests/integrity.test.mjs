/**
 * IntegrityGuard unit & adversarial tamper tests.
 */
import assert from 'node:assert/strict';
import { IntegrityGuard } from '../www/js/integrity.js';
import { createInitialState } from '../www/js/state.js';

// Mock localStorage
const mem = new Map();
const mockStorage = {
  getItem: (k) => (mem.has(k) ? mem.get(k) : null),
  setItem: (k, v) => mem.set(k, String(v)),
  removeItem: (k) => mem.delete(k),
};

console.log('Testing IntegrityGuard...');

// 1. Valid save roundtrip
IntegrityGuard.resetLock();
const st = createInitialState();
const saveRes = IntegrityGuard.save(st, mockStorage);
assert.equal(saveRes.ok, true, 'Valid state must save');

const insp = IntegrityGuard.inspect(mockStorage);
assert.equal(insp.exists, true);
assert.equal(insp.valid, true);
assert.equal(insp.state.cashBrl, 150);

// 2. Manual cash tampering must break checksum
const tamperedEnv = JSON.parse(mockStorage.getItem(IntegrityGuard.SAVE_KEY));
tamperedEnv.payload = tamperedEnv.payload.replace('"cashBrl":150', '"cashBrl":999999999');
mockStorage.setItem(IntegrityGuard.SAVE_KEY, JSON.stringify(tamperedEnv));
const inspBad = IntegrityGuard.inspect(mockStorage);
assert.equal(inspBad.valid, false, 'Tampered checksum must fail');
assert.match(inspBad.reason, /checksum|adulterado/i);

// 3. NaN / Negative / Overflow invariants must trigger lockdown
const nanState = createInitialState();
nanState.cashBrl = Number.NaN;
assert.equal(IntegrityGuard.validateState(nanState).ok, false, 'NaN must be blocked');

const negState = createInitialState();
negState.cashUsd = -50;
assert.equal(IntegrityGuard.validateState(negState).ok, false, 'Negative USD must be blocked');

const infState = createInitialState();
infState.vaultUsd = Infinity;
assert.equal(IntegrityGuard.validateState(infState).ok, false, 'Infinity must be blocked');

const badShareState = createInitialState();
badShareState.portfolio.BBAS3.qty = -10;
assert.equal(IntegrityGuard.validateState(badShareState).ok, false, 'Negative share qty must be blocked');

// 4. Signed backup export/import roundtrip & tamper detection
IntegrityGuard.resetLock();
const backup = IntegrityGuard.exportBackup(st);
assert.ok(backup.startsWith('SHADOW1.'));
const impOk = IntegrityGuard.importBackup(backup);
assert.equal(impOk.ok, true);
assert.equal(impOk.state.cashBrl, 150);

const impBad = IntegrityGuard.importBackup(backup.slice(0, -1) + (backup.endsWith('a') ? 'b' : 'a'));
assert.equal(impBad.ok, false, 'Corrupted backup signature must fail');

// 5. Lockdown clears cleanly
IntegrityGuard.lock('test');
assert.equal(IntegrityGuard.locked, true);
IntegrityGuard.clearSave(mockStorage);
assert.equal(IntegrityGuard.locked, false);
assert.equal(mockStorage.getItem(IntegrityGuard.SAVE_KEY), null);

console.log('✅ IntegrityGuard: ALL 5 test suites PASSED.');
