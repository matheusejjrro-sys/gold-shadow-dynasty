/**
 * Canonical game state, financial engine, market simulation, daily clock, FX,
 * Shadow Press, Library, Health/Burnout, and Dynasty orchestration for 金 SHADOW.
 */

import { COUNTRY_BY_ID, COUNTRIES, INITIAL_FX_RATES } from './data/countries.js';
import { ASSETS, ASSET_BY_TICKER, BOOKS, CAREERS, SHADOW_CAMPAIGNS } from './data/markets.js';
import { DILEMMA_EVENTS, MACRO_EVENTS, ROUTINE_HEADLINES } from './data/events.js';
import { IntegrityGuard } from './integrity.js';
import {
  applySuccession,
  computeMaxAge,
  computeSuccessionTax,
  DYNASTY_TRAITS,
  generateHeirCandidates,
  getEffectiveTrait,
  TRAIT_BY_ID,
} from './dynasty.js';
import {
  computeHoldingDailyYieldUsd,
  computeHoldingTotalValueUsd,
  createInitialHolding,
  createInitialRivals,
  getHoldingUpgradeCostUsd,
  SECTOR_BY_ID,
  tickRivalsDaily,
} from './empire.js';

export const MAX_DYNASTY_YEARS = 300;
export const STARTING_CASH_BRL = 150.00;
const HISTORY_LEN = 36;

export function createInitialState(founderName = 'Alexandre Shadow', dynastyName = 'Shadow') {
  const marketPrices = {};
  const marketHistory = {};
  const portfolio = {};
  for (const a of ASSETS) {
    marketPrices[a.ticker] = a.basePrice;
    // Generate realistic pre-history backwards from basePrice so Day 1 deltas look authentic
    const hist = new Array(HISTORY_LEN);
    hist[HISTORY_LEN - 1] = a.basePrice;
    let p = a.basePrice;
    for (let i = HISTORY_LEN - 2; i >= 0; i--) {
      const step = (Math.random() - 0.5) * a.vol * 0.7;
      p = Math.max(0.5, p / (1 + step));
      hist[i] = Number(p.toFixed(2));
    }
    marketHistory[a.ticker] = hist;
    portfolio[a.ticker] = { qty: 0, avgPrice: 0 };
  }

  return {
    version: 1,
    dynastyName,
    year: 1,
    month: 1,
    day: 1,
    totalDays: 1,
    countryId: 'BR',
    unlockedVisas: ['BR'],
    visaDiscountDays: 0,

    // Balances (start at exact R$ 150,00 on Year 1 Day 1)
    cashBrl: STARTING_CASH_BRL,
    cashUsd: 0,
    vaultUsd: 0, // Protected from direct inheritance tax on generational turn
    bondsUsd: 0, // Sovereign bonds earning local benchmark rate
    debtBrl: 0,

    // Macro / Regulatory
    fxRates: { ...INITIAL_FX_RATES },
    countryStabilityMod: {}, // countryId -> delta
    globalRateMod: 0,
    visaCostMult: 1.0,
    heat: 0, // Shadow Press regulatory heat 0..100
    accountFreezeDays: 0,

    // Player / Current Leader
    player: {
      name: founderName,
      generation: 1,
      age: 22,
      startYear: 1,
      health: 92,
      maxHealth: 100,
      energy: 100,
      maxEnergy: 100,
      focus: 35,
      loyalty: 100,
      traitId: 'predator',
      level: 1,
      xp: 0,
      xpNext: 100,
      careerIdx: 0,
      burnoutDays: 0,
      readCount: 0,
      workCount: 0,
    },

    // Progression & Systems
    ownedBooks: [],
    activeCampaigns: [], // { id, campaignId, targetTicker, targetRivalId, remainingDays, dailyImpact }
    activeMacroEvents: [], // { id, title, severity, remainingDays, headline }
    pendingSuccession: null, // null or { cause, candidates }
    pendingDilemma: null,
    victoryShown: false,
    sandboxMode: false,

    // Markets & Empire
    marketPrices,
    marketHistory,
    portfolio,
    holding: createInitialHolding(),
    rivals: createInitialRivals(),

    // History & News
    chronicle: [],
    newsLog: [
      {
        day: 1, year: 1, month: 1, severity: 'gold', tag: 'ORIGEM',
        text: 'Ano 1 — Dia 1. Com R$ 150,00 no bolso e uma moto velha, nasce a linhagem 金 SHADOW.',
      },
      {
        day: 1, year: 1, month: 1, severity: 'info', tag: 'MERCADO',
        text: '28 jurisdições abertas. B3 e mercados globais em operação com liquidez plena.',
      },
    ],
    stats: {
      totalDividendsBrl: 0,
      totalWorkBrl: 0,
      totalTrades: 0,
      totalPressOps: 0,
      totalMigrations: 0,
      totalMinigameWins: 0,
      auditsSurvived: 0,
    },
    peakNetWorthBrl: STARTING_CASH_BRL,
    netWorthHistory: [STARTING_CASH_BRL],
  };
}

export function getBookBonuses(state) {
  const b = {
    divMult: 0, burnoutResist: 0, xpMult: 0, pressPower: 0,
    fxSpreadCut: 0, auditResist: 0, rivalDef: 0, exitTaxCut: 0,
    inheritCut: 0, heatDecay: 0, holdingYield: 0, maxAgeBonus: 0,
  };
  for (const id of state.ownedBooks || []) {
    const book = BOOKS.find((x) => x.id === id);
    if (!book?.bonus) continue;
    for (const [k, v] of Object.entries(book.bonus)) {
      b[k] = (b[k] || 0) + v;
    }
  }
  return b;
}

export function getCountry(state) {
  return COUNTRY_BY_ID[state.countryId] || COUNTRY_BY_ID.BR;
}

export function getUsdRate(state) {
  return Math.max(0.5, state.fxRates?.USD || 5.55);
}

export function computePortfolioValueBrl(state) {
  let sum = 0;
  for (const a of ASSETS) {
    const pos = state.portfolio[a.ticker];
    if (pos && pos.qty > 0) {
      sum += pos.qty * (state.marketPrices[a.ticker] || a.basePrice);
    }
  }
  return sum;
}

export function computeNetWorthBrl(state) {
  const usd = getUsdRate(state);
  const stocks = computePortfolioValueBrl(state);
  const holdingBrl = computeHoldingTotalValueUsd(state) * usd;
  return Math.max(
    0,
    state.cashBrl
      + state.cashUsd * usd
      + state.vaultUsd * usd
      + state.bondsUsd * usd
      + stocks
      + holdingBrl
      - (state.debtBrl || 0)
  );
}

export function getEffectiveStability(state, countryId = state.countryId) {
  const c = COUNTRY_BY_ID[countryId];
  if (!c) return 50;
  return IntegrityGuard.clamp(c.politicalStability + (state.countryStabilityMod?.[countryId] || 0), 5, 100);
}

export function getEffectiveVisaCostUsd(state, targetCountryId) {
  const target = COUNTRY_BY_ID[targetCountryId];
  if (!target) return 0;
  const trait = getEffectiveTrait(state);
  const traitCut = trait.mods.visaCut || 0;
  const disc = state.visaDiscountDays > 0 ? 0.85 : 1.0;
  return Math.round(target.goldenVisaCostUsd * (state.visaCostMult || 1) * (1 - traitCut) * disc);
}

export function getFxSpread(state) {
  const trait = getEffectiveTrait(state);
  const books = getBookBonuses(state);
  const base = 0.018; // 1.8% institutional spread
  const cut = Math.min(0.75, (trait.mods.fxSpreadCut || 0) + (books.fxSpreadCut || 0));
  return Math.max(0.004, base * (1 - cut));
}

export function getCapitalGainsTaxRate(state) {
  const c = getCountry(state);
  const trait = getEffectiveTrait(state);
  const cut = trait.mods.tradeTaxCut || 0;
  return Math.max(0, c.capitalGainsTax * (1 - cut));
}

export function getEffectiveExitTaxRate(state) {
  const c = getCountry(state);
  const trait = getEffectiveTrait(state);
  const books = getBookBonuses(state);
  const cut = Math.min(0.85, (trait.mods.exitTaxCut || 0) + (books.exitTaxCut || 0));
  return Math.max(0, c.exitTax * (1 - cut));
}

export function pushNews(state, text, severity = 'info', tag = 'NOTÍCIA') {
  state.newsLog.unshift({
    day: state.day, month: state.month, year: state.year,
    severity, tag, text,
  });
  if (state.newsLog.length > 60) state.newsLog.length = 60;
}

export function grantXp(state, rawAmount) {
  const books = getBookBonuses(state);
  const trait = getEffectiveTrait(state);
  const mult = 1 + (books.xpMult || 0) + (trait.mods.xpMult || 0);
  const gained = Math.max(1, Math.round(rawAmount * mult));
  state.player.xp += gained;
  let leveledUp = false;
  while (state.player.xp >= state.player.xpNext && state.player.level < 200) {
    state.player.xp -= state.player.xpNext;
    state.player.level += 1;
    state.player.xpNext = Math.round(100 * Math.pow(1.36, state.player.level - 1));
    state.player.maxEnergy = 100 + (trait.mods.energyMaxBonus || 0) + Math.min(40, Math.floor(state.player.level / 2) * 2);
    state.player.energy = Math.min(state.player.maxEnergy, state.player.energy + 30);
    leveledUp = true;
  }
  return { gained, leveledUp, level: state.player.level };
}

export function getAvailableCareerIdx(state) {
  let max = 0;
  for (let i = 0; i < CAREERS.length; i++) {
    const c = CAREERS[i];
    if (state.player.level >= c.levelReq && state.player.focus >= c.focusReq) {
      max = i;
    }
  }
  return max;
}

export function performWorkShift(state, careerId, minigameBonusMult = 1.0) {
  if (state.pendingSuccession) return { ok: false, msg: 'Conclua o Conselho de Sucessão primeiro.' };
  const idx = CAREERS.findIndex((c) => c.id === careerId);
  if (idx < 0) return { ok: false, msg: 'Cargo inválido.' };
  const career = CAREERS[idx];
  if (state.player.level < career.levelReq || state.player.focus < career.focusReq) {
    return { ok: false, msg: `Requer Nv ${career.levelReq} e Foco ${career.focusReq}.` };
  }
  if (state.player.energy < career.energyCost) {
    return { ok: false, msg: 'Energia insuficiente! Avance o dia ou descanse na Biblioteca.' };
  }

  state.player.careerIdx = idx;
  const books = getBookBonuses(state);
  const trait = getEffectiveTrait(state);
  const country = getCountry(state);
  const burnResist = Math.min(0.65, (books.burnoutResist || 0) + (trait.mods.burnoutResist || 0));
  const healthDecay = career.healthCost * (1 - burnResist) * (trait.mods.healthDecayMult || 1.0);

  // Career pays slightly more in higher-income countries (capped softly so early game stays crisp)
  const localPayBoost = country.id === 'BR' ? 1 : (1 + Math.min(0.85, (100 - country.warSanctionRisk) / 220));
  const grossBrl = career.payBrl * localPayBoost * minigameBonusMult * (1 + Math.min(1.5, state.player.focus / 140));
  const taxBrl = grossBrl * country.incomeTax;
  const netBrl = grossBrl - taxBrl;

  state.cashBrl += netBrl;
  state.stats.totalWorkBrl += netBrl;
  state.player.energy = Math.max(0, state.player.energy - career.energyCost);
  state.player.health = Math.max(0, state.player.health - healthDecay);
  state.player.workCount = (state.player.workCount || 0) + 1;

  const xpRes = grantXp(state, career.xpGain * minigameBonusMult);
  if (state.player.health <= 18) {
    state.player.burnoutDays++;
  }
  updatePeakNetWorth(state);
  return {
    ok: true,
    grossBrl, taxBrl, netBrl,
    healthLoss: healthDecay,
    xp: xpRes.gained,
    leveledUp: xpRes.leveledUp,
    career,
  };
}

export function tradeAsset(state, ticker, side, qtyRaw) {
  if (state.accountFreezeDays > 0) {
    return { ok: false, msg: `Conta bloqueada por auditoria (${state.accountFreezeDays}d restantes).` };
  }
  const asset = ASSET_BY_TICKER[ticker];
  if (!asset) return { ok: false, msg: 'Ativo desconhecido.' };
  const qty = Math.floor(Number(qtyRaw));
  if (!Number.isFinite(qty) || qty <= 0) return { ok: false, msg: 'Quantidade inválida.' };

  const price = state.marketPrices[ticker];
  const pos = state.portfolio[ticker] || { qty: 0, avgPrice: 0 };

  // Liquidity slippage scales with large order size
  const grossBase = qty * price;
  const slippage = Math.min(0.035, (grossBase / (1000000 * asset.liquidity)) * 0.02);

  if (side === 'buy') {
    const execPrice = price * (1 + slippage);
    const totalCost = qty * execPrice;
    if (totalCost > state.cashBrl + 1e-6) {
      return { ok: false, msg: 'Saldo em BRL insuficiente.' };
    }
    state.cashBrl = Math.max(0, state.cashBrl - totalCost);
    const newQty = pos.qty + qty;
    const newAvg = (pos.qty * pos.avgPrice + qty * execPrice) / newQty;
    state.portfolio[ticker] = { qty: newQty, avgPrice: newAvg };
    state.stats.totalTrades++;
    grantXp(state, Math.min(18, 2 + Math.floor(Math.log10(Math.max(10, totalCost)))));
    return { ok: true, side: 'buy', ticker, qty, execPrice, totalCost, tax: 0, profit: 0 };
  }

  // SELL
  if (qty > pos.qty) return { ok: false, msg: 'Quantidade superior à posição em carteira.' };
  const execPrice = price * (1 - slippage);
  const grossProceeds = qty * execPrice;
  const costBasis = qty * pos.avgPrice;
  const profit = grossProceeds - costBasis;
  const taxRate = getCapitalGainsTaxRate(state);
  const tax = profit > 0 ? profit * taxRate : 0;
  const netProceeds = grossProceeds - tax;

  state.cashBrl += netProceeds;
  const remQty = pos.qty - qty;
  state.portfolio[ticker] = { qty: remQty, avgPrice: remQty === 0 ? 0 : pos.avgPrice };
  state.stats.totalTrades++;
  if (profit > 0) grantXp(state, Math.min(25, 3 + Math.floor(Math.log10(Math.max(10, profit)))));
  updatePeakNetWorth(state);
  return { ok: true, side: 'sell', ticker, qty, execPrice, grossProceeds, tax, profit, netProceeds };
}

export function tradeBonds(state, side, amountUsdRaw) {
  const amountUsd = Number(amountUsdRaw);
  if (!Number.isFinite(amountUsd) || amountUsd <= 0) return { ok: false, msg: 'Valor inválido.' };
  if (side === 'buy') {
    if (amountUsd > state.cashUsd + 1e-6) return { ok: false, msg: 'Saldo em USD insuficiente.' };
    state.cashUsd = Math.max(0, state.cashUsd - amountUsd);
    state.bondsUsd += amountUsd;
    return { ok: true, side, amountUsd };
  }
  if (amountUsd > state.bondsUsd + 1e-6) return { ok: false, msg: 'Posição em títulos insuficiente.' };
  state.bondsUsd = Math.max(0, state.bondsUsd - amountUsd);
  state.cashUsd += amountUsd;
  return { ok: true, side, amountUsd };
}

export function convertFx(state, direction, amountRaw) {
  const amount = Number(amountRaw);
  if (!Number.isFinite(amount) || amount <= 0) return { ok: false, msg: 'Valor inválido.' };
  const rate = getUsdRate(state);
  const spread = getFxSpread(state);

  if (direction === 'brl_to_usd') {
    if (amount > state.cashBrl + 1e-6) return { ok: false, msg: 'Saldo BRL insuficiente.' };
    const usdOut = (amount / rate) * (1 - spread);
    state.cashBrl = Math.max(0, state.cashBrl - amount);
    state.cashUsd += usdOut;
    return { ok: true, direction, spent: amount, received: usdOut, spread, rate };
  }
  if (amount > state.cashUsd + 1e-6) return { ok: false, msg: 'Saldo USD insuficiente.' };
  const brlOut = (amount * rate) * (1 - spread);
  state.cashUsd = Math.max(0, state.cashUsd - amount);
  state.cashBrl += brlOut;
  return { ok: true, direction, spent: amount, received: brlOut, spread, rate };
}

export function transferVault(state, direction, amountUsdRaw) {
  const amt = Number(amountUsdRaw);
  if (!Number.isFinite(amt) || amt <= 0) return { ok: false, msg: 'Valor inválido.' };
  if (direction === 'deposit') {
    if (amt > state.cashUsd + 1e-6) return { ok: false, msg: 'Saldo USD insuficiente.' };
    state.cashUsd = Math.max(0, state.cashUsd - amt);
    state.vaultUsd += amt;
    return { ok: true, direction, amt };
  }
  if (amt > state.vaultUsd + 1e-6) return { ok: false, msg: 'Saldo no Cofre insuficiente.' };
  state.vaultUsd = Math.max(0, state.vaultUsd - amt);
  state.cashUsd += amt;
  return { ok: true, direction, amt };
}

export function migrateToCountry(state, targetCountryId) {
  const target = COUNTRY_BY_ID[targetCountryId];
  if (!target) return { ok: false, msg: 'Jurisdição inválida.' };
  if (state.countryId === targetCountryId) return { ok: false, msg: 'Você já reside nesta jurisdição.' };

  const alreadyUnlocked = state.unlockedVisas.includes(targetCountryId);
  const visaCostUsd = alreadyUnlocked ? 0 : getEffectiveVisaCostUsd(state, targetCountryId);
  const exitRate = getEffectiveExitTaxRate(state);
  const usdRate = getUsdRate(state);
  const liquidUsdEq = state.cashUsd + state.cashBrl / usdRate;
  const exitFeeUsd = liquidUsdEq * exitRate;
  const totalReqUsd = visaCostUsd + exitFeeUsd;

  if (state.cashUsd < totalReqUsd) {
    // Allow paying shortfall in BRL automatically if enough combined liquidity
    const neededBrl = (totalReqUsd - state.cashUsd) * usdRate * 1.01;
    if (state.cashBrl < neededBrl) {
      return { ok: false, msg: `Liquidez insuficiente. Necessário ~US$ ${totalReqUsd.toLocaleString('pt-BR', { maximumFractionDigits: 0 })} (Visto + Exit Tax).` };
    }
    state.cashBrl = Math.max(0, state.cashBrl - neededBrl);
    state.cashUsd = 0;
  } else {
    state.cashUsd = Math.max(0, state.cashUsd - totalReqUsd);
  }

  state.countryId = targetCountryId;
  if (!alreadyUnlocked) state.unlockedVisas.push(targetCountryId);
  if (!state.holding.controlledCountries.includes(targetCountryId)) {
    state.holding.controlledCountries.push(targetCountryId);
  }
  state.stats.totalMigrations++;
  grantXp(state, alreadyUnlocked ? 40 : 180);
  pushNews(state, `Residência fiscal transferida para ${target.flag} ${target.name} (Exit Tax efetivo: ${(exitRate * 100).toFixed(1)}%).`, 'gold', 'DIPLOMACIA');
  return { ok: true, target, visaCostUsd, exitFeeUsd, exitRate };
}

export function launchShadowCampaign(state, campaignId, targetTicker = null, targetRivalId = null) {
  const camp = SHADOW_CAMPAIGNS.find((c) => c.id === campaignId);
  if (!camp) return { ok: false, msg: 'Campanha inválida.' };

  const cost = Math.round(camp.costBaseBrl * (1 + state.player.level * 0.08));
  if (state.cashBrl < cost) return { ok: false, msg: `Custo de R$ ${cost.toLocaleString('pt-BR')} excede o caixa BRL.` };

  const books = getBookBonuses(state);
  const trait = getEffectiveTrait(state);
  const powerMult = 1 + (books.pressPower || 0) + (trait.mods.pressPowerMult || 0);

  state.cashBrl = Math.max(0, state.cashBrl - cost);
  state.stats.totalPressOps++;

  if (camp.direction === 'cool') {
    state.heat = IntegrityGuard.clamp(state.heat + camp.heatAdd, 0, 100);
    pushNews(state, `Shadow Press publicou desmentido editorial. Calor regulatório reduzido para ${Math.round(state.heat)}%.`, 'bull', 'SHADOW PRESS');
    grantXp(state, 35);
    return { ok: true, camp, cost, impact: 0 };
  }

  // Amplify impact softly by power bonuses
  const totalImpact = camp.targetImpact * powerMult;
  state.heat = IntegrityGuard.clamp(state.heat + camp.heatAdd, 0, 100);

  if (targetTicker && ASSET_BY_TICKER[targetTicker]) {
    state.activeCampaigns.push({
      id: `cmp_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      campaignId,
      targetTicker,
      targetRivalId: null,
      remainingDays: camp.durationDays,
      dailyImpact: totalImpact / camp.durationDays,
    });
    const dirWord = camp.targetImpact >= 0 ? 'alta' : 'queda';
    pushNews(state, `EXCLUSIVO SHADOW PRESS: "${camp.name}" iniciada contra ${targetTicker} (alvo ${camp.tag} em ${dirWord}).`, 'gold', 'SHADOW PRESS');
  } else if (targetRivalId) {
    const rival = state.rivals.find((r) => r.id === targetRivalId);
    if (rival) {
      const dmg = Math.max(0.04, Math.min(0.22, Math.abs(totalImpact) * 0.55));
      rival.wealthUsd = Math.max(150000, rival.wealthUsd * (1 - dmg));
      rival.relation = Math.max(-100, rival.relation - 24);
      pushNews(state, `CAMPANHA HOSTIL: Dossiê contra ${rival.name} provoca sangria de ${(dmg * 100).toFixed(1)}% em seus ativos!`, 'gold', 'SHADOW PRESS');
    }
  }

  grantXp(state, Math.round(45 + camp.heatAdd * 1.4));

  // Immediate investigation risk if heat surges above 65
  const auditResist = Math.min(0.55, (books.auditResist || 0) + (trait.mods.auditResist || 0));
  if (state.heat > 68 && Math.random() < ((state.heat - 55) / 100) * (1 - auditResist)) {
    const fine = Math.round(Math.min(state.cashBrl * 0.14, 45000 + cost * 1.6));
    state.cashBrl = Math.max(0, state.cashBrl - fine);
    state.accountFreezeDays = Math.max(state.accountFreezeDays, 3);
    pushNews(state, `ALERTA REGULATÓRIO: Investigação aplicada! Multa de R$ ${fine.toLocaleString('pt-BR')} e pregão bloqueado por 3 dias.`, 'alert', 'REGULADOR');
    return { ok: true, camp, cost, impact: totalImpact, fined: fine, frozen: 3 };
  }

  return { ok: true, camp, cost, impact: totalImpact, fined: 0, frozen: 0 };
}

export function performLibraryAction(state, action) {
  const books = getBookBonuses(state);
  const trait = getEffectiveTrait(state);
  const burnResist = Math.min(0.65, (books.burnoutResist || 0) + (trait.mods.burnoutResist || 0));

  if (action === 'coffee_study') {
    const cost = 18;
    if (state.cashBrl < cost) return { ok: false, msg: 'Café especial custa R$ 18,00.' };
    if (state.player.energy < 14) return { ok: false, msg: 'Energia insuficiente para leitura profunda.' };
    state.cashBrl -= cost;
    state.player.energy = Math.max(0, state.player.energy - 14);
    state.player.focus = Math.min(100, state.player.focus + 12);
    const hl = 2.2 * (1 - burnResist);
    state.player.health = Math.max(0, state.player.health - hl);
    state.player.readCount = (state.player.readCount || 0) + 1;
    const xp = grantXp(state, 36);
    return { ok: true, msg: `Ciclo Café + Leitura concluído: +12 Foco, +${xp.gained} XP (-${hl.toFixed(1)} saúde).`, leveledUp: xp.leveledUp };
  }

  if (action === 'meditate') {
    state.player.energy = Math.min(state.player.maxEnergy, state.player.energy + 35);
    state.player.health = Math.min(100, state.player.health + 6);
    state.player.focus = Math.min(100, state.player.focus + 4);
    state.player.burnoutDays = Math.max(0, state.player.burnoutDays - 1);
    return { ok: true, msg: 'Silêncio e descanso: +35 Energia, +6 Saúde, +4 Foco.' };
  }

  if (action === 'clinic') {
    const cost = Math.round(280 + state.player.level * 180 + Math.min(25000, computeNetWorthBrl(state) * 0.004));
    if (state.cashBrl < cost) return { ok: false, msg: `Clínica privada requer R$ ${cost.toLocaleString('pt-BR')}.` };
    state.cashBrl -= cost;
    state.player.health = Math.min(100, state.player.health + 34);
    state.player.energy = state.player.maxEnergy;
    state.player.burnoutDays = 0;
    return { ok: true, msg: `Recuperação médica completa (-R$ ${cost.toLocaleString('pt-BR')}): +34 Saúde e Energia máxima.` };
  }

  if (action === 'buy_book') {
    // Handled by buyBook()
  }
  return { ok: false, msg: 'Ação desconhecida.' };
}

export function buyBook(state, bookId) {
  const book = BOOKS.find((b) => b.id === bookId);
  if (!book) return { ok: false, msg: 'Obra inválida.' };
  if (state.ownedBooks.includes(bookId)) return { ok: false, msg: 'Obra já está no seu acervo.' };
  if (state.cashBrl < book.costBrl) return { ok: false, msg: `Necessário R$ ${book.costBrl.toLocaleString('pt-BR')}.` };
  state.cashBrl -= book.costBrl;
  state.ownedBooks.push(bookId);
  state.player.focus = Math.min(100, state.player.focus + 8);
  const xp = grantXp(state, 55);
  pushNews(state, `Acervo dinástico ampliado: "${book.title}" incorporado à Biblioteca.`, 'gold', 'BIBLIOTECA');
  return { ok: true, book, xp: xp.gained, leveledUp: xp.leveledUp };
}

export function foundHolding(state, customName) {
  if (state.holding.founded) return { ok: false, msg: 'Holding já constituída.' };
  const costUsd = state.holding.foundCostUsd;
  if (state.cashUsd < costUsd) return { ok: false, msg: `Requer US$ ${costUsd.toLocaleString('pt-BR')} em moeda forte.` };
  state.cashUsd -= costUsd;
  state.holding.founded = true;
  if (customName && customName.trim().length >= 3) {
    state.holding.name = customName.trim().slice(0, 36);
  }
  grantXp(state, 420);
  pushNews(state, `Nasce o império: ${state.holding.name} é registrada oficialmente em ${getCountry(state).name}!`, 'gold', 'IMPÉRIO');
  return { ok: true, costUsd };
}

export function upgradeSubsidiary(state, sectorId) {
  if (!state.holding.founded) return { ok: false, msg: 'Constitua sua Holding primeiro.' };
  const sector = SECTOR_BY_ID[sectorId];
  if (!sector) return { ok: false, msg: 'Setor inválido.' };
  const current = state.holding.subsidiaries[sectorId] || { level: 0, valueUsd: 0, totalYieldUsd: 0 };
  if (current.level >= 10) return { ok: false, msg: 'Setor já está no nível soberano máximo (Nv 10).' };
  const costUsd = getHoldingUpgradeCostUsd(state, sectorId);
  if (state.cashUsd < costUsd) return { ok: false, msg: `Requer US$ ${costUsd.toLocaleString('pt-BR')}.` };

  state.cashUsd -= costUsd;
  current.level += 1;
  current.valueUsd = (current.valueUsd || 0) + costUsd * 1.12;
  state.holding.subsidiaries[sectorId] = current;
  grantXp(state, 160 * current.level);
  pushNews(state, `${state.holding.name} expandiu ${sector.name} para Nv ${current.level}.`, 'bull', 'HOLDING');
  return { ok: true, sector, level: current.level, costUsd };
}

export function rivalDiplomacy(state, rivalId, action) {
  const rival = state.rivals.find((r) => r.id === rivalId);
  if (!rival) return { ok: false, msg: 'Rival inválido.' };
  const costUsd = action === 'truce' ? 18000 : action === 'poison_pill' ? 35000 : 28000;
  if (state.cashUsd < costUsd) return { ok: false, msg: `Operação requer US$ ${costUsd.toLocaleString('pt-BR')}.` };
  state.cashUsd -= costUsd;

  if (action === 'truce') {
    rival.truceDays = 30;
    rival.relation = Math.min(100, rival.relation + 26);
    pushNews(state, `Acordo de trégua assinado com ${rival.name} por 30 dias.`, 'gold', 'DIPLOMACIA');
    return { ok: true, msg: `Trégua de 30 dias com ${rival.name}.` };
  }
  if (action === 'poison_pill') {
    state.holding.poisonPillDays = 45;
    pushNews(state, `Defesa Poison Pill ativada em ${state.holding.name} (45 dias contra hostilidades).`, 'bull', 'DEFESA');
    return { ok: true, msg: 'Defesa anti-hostilidade ativa por 45 dias.' };
  }
  // Hostile raid
  const books = getBookBonuses(state);
  const trait = getEffectiveTrait(state);
  const power = 1 + (books.rivalDef || 0) + (trait.mods.rivalPowerMult || 0);
  const stealUsd = Math.round(Math.min(rival.wealthUsd * 0.045, costUsd * 1.65 * power));
  rival.wealthUsd = Math.max(200000, rival.wealthUsd - stealUsd);
  rival.relation = Math.max(-100, rival.relation - 32);
  state.cashUsd += stealUsd;
  state.heat = IntegrityGuard.clamp(state.heat + 12, 0, 100);
  grantXp(state, 220);
  pushNews(state, `Ataque de arbitragem contra ${rival.name}: ganho líquido de US$ ${Math.round(stealUsd - costUsd).toLocaleString('pt-BR')}!`, 'gold', 'GUERRA');
  return { ok: true, msg: `Ataque executado! Retorno bruto US$ ${stealUsd.toLocaleString('pt-BR')}.` };
}

export function resolveDilemmaChoice(state, choiceId) {
  const dil = state.pendingDilemma;
  if (!dil) return { ok: false, msg: 'Nenhum evento pendente.' };
  let outcome = '';
  const nw = computeNetWorthBrl(state);

  if (dil.id === 'central_bank_audit') {
    if (choiceId === 'settle') {
      const fine = Math.round(state.cashBrl * 0.06);
      state.cashBrl = Math.max(0, state.cashBrl - fine);
      state.heat = Math.max(0, state.heat - 35);
      state.stats.auditsSurvived++;
      outcome = `Acordo encerrado por R$ ${fine.toLocaleString('pt-BR')}. Calor reduzido em -35.`;
    } else if (choiceId === 'lawyers') {
      const fee = Math.round(Math.min(state.cashBrl * 0.03, 18000));
      state.cashBrl = Math.max(0, state.cashBrl - fee);
      if (Math.random() < 0.65) {
        state.heat = Math.max(0, state.heat - 25);
        state.stats.auditsSurvived++;
        outcome = `Advogados arquivaram o processo (-R$ ${fee.toLocaleString('pt-BR')}).`;
      } else {
        state.accountFreezeDays = 4;
        outcome = `Recurso negado! Conta congelada por 4 dias (-R$ ${fee.toLocaleString('pt-BR')}).`;
      }
    } else {
      state.heat = IntegrityGuard.clamp(state.heat + 15, 0, 100);
      if (Math.random() < 0.50) {
        grantXp(state, 250);
        state.heat = Math.max(0, state.heat - 20);
        outcome = 'Contra-ataque midiático venceu! Pressão recuou e você ganhou +250 XP.';
      } else {
        const fine = Math.round(state.cashBrl * 0.12);
        state.cashBrl = Math.max(0, state.cashBrl - fine);
        state.accountFreezeDays = 5;
        outcome = `Contra-ataque fracassou! Multa de R$ ${fine.toLocaleString('pt-BR')} e 5 dias de bloqueio.`;
      }
    }
  } else if (dil.id === 'insider_tip') {
    const pick = ASSETS[Math.floor(Math.random() * 8)];
    if (choiceId === 'leak_profit') {
      state.marketPrices[pick.ticker] = Number((state.marketPrices[pick.ticker] * 1.09).toFixed(2));
      state.heat = IntegrityGuard.clamp(state.heat + 10, 0, 100);
      grantXp(state, 95);
      outcome = `Nota publicada! ${pick.ticker} saltou +9%. (+10 calor, +95 XP).`;
    } else if (choiceId === 'sell_info') {
      const cash = Math.round(180 + state.player.level * 240);
      state.cashBrl += cash;
      outcome = `Dossiê vendido discretamente por R$ ${cash.toLocaleString('pt-BR')} (+0 calor).`;
    } else {
      state.heat = Math.max(0, state.heat - 10);
      state.player.focus = Math.min(100, state.player.focus + 10);
      outcome = 'Dossiê destruído. -10 calor e +10 foco.';
    }
  } else if (dil.id === 'rival_bid') {
    const rival = state.rivals[Math.floor(Math.random() * state.rivals.length)];
    if (choiceId === 'defend') {
      const cost = Math.round(Math.min(state.cashBrl * 0.04, 15000));
      state.cashBrl = Math.max(0, state.cashBrl - cost);
      rival.wealthUsd *= 0.985;
      outcome = `Defesa executada contra ${rival.name} (-R$ ${cost.toLocaleString('pt-BR')}).`;
    } else if (choiceId === 'counter_short') {
      state.heat = IntegrityGuard.clamp(state.heat + 12, 0, 100);
      rival.wealthUsd *= 0.96;
      rival.relation = Math.max(-100, rival.relation - 18);
      grantXp(state, 130);
      outcome = `Retaliação atingiu ${rival.name}! (+130 XP, +12 calor).`;
    } else {
      rival.truceDays = 30;
      rival.relation = Math.min(100, rival.relation + 15);
      outcome = `Trégua negociada com ${rival.name} por 30 dias.`;
    }
  } else if (dil.id === 'medical_alert') {
    if (choiceId === 'clinic') {
      const cost = Math.round(Math.min(state.cashBrl * 0.08, Math.max(120, nw * 0.015)));
      state.cashBrl = Math.max(0, state.cashBrl - cost);
      state.player.health = Math.min(100, state.player.health + 28);
      state.player.energy = Math.min(state.player.maxEnergy, state.player.energy + 45);
      state.player.burnoutDays = 0;
      outcome = `Tratamento concluído (-R$ ${cost.toLocaleString('pt-BR')}). +28 Saúde, +45 Energia.`;
    } else if (choiceId === 'rest') {
      state.player.health = Math.min(100, state.player.health + 14);
      state.player.energy = Math.min(state.player.maxEnergy, state.player.energy + 35);
      state.player.focus = Math.max(0, state.player.focus - 15);
      outcome = 'Repouso forçado: +14 Saúde, +35 Energia, -15 Foco.';
    } else {
      state.player.energy = Math.min(state.player.maxEnergy, state.player.energy + 25);
      state.player.focus = Math.min(100, state.player.focus + 8);
      state.player.health = Math.max(5, state.player.health - 12);
      outcome = 'Adrenalina pura: +25 Energia, +8 Foco, -12 Saúde.';
    }
  } else if (dil.id === 'offshore_offer') {
    if (choiceId === 'vault_boost') {
      const brlAmt = Math.min(state.cashBrl * 0.25, 250000);
      const usdAdd = brlAmt / getUsdRate(state);
      state.cashBrl = Math.max(0, state.cashBrl - brlAmt);
      state.vaultUsd += usdAdd;
      outcome = `US$ ${usdAdd.toLocaleString('pt-BR', { maximumFractionDigits: 0 })} blindados no Cofre sem spread!`;
    } else if (choiceId === 'discount_visa') {
      state.visaDiscountDays = 30;
      outcome = 'Voucher diplomático ativo: -15% no custo de Golden Visa por 30 dias.';
    } else {
      state.player.focus = Math.min(100, state.player.focus + 12);
      state.heat = Math.max(0, state.heat - 5);
      outcome = 'Liquidez preservada: +12 Foco, -5 calor.';
    }
  }

  state.pendingDilemma = null;
  pushNews(state, outcome, 'gold', dil.badge);
  return { ok: true, outcome };
}

export function triggerSuccessionCouncil(state, cause = 'Abdicação Voluntária') {
  if (state.pendingSuccession) return state.pendingSuccession;
  const candidates = generateHeirCandidates(state);
  state.pendingSuccession = { cause, candidates };
  return state.pendingSuccession;
}

export function confirmSuccession(state, heirId, useOffshoreTrust = false) {
  if (!state.pendingSuccession) return { ok: false, msg: 'Nenhum conselho aberto.' };
  const heir = state.pendingSuccession.candidates.find((c) => c.id === heirId) || state.pendingSuccession.candidates[0];
  const cause = state.pendingSuccession.cause;
  const books = getBookBonuses(state);
  const nw = computeNetWorthBrl(state);
  const res = applySuccession(state, heir, cause, books, useOffshoreTrust, nw);
  state.pendingSuccession = null;
  const trait = TRAIT_BY_ID[heir.traitId];
  pushNews(
    state,
    `VIRADA DE GERAÇÃO (G${heir.generation}): ${heir.name} assume o trono com traço "${trait.name}". Imposto sucessório: ${(res.taxRate * 100).toFixed(1)}%.`,
    'gold',
    'DINASTIA'
  );
  return { ok: true, heir, trait, ...res };
}

export function updatePeakNetWorth(state) {
  const nw = computeNetWorthBrl(state);
  if (nw > (state.peakNetWorthBrl || 0)) {
    state.peakNetWorthBrl = nw;
  }
  return nw;
}

/**
 * Advances simulation by 1 day:
 * - Markets, FII dividends, Sovereign Bond coupons, Holding yield, FX rates
 * - Shadow Press campaigns & Regulatory heat decay
 * - Macro shocks, Dilemmas, Rival dynasty AI
 * - Energy recovery, Aging (monthly/annual), Burnout & Death/Succession check
 */
export function advanceDay(state, allowEvents = true) {
  if (state.pendingSuccession) {
    return { blocked: true, reason: 'succession', events: [] };
  }
  if (state.pendingDilemma && allowEvents) {
    return { blocked: true, reason: 'dilemma', events: [] };
  }

  const events = [];
  const books = getBookBonuses(state);
  const trait = getEffectiveTrait(state);
  const country = getCountry(state);

  // Calendar tick (30-day months, 360-day game year for crisp generational pacing!)
  state.totalDays += 1;
  state.day += 1;
  let newMonth = false;
  let newYear = false;
  if (state.day > 30) {
    state.day = 1;
    state.month += 1;
    newMonth = true;
    if (state.month > 12) {
      state.month = 1;
      state.year += 1;
      newYear = true;
    }
  }

  // Cooldowns
  if (state.accountFreezeDays > 0) state.accountFreezeDays--;
  if (state.visaDiscountDays > 0) state.visaDiscountDays--;
  state.heat = IntegrityGuard.clamp(
    state.heat - (0.8 + (books.heatDecay || 0) + (trait.mods.heatDecayBonus || 0)),
    0,
    100
  );

  // 1) Shadow Press active campaign impacts
  const campaignDelta = {};
  const nextCampaigns = [];
  for (const camp of state.activeCampaigns) {
    campaignDelta[camp.targetTicker] = (campaignDelta[camp.targetTicker] || 0) + camp.dailyImpact;
    camp.remainingDays -= 1;
    if (camp.remainingDays > 0) nextCampaigns.push(camp);
  }
  state.activeCampaigns = nextCampaigns;

  // 2) Active macro events tick
  const nextMacros = [];
  for (const ev of state.activeMacroEvents) {
    ev.remainingDays -= 1;
    if (ev.remainingDays > 0) nextMacros.push(ev);
  }
  state.activeMacroEvents = nextMacros;
  if (state.activeMacroEvents.length === 0) {
    state.visaCostMult += (1.0 - state.visaCostMult) * 0.15;
  }

  // 3) Random macro shock trigger (~3.5% per day when quiet)
  if (allowEvents && state.activeMacroEvents.length < 2 && Math.random() < 0.032) {
    const ev = MACRO_EVENTS[Math.floor(Math.random() * MACRO_EVENTS.length)];
    state.activeMacroEvents.push({
      id: ev.id, title: ev.title, severity: ev.severity,
      remainingDays: ev.durationDays, headline: ev.headline,
    });
    if (ev.assetMult) {
      for (const [tk, mult] of Object.entries(ev.assetMult)) {
        if (state.marketPrices[tk]) {
          state.marketPrices[tk] = Math.max(0.5, Number((state.marketPrices[tk] * mult).toFixed(2)));
        }
      }
    }
    if (ev.fxShock) {
      for (const [cur, mult] of Object.entries(ev.fxShock)) {
        if (state.fxRates[cur]) {
          state.fxRates[cur] = IntegrityGuard.clamp(state.fxRates[cur] * mult, 0.0005, 500);
        }
      }
    }
    if (ev.visaMult) {
      state.visaCostMult = IntegrityGuard.clamp(state.visaCostMult * ev.visaMult, 0.65, 1.65);
    }
    if (ev.rateDelta) {
      state.globalRateMod = IntegrityGuard.clamp(state.globalRateMod + ev.rateDelta, -0.04, 0.08);
    }
    pushNews(state, `${ev.title.toUpperCase()}: ${ev.headline}`, ev.severity, 'MACRO');
    events.push({ type: 'macro', event: ev });
  } else if (Math.random() < 0.18) {
    // Routine ticker flavor
    pushNews(state, ROUTINE_HEADLINES[Math.floor(Math.random() * ROUTINE_HEADLINES.length)], 'info', 'MERCADO');
  }

  // 4) Daily market price step (geometric random walk + mean reversion + Shadow Press bias)
  for (const a of ASSETS) {
    const cur = state.marketPrices[a.ticker] || a.basePrice;
    const z = (Math.random() + Math.random() + Math.random() - 1.5) * 1.15;
    const pressBias = campaignDelta[a.ticker] || 0;
    const revert = Math.log(a.basePrice / cur) * 0.003;
    const pct = a.drift + revert + z * a.vol * 0.65 + pressBias;
    const next = Math.max(1.0, Math.min(a.basePrice * 120, Number((cur * (1 + pct)).toFixed(2))));
    state.marketPrices[a.ticker] = next;
    const hist = state.marketHistory[a.ticker] || [];
    hist.push(next);
    if (hist.length > HISTORY_LEN) hist.shift();
    state.marketHistory[a.ticker] = hist;
  }

  // 5) Daily FX rate gentle drift around base parity
  for (const c of COUNTRIES) {
    if (c.currency === 'BRL') {
      state.fxRates.BRL = 1.0;
      continue;
    }
    const cur = state.fxRates[c.currency] || c.fxToBrl;
    const vol = c.currency === 'ARS' ? 0.014 : 0.0055;
    const revert = Math.log(c.fxToBrl / cur) * 0.01;
    const next = cur * (1 + revert + (Math.random() - 0.5) * vol);
    state.fxRates[c.currency] = IntegrityGuard.clamp(Number(next.toFixed(5)), c.fxToBrl * 0.45, c.fxToBrl * 2.8);
  }

  // 6) Daily Sovereign Bond coupon accrual & Holding subsidiary yield
  if (state.bondsUsd > 0) {
    const annualRate = Math.max(0.005, country.interestRate + country.bondYieldBonus + (trait.mods.bondYieldBonus || 0) + state.globalRateMod);
    const couponUsd = state.bondsUsd * (annualRate / 360);
    const netCoupon = couponUsd * (1 - country.incomeTax * 0.5);
    state.cashUsd += netCoupon;
  }

  const holdingYield = computeHoldingDailyYieldUsd(state, books, trait.mods);
  if (holdingYield.totalUsd > 0) {
    const netHY = holdingYield.totalUsd * (1 - country.incomeTax * 0.45);
    state.cashUsd += netHY;
  }

  // 7) Monthly Dividends (FIIs & Stocks) + Living Costs (scales softly after Wealth milestones)
  if (newMonth) {
    let grossDivBrl = 0;
    for (const a of ASSETS) {
      const pos = state.portfolio[a.ticker];
      if (pos && pos.qty > 0 && a.divYieldMonthly > 0) {
        grossDivBrl += pos.qty * state.marketPrices[a.ticker] * a.divYieldMonthly;
      }
    }
    if (grossDivBrl > 0) {
      const divMult = 1 + (books.divMult || 0) + (trait.mods.divYieldMult || 0);
      const netDiv = grossDivBrl * divMult * (1 - country.incomeTax * 0.25);
      state.cashBrl += netDiv;
      state.stats.totalDividendsBrl += netDiv;
      events.push({ type: 'dividend', amountBrl: netDiv });
      pushNews(state, `Dividendos e aluguéis creditados: +R$ ${netDiv.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}.`, 'bull', 'DIVIDENDO');
    }

    // Gentle living cost once player moves abroad or accumulates wealth
    if (state.countryId !== 'BR' || computeNetWorthBrl(state) > 15000) {
      const costUsd = country.livingCostUsdDaily * (state.countryId === 'BR' ? 6 : 22);
      const costBrl = costUsd * getUsdRate(state);
      if (state.cashUsd >= costUsd) state.cashUsd -= costUsd;
      else state.cashBrl = Math.max(0, state.cashBrl - Math.min(state.cashBrl * 0.15, costBrl));
    }

    // Age advances by 1/12 year each month so a 300-year run feels authentic!
    state.player.age = Number((state.player.age + 1 / 12).toFixed(3));
  }

  // 8) Rival dynasties daily update
  tickRivalsDaily(state);

  // 9) Natural energy recovery & burnout check
  const restGain = state.player.health < 30 ? 34 : 52;
  state.player.energy = Math.min(state.player.maxEnergy, state.player.energy + restGain);
  if (state.player.energy >= 80 && state.player.health > 25 && state.player.health < 95) {
    state.player.health = Math.min(100, state.player.health + 0.6);
  }
  if (state.player.health <= 15) {
    state.player.burnoutDays++;
    if (state.player.burnoutDays >= 5) {
      state.player.health = Math.min(100, state.player.health + 18);
      state.player.focus = Math.max(0, state.player.focus - 18);
      state.player.burnoutDays = 0;
      events.push({ type: 'burnout' });
      pushNews(state, 'BURNOUT! Exaustão severa forçou afastamento temporário e perda de foco.', 'alert', 'SAÚDE');
    }
  }

  // 10) Annual check: aging milestones & natural succession
  if (newYear) {
    const maxAge = computeMaxAge(state, books);
    if (state.player.age >= maxAge - 10 && state.player.health > 20) {
      state.player.health = Math.max(0, state.player.health - 4.5);
    }
    if (state.player.age >= maxAge || state.player.health <= 0) {
      const cause = state.player.health <= 0 ? 'Colapso de Saúde' : 'Morte Natural';
      triggerSuccessionCouncil(state, cause);
      events.push({ type: 'succession', cause });
    }
    // Track net worth yearly snapshot
    const nwYear = updatePeakNetWorth(state);
    state.netWorthHistory.push(nwYear);
    if (state.netWorthHistory.length > 60) state.netWorthHistory.shift();

    // 300-year Dynasty Completion check
    if (state.year >= MAX_DYNASTY_YEARS && !state.victoryShown && !state.sandboxMode) {
      state.victoryShown = true;
      events.push({ type: 'victory' });
    }
  } else {
    updatePeakNetWorth(state);
  }

  // 11) Rare interactive dilemma popup
  if (allowEvents && !state.pendingSuccession && !state.pendingDilemma && state.totalDays > 5 && Math.random() < 0.024) {
    let pool = DILEMMA_EVENTS;
    if (state.heat > 45 && Math.random() < 0.55) {
      pool = [DILEMMA_EVENTS[0]]; // Central Bank Audit higher chance when heat is hot!
    } else if (state.player.health < 40) {
      pool = [DILEMMA_EVENTS[3]]; // Medical alert
    }
    const pick = pool[Math.floor(Math.random() * pool.length)];
    state.pendingDilemma = pick;
    events.push({ type: 'dilemma', dilemma: pick });
  }

  return { blocked: false, newMonth, newYear, events };
}

export function advanceDays(state, count = 7) {
  const summary = { days: 0, dividends: 0, macros: [], stoppedBy: null, events: [] };
  for (let i = 0; i < count; i++) {
    const res = advanceDay(state, true);
    if (res.blocked) {
      summary.stoppedBy = res.reason;
      break;
    }
    summary.days++;
    for (const ev of res.events) {
      summary.events.push(ev);
      if (ev.type === 'dividend') summary.dividends += ev.amountBrl;
      if (ev.type === 'macro') summary.macros.push(ev.event.title);
      if (ev.type === 'dilemma' || ev.type === 'succession' || ev.type === 'victory') {
        summary.stoppedBy = ev.type;
        return summary;
      }
    }
  }
  return summary;
}

export function getSuccessionTaxPreview(state, useOffshoreTrust = false) {
  return computeSuccessionTax(state, getBookBonuses(state), useOffshoreTrust);
}

export function formatBrl(val) {
  const v = Number.isFinite(val) ? val : 0;
  return v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL', minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

export function formatCompactUsd(val) {
  const v = Number.isFinite(val) ? val : 0;
  if (Math.abs(v) >= 1e12) return `US$ ${(v / 1e12).toFixed(2)}T`;
  if (Math.abs(v) >= 1e9) return `US$ ${(v / 1e9).toFixed(2)}B`;
  if (Math.abs(v) >= 1e6) return `US$ ${(v / 1e6).toFixed(2)}M`;
  if (Math.abs(v) >= 1e3) return `US$ ${(v / 1e3).toFixed(1)}K`;
  return `US$ ${v.toFixed(0)}`;
}

export function formatCompactBrl(val) {
  const v = Number.isFinite(val) ? val : 0;
  if (Math.abs(v) >= 1e12) return `R$ ${(v / 1e12).toFixed(2)}T`;
  if (Math.abs(v) >= 1e9) return `R$ ${(v / 1e9).toFixed(2)}B`;
  if (Math.abs(v) >= 1e6) return `R$ ${(v / 1e6).toFixed(2)}M`;
  if (Math.abs(v) >= 1e4) return `R$ ${(v / 1e3).toFixed(1)}K`;
  return formatBrl(v);
}

export { DYNASTY_TRAITS, TRAIT_BY_ID, getEffectiveTrait, computeMaxAge, computeHoldingDailyYieldUsd, computeHoldingTotalValueUsd, getHoldingUpgradeCostUsd };
