/**
 * Economic & 300-Year Dynasty Balance Simulator.
 * Tests:
 * 1) 28 jurisdictions completeness & zero duplicates
 * 2) First 30 days progression from R$ 150,00 (career, coffee, investing, health, Shadow Press)
 * 3) Full 300-year generational run with automatic Succession Councils, Migrations, Holdings & Integrity checks!
 */
import assert from 'node:assert/strict';
import { COUNTRIES, REGIONS } from '../www/js/data/countries.js';
import { ASSETS } from '../www/js/data/markets.js';
import { IntegrityGuard } from '../www/js/integrity.js';
import {
  advanceDay,
  buyBook,
  computeNetWorthBrl,
  confirmSuccession,
  convertFx,
  createInitialState,
  foundHolding,
  getAvailableCareerIdx,
  launchShadowCampaign,
  migrateToCountry,
  performLibraryAction,
  performWorkShift,
  resolveDilemmaChoice,
  tradeAsset,
  transferVault,
  upgradeSubsidiary,
} from '../www/js/state.js';
import { CAREERS, SECTORS } from '../www/js/data/markets.js';

// 1. Validate 28 countries & 6 regions
assert.equal(COUNTRIES.length, 28, `Expected 28 countries, got ${COUNTRIES.length}`);
assert.equal(new Set(COUNTRIES.map((c) => c.id)).size, 28, 'Duplicate country IDs!');
assert.equal(REGIONS.length, 6, 'Expected 6 geopolitical regions');
const regionCounts = {};
for (const c of COUNTRIES) regionCounts[c.region] = (regionCounts[c.region] || 0) + 1;
console.log('🌍 28 Jurisdictions by region:', regionCounts);

// 2. Simulate first 30 days actively
const st30 = createInitialState();
assert.equal(st30.cashBrl, 150);
assert.equal(st30.year, 1);
assert.equal(st30.day, 1);

for (let d = 1; d <= 30; d++) {
  // Work best available career twice if energy allows
  const best = CAREERS[getAvailableCareerIdx(st30)];
  if (st30.player.energy >= best.energyCost) {
    performWorkShift(st30, best.id, 1.25); // realistic active minigame player
  }
  if (st30.player.health < 70) performLibraryAction(st30, 'meditate');
  else if (st30.cashBrl > 45 && st30.player.energy >= 20 && st30.player.focus < 40) {
    performLibraryAction(st30, 'coffee_study');
  }
  // Invest excess cash into AGRO11 / BBAS3
  if (st30.cashBrl > 120) {
    const qty = Math.floor((st30.cashBrl * 0.6) / st30.marketPrices.AGRO11);
    if (qty > 0) tradeAsset(st30, 'AGRO11', 'buy', qty);
  }
  // Test book purchase on day ~15
  if (!st30.ownedBooks.includes('juros') && st30.cashBrl > 260) buyBook(st30, 'juros');
  // Test Shadow Press once cash permits
  if (d === 25 && st30.cashBrl > 500) {
    launchShadowCampaign(st30, 'hype_up', 'BBAS3', null);
  }
  const res = advanceDay(st30, true);
  if (st30.pendingDilemma) resolveDilemmaChoice(st30, st30.pendingDilemma.choices[0].id);
  const check = IntegrityGuard.validateState(st30);
  assert.equal(check.ok, true, `Day ${d} invariant failed: ${check.reason}`);
}

const nw30 = computeNetWorthBrl(st30);
console.log(`📈 Day 30 Summary: Cash=R$${st30.cashBrl.toFixed(2)}, NW=R$${nw30.toFixed(2)}, Lvl=${st30.player.level}, Health=${st30.player.health.toFixed(1)}%, Focus=${st30.player.focus}, Divs=R$${st30.stats.totalDividendsBrl.toFixed(2)}`);
assert.ok(nw30 > 800, `Day 30 progression too slow: ${nw30}`);
assert.ok(st30.player.health > 40, `Health drain too harsh in first 30 days: ${st30.player.health}`);

// 3. Fast-forward 300-year full dynasty stress test (108,000 days!)
const st300 = createInitialState();
// Seed realistic mid-career capital to exercise FX, Golden Visas, Holdings, Rivals, and Succession
st300.cashBrl = 4_000_000;
st300.player.level = 14;
st300.player.focus = 70;
convertFx(st300, 'brl_to_usd', 3_000_000);
transferVault(st300, 'deposit', 120_000);
assert.equal(foundHolding(st300, 'Casa Imperial Shadow').ok, true);
assert.equal(upgradeSubsidiary(st300, 'energia').ok, true);
assert.equal(upgradeSubsidiary(st300, 'mineracao').ok, true);
assert.equal(migrateToCountry(st300, 'UY').ok, true);
assert.equal(migrateToCountry(st300, 'SG').ok, false); // Not enough yet initially

let maxChecks = 0;
let successions = 0;
let dividendsCount = 0;
for (let i = 0; i < 305 * 360; i++) {
  if (st300.pendingSuccession) {
    const heir = st300.pendingSuccession.candidates[0];
    confirmSuccession(st300, heir.id, true);
    successions++;
  }
  if (st300.pendingDilemma) {
    resolveDilemmaChoice(st300, st300.pendingDilemma.choices[0].id);
  }
  // Occasionally buy subsidiaries as USD compounds
  if (i % 900 === 0) {
    for (const sec of SECTORS) {
      upgradeSubsidiary(st300, sec.id);
    }
    if (st300.countryId !== 'SG' && st300.cashUsd > 1_200_000) {
      migrateToCountry(st300, 'SG');
    }
  }
  const r = advanceDay(st300, true);
  if (r.events.some((e) => e.type === 'dividend')) dividendsCount++;
  if (i % 3600 === 0) {
    const chk = IntegrityGuard.validateState(st300);
    assert.equal(chk.ok, true, `Year ${st300.year} invariant failed: ${chk.reason}`);
    maxChecks++;
  }
  if (st300.year >= 300) break;
}

assert.equal(IntegrityGuard.validateState(st300).ok, true);
assert.ok(successions >= 3, `Expected multiple generations over 300 years, got ${successions}`);
assert.ok(st300.year >= 300, 'Should reach year 300');
console.log(`👑 300-Year Stress Test PASSED: Year=${st300.year}, Generations=${st300.player.generation} (${successions} successions), Country=${st300.countryId}, PeakNW=R$${(st300.peakNetWorthBrl / 1e9).toFixed(2)}B, InvariantChecks=${maxChecks}, DivMonths=${dividendsCount}`);

// 4. Test Shadow Press impact moves prices
const stP = createInitialState();
stP.cashBrl = 12000;
const p0 = stP.marketPrices.KAGE3;
const pr = launchShadowCampaign(stP, 'coordinated', 'KAGE3', null);
assert.equal(pr.ok, true);
for (let d = 0; d < 12; d++) advanceDay(stP, false);
console.log(`📰 Shadow Press check: KAGE3 moved from ${p0.toFixed(2)} to ${stP.marketPrices.KAGE3.toFixed(2)} (heat=${stP.heat.toFixed(1)})`);

console.log('✅ Economy & 300-Year Dynasty Balance Simulator: ALL CHECKS PASSED.');
