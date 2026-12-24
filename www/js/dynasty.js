/**
 * Dynasty & 300-Year Succession Engine for 金 SHADOW.
 * Manages generational traits, aging, loyalty, death/retirement/abdication,
 * inheritance taxation by headquarters jurisdiction, Cofre Blindado transfer,
 * and the historical Family Chronicle.
 */

import { COUNTRY_BY_ID } from './data/countries.js';

export const DYNASTY_TRAITS = [
  {
    id: 'predator', name: 'Predador de Liquidez', icon: '⚡',
    mods: { tradeTaxCut: 0.15, minigameBonus: 0.20, healthDecayMult: 1.1 },
    desc: '+20% bônus em minigames de trabalho e -15% imposto sobre ganho de capital.',
  },
  {
    id: 'technocrat', name: 'Tecnocrata', icon: '◈',
    mods: { xpMult: 0.22, holdingYieldMult: 0.15, energyMaxBonus: 10 },
    desc: '+22% XP, +15% rendimento de holdings e +10 energia máxima.',
  },
  {
    id: 'tax_baron', name: 'Barão Fiscal', icon: '⚖',
    mods: { inheritCut: 0.25, exitTaxCut: 0.30, fxSpreadCut: 0.25 },
    desc: '-25% imposto de herança, -30% Exit Tax e -25% spread cambial.',
  },
  {
    id: 'media_shadow', name: 'Sombra Midiática', icon: '◉',
    mods: { pressPowerMult: 0.30, heatDecayBonus: 1.2, auditResist: 0.15 },
    desc: '+30% impacto da Shadow Press, -15% risco de auditoria e resfriamento rápido.',
  },
  {
    id: 'geopolitician', name: 'Estrategista Geopolítico', icon: '♛',
    mods: { visaCut: 0.20, rivalPowerMult: 0.25, bondYieldBonus: 0.015 },
    desc: '-20% custo de Golden Visa, +25% força contra rivais e +1.5% a.a. em títulos.',
  },
  {
    id: 'stoic', name: 'Patriarca Estóico', icon: '金',
    mods: { burnoutResist: 0.30, maxAgeBonus: 10, divYieldMult: 0.12 },
    desc: '+10 anos de longevidade, -30% desgaste de saúde e +12% dividendos.',
  },
];

export const TRAIT_BY_ID = Object.fromEntries(DYNASTY_TRAITS.map((t) => [t.id, t]));

const FIRST_NAMES = [
  'Henrique', 'Helena', 'Rafael', 'Valentina', 'Matheus', 'Camila', 'Eduardo', 'Beatriz',
  'Lorenzo', 'Sophia', 'Arthur', 'Isabela', 'Gabriel', 'Clara', 'Victor', 'Renata',
  'Alexandre', 'Lívia', 'Augusto', 'Marina', 'Dante', 'Cecília', 'Otávio', 'Aurora',
];

const TITLES = [
  'O Fundador das Sombras',
  'Arquitetura de Capital',
  'Guardão do Cofre',
  'Lobo de Dois Hemisférios',
  'Soberano dos Mercados',
  'Oráculo das Narrativas',
  'Barão da Liquidez',
  'Patriarca do Século',
];

export function pickRandom(arr) {
  return arr[Math.floor(Math.random() * arr.length)];
}

export function getBookBonuses(state) {
  const b = {
    divMult: 0, burnoutResist: 0, xpMult: 0, pressPower: 0,
    fxSpreadCut: 0, auditResist: 0, rivalDef: 0, exitTaxCut: 0,
    inheritCut: 0, heatDecay: 0, holdingYield: 0, maxAgeBonus: 0,
  };
  const owned = new Set(state.ownedBooks || []);
  // Imported lazily to avoid circular issues — passed directly from BOOKS lookup if needed
  return { owned, bonuses: b };
}

export function getEffectiveTrait(state) {
  return TRAIT_BY_ID[state.player?.traitId] || DYNASTY_TRAITS[0];
}

export function computeMaxAge(state, bookBonuses) {
  const trait = getEffectiveTrait(state);
  const clinicEraBonus = Math.min(26, Math.floor((state.year - 1) / 14)); // Longevity medicine improves over 300 years!
  return 76 + clinicEraBonus + (trait.mods.maxAgeBonus || 0) + (bookBonuses?.maxAgeBonus || 0);
}

export function generateHeirCandidates(state) {
  const nextGen = state.player.generation + 1;
  const shuffledTraits = [...DYNASTY_TRAITS].sort(() => Math.random() - 0.5).slice(0, 3);
  const usedNames = new Set();

  return shuffledTraits.map((trait, idx) => {
    let name = pickRandom(FIRST_NAMES);
    while (usedNames.has(name)) name = pickRandom(FIRST_NAMES);
    usedNames.add(name);
    const age = 20 + Math.floor(Math.random() * 14);
    const health = 82 + Math.floor(Math.random() * 17);
    const focus = 60 + Math.floor(Math.random() * 30);
    const loyalty = 68 + Math.floor(Math.random() * 31); // 68..98%
    const roleLabel = idx === 0 ? 'Primogênito Legítimo' : idx === 1 ? 'Prodígio da Holding' : 'Sombra Independente';
    const vaultCut = loyalty < 76 ? 0.08 : loyalty < 88 ? 0.03 : 0.0;
    return {
      id: `heir_${nextGen}_${idx}_${Date.now()}`,
      name: `${name} ${state.dynastyName}`,
      generation: nextGen,
      age,
      health,
      focus,
      loyalty,
      traitId: trait.id,
      roleLabel,
      vaultLeakPct: vaultCut,
    };
  });
}

export function computeSuccessionTax(state, bookBonuses, useOffshoreTrust = false) {
  const country = COUNTRY_BY_ID[state.countryId];
  const trait = getEffectiveTrait(state);
  const baseRate = country ? country.inheritanceTax : 0.08;
  const cuts = (trait.mods.inheritCut || 0) + (bookBonuses?.inheritCut || 0) + (useOffshoreTrust ? 0.35 : 0);
  const effectiveRate = Math.max(0, baseRate * (1 - Math.min(0.85, cuts)));
  return {
    baseRate,
    effectiveRate,
    countryName: country?.name || state.countryId,
    countryFlag: country?.flag || '',
  };
}

export function applySuccession(state, heir, cause, bookBonuses, useOffshoreTrust = false, netWorthBrl = 0) {
  const prev = state.player;
  const taxInfo = computeSuccessionTax(state, bookBonuses, useOffshoreTrust);

  // Record outgoing generation into chronicle
  const legacyEntry = {
    generation: prev.generation,
    name: prev.name,
    traitId: prev.traitId,
    title: prev.generation === 1 ? TITLES[0] : TITLES[(prev.generation - 1) % TITLES.length],
    yearsRuled: Math.max(1, state.year - (prev.startYear || 1)),
    startYear: prev.startYear || 1,
    endYear: state.year,
    ageAtEnd: Math.round(prev.age),
    cause,
    peakNetWorthBrl: Math.max(netWorthBrl, state.peakNetWorthBrl || 0),
    countryId: state.countryId,
  };
  state.chronicle = state.chronicle || [];
  state.chronicle.push(legacyEntry);

  // Inheritance tax applies ONLY to exposed liquid/unshielded cash + bonds (Cofre Blindado stays protected!)
  const taxRate = taxInfo.effectiveRate;
  const trustFeeBrl = useOffshoreTrust ? Math.min(state.cashBrl * 0.04, 150000) : 0;
  const exposedBrl = Math.max(0, state.cashBrl - trustFeeBrl);
  const taxBrl = exposedBrl * taxRate;
  const taxUsd = state.cashUsd * taxRate;
  const bondTaxUsd = state.bondsUsd * (taxRate * 0.5);

  state.cashBrl = Math.max(0, exposedBrl - taxBrl);
  state.cashUsd = Math.max(0, state.cashUsd - taxUsd);
  state.bondsUsd = Math.max(0, state.bondsUsd - bondTaxUsd);

  // Loyalty factor may siphon small fraction of Cofre Blindado to dissident relatives
  const vaultLeak = state.vaultUsd * (heir.vaultLeakPct || 0);
  state.vaultUsd = Math.max(0, state.vaultUsd - vaultLeak);

  // Slight cooling of regulatory heat on generational shift
  state.heat = Math.max(0, state.heat * 0.55);
  state.accountFreezeDays = 0;

  // Transfer mantle to chosen heir (keep accumulated Level partially via family education!)
  const keptLevel = Math.max(1, Math.floor(prev.level * 0.65) + 1);
  state.player = {
    name: heir.name,
    generation: heir.generation,
    age: heir.age,
    startYear: state.year,
    health: heir.health,
    maxHealth: 100,
    energy: 100,
    maxEnergy: 100 + (TRAIT_BY_ID[heir.traitId]?.mods?.energyMaxBonus || 0),
    focus: heir.focus,
    loyalty: heir.loyalty,
    traitId: heir.traitId,
    level: keptLevel,
    xp: 0,
    xpNext: Math.round(100 * Math.pow(1.36, keptLevel - 1)),
    careerIdx: Math.min(state.player.careerIdx, Math.max(0, keptLevel >= 4 ? state.player.careerIdx - 1 : 0)),
    burnoutDays: 0,
    readCount: state.player.readCount || 0,
    workCount: state.player.workCount || 0,
  };

  return {
    legacyEntry,
    taxRate,
    taxBrl,
    taxUsd,
    bondTaxUsd,
    trustFeeBrl,
    vaultLeak,
  };
}
