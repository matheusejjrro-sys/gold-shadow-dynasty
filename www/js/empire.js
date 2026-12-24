/**
 * Holdings, Supply Chains, Vertical Synergies & Rival Dynasty Warfare Engine.
 */

import { COUNTRY_BY_ID } from './data/countries.js';
import { RIVAL_DYNASTIES, SECTORS } from './data/markets.js';

export const SECTOR_BY_ID = Object.fromEntries(SECTORS.map((s) => [s.id, s]));

export function createInitialHolding() {
  return {
    founded: false,
    name: 'Shadow Holdings Global',
    foundCostUsd: 50000,
    subsidiaries: {}, // sectorId -> { level, valueUsd, totalYieldUsd }
    poisonPillDays: 0,
    controlledCountries: ['BR'],
  };
}

export function createInitialRivals() {
  return RIVAL_DYNASTIES.map((r) => ({
    id: r.id,
    name: r.name,
    origin: r.origin,
    emblem: r.emblem,
    color: r.color,
    focusSector: r.focusSector,
    aggression: r.aggression,
    wealthUsd: r.baseWealthUsd,
    relation: 0, // -100 hostile .. +100 allied
    truceDays: 0,
    desc: r.desc,
  }));
}

export function getHoldingUpgradeCostUsd(state, sectorId) {
  const sector = SECTOR_BY_ID[sectorId];
  if (!sector) return Infinity;
  const current = state.holding.subsidiaries[sectorId];
  const level = current ? current.level : 0;
  return Math.round(sector.baseCostUsd * Math.pow(2.15, level));
}

export function computeHoldingDailyYieldUsd(state, bookBonuses, traitMods) {
  if (!state.holding.founded) return { totalUsd: 0, synergyBonus: 0, breakdown: [] };
  const country = COUNTRY_BY_ID[state.countryId];
  const subs = state.holding.subsidiaries;
  let activeCount = 0;
  let synergyPairs = 0;
  const breakdown = [];
  let sum = 0;

  for (const sector of SECTORS) {
    const sub = subs[sector.id];
    if (!sub || sub.level <= 0) continue;
    activeCount++;
    const hasSynergy = subs[sector.synergyWith]?.level > 0;
    if (hasSynergy) synergyPairs++;
    const countryBonus = country?.sectorBonus?.[sector.id] || 1.0;
    const synergyMult = hasSynergy ? 1.18 : 1.0;
    const bookMult = 1 + (bookBonuses?.holdingYield || 0);
    const traitMult = 1 + (traitMods?.holdingYieldMult || 0);
    const dailyUsd = sub.valueUsd * sector.dailyYieldRate * countryBonus * synergyMult * bookMult * traitMult;
    sum += dailyUsd;
    breakdown.push({
      id: sector.id,
      name: sector.name,
      level: sub.level,
      dailyUsd,
      hasSynergy,
      countryBonus,
    });
  }

  return {
    totalUsd: sum,
    activeCount,
    synergyPairs,
    synergyBonus: synergyPairs * 18,
    breakdown,
  };
}

export function computeHoldingTotalValueUsd(state) {
  if (!state.holding?.subsidiaries) return 0;
  return Object.values(state.holding.subsidiaries).reduce((acc, s) => acc + (s?.valueUsd || 0), 0);
}

export function tickRivalsDaily(state) {
  const events = [];
  for (const rival of state.rivals) {
    if (rival.truceDays > 0) rival.truceDays--;
    // Organic growth/volatility of rival dynasties
    const drift = (Math.random() - 0.44) * 0.012;
    rival.wealthUsd = Math.max(250000, rival.wealthUsd * (1 + drift));
    if (state.holding.poisonPillDays > 0 && rival.relation < -30) {
      rival.relation = Math.min(0, rival.relation + 0.15);
    }
    // Slight relation drift toward neutral over long time
    if (rival.relation > 0) rival.relation = Math.max(0, rival.relation - 0.03);
    else if (rival.relation < -15) rival.relation = Math.min(-15, rival.relation + 0.02);
  }
  if (state.holding.poisonPillDays > 0) state.holding.poisonPillDays--;
  return events;
}

export function getRelationLabel(rel) {
  if (rel >= 45) return { text: 'Aliado Estratégico', cls: 'bull' };
  if (rel >= 15) return { text: 'Trégua Cordial', cls: 'gold' };
  if (rel > -20) return { text: 'Neutro', cls: 'muted' };
  if (rel > -55) return { text: 'Competidor Hostil', cls: 'warn' };
  return { text: 'Guerra Aberta', cls: 'bear' };
}
