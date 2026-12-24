/**
 * Terminal UI & Modal Renderer for 金 SHADOW.
 * Strictly zero duplicate canvas layers inside #canvas-panel — all dynamic views
 * render cleanly inside #tab-content and #modal-root.
 */

import { COUNTRY_BY_ID, COUNTRIES, REGIONS } from './data/countries.js';
import { ASSETS, ASSET_BY_TICKER, BOOKS, CAREERS, SECTORS, SHADOW_CAMPAIGNS } from './data/markets.js';
import {
  buyBook,
  computeHoldingDailyYieldUsd,
  computeHoldingTotalValueUsd,
  computeMaxAge,
  computeNetWorthBrl,
  computePortfolioValueBrl,
  confirmSuccession,
  convertFx,
  formatBrl,
  formatCompactBrl,
  formatCompactUsd,
  foundHolding,
  getAvailableCareerIdx,
  getBookBonuses,
  getCapitalGainsTaxRate,
  getCountry,
  getEffectiveExitTaxRate,
  getEffectiveStability,
  getEffectiveTrait,
  getEffectiveVisaCostUsd,
  getFxSpread,
  getHoldingUpgradeCostUsd,
  getSuccessionTaxPreview,
  getUsdRate,
  launchShadowCampaign,
  migrateToCountry,
  performLibraryAction,
  performWorkShift,
  resolveDilemmaChoice,
  rivalDiplomacy,
  TRAIT_BY_ID,
  tradeAsset,
  tradeBonds,
  transferVault,
  triggerSuccessionCouncil,
  upgradeSubsidiary,
} from './state.js';
import { getRelationLabel } from './empire.js';
import { renderNetWorthChartSvg, renderSparklineSvg, renderWorldMapSvg } from './worldmap.js';
import { AudioEngine } from './audio.js';
import { IntegrityGuard } from './integrity.js';
import { launchMinigame } from './minigames.js';

export const SCENE_META = {
  career: { img: 'assets/scenes/room_work.jpg', title: 'Garagem de Origem', mode: 'rain' },
  market: { img: 'assets/scenes/market_trading.jpg', title: 'Mesa de Operações', mode: 'trading' },
  fx: { img: 'assets/scenes/fx_migration.jpg', title: 'Terminal Global & Fronteiras', mode: 'fx' },
  press: { img: 'assets/scenes/shadow_press.jpg', title: 'Redação Shadow Press', mode: 'press' },
  library: { img: 'assets/scenes/library_ritual.jpg', title: 'Biblioteca & Ritual', mode: 'library' },
  empire: { img: 'assets/scenes/empire_war_room.jpg', title: 'Sala de Guerra Dinástica', mode: 'empire' },
};

export function createUIController(ctx) {
  // UI-only transient filters
  const uiState = {
    marketFilter: 'all', // all | stock | fii
    fxRegionFilter: 'all',
    selectedCountryId: 'UY',
    pressTargetTicker: 'BBAS3',
    pressTargetMode: 'asset', // asset | rival
    pressTargetRivalId: 'sterling',
    empireSubTab: 'holding', // holding | rivals | dynasty
    selectedHeirId: null,
    useOffshoreTrust: false,
  };

  const $ = (sel) => document.querySelector(sel);

  const SVG_SOUND_ON = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/><path d="M19.07 4.93a10 10 0 0 1 0 14.14"/></svg>';
  const SVG_SOUND_OFF = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><line x1="23" y1="9" x2="17" y2="15"/><line x1="17" y1="9" x2="23" y2="15"/></svg>';
  let lastRenderedTab = null;

  function toast(message, tone = 'gold') {
    const box = $('#toast-container');
    if (!box) return;
    while (box.children.length >= 2) box.firstChild.remove();
    const el = document.createElement('div');
    el.className = `toast toast-${tone}`;
    el.textContent = message;
    box.appendChild(el);
    setTimeout(() => {
      el.style.opacity = '0';
      el.style.transition = 'opacity 220ms ease';
      setTimeout(() => el.remove(), 240);
    }, 3000);
  }

  function closeModal() {
    const root = $('#modal-root');
    if (!root) return;
    root.innerHTML = '';
    root.classList.add('hidden');
  }

  function openModal(html, wide = false, closable = true) {
    const root = $('#modal-root');
    if (!root) return;
    root.innerHTML = `<div class="modal-card ${wide ? 'modal-wide' : ''}">${html}</div>`;
    root.classList.remove('hidden');
    root.onclick = (e) => {
      if (closable && e.target === root) closeModal();
    };
    const closeBtn = root.querySelector('[data-close-modal]');
    if (closeBtn) closeBtn.addEventListener('click', closeModal);
  }

  function updateHud() {
    const state = ctx.state;
    if (!state) return;
    const c = getCountry(state);
    const usdRate = getUsdRate(state);
    const nw = computeNetWorthBrl(state);
    const xpPct = Math.min(100, (state.player.xp / Math.max(1, state.player.xpNext)) * 100);
    const enPct = Math.min(100, (state.player.energy / Math.max(1, state.player.maxEnergy)) * 100);
    const hpPct = Math.min(100, Math.max(0, state.player.health));
    const trait = getEffectiveTrait(state);

    $('#hud-level').textContent = `NV ${state.player.level}`;
    $('#hud-gen').textContent = `G${state.player.generation}`;
    $('#hud-xp-fill').style.width = `${xpPct.toFixed(1)}%`;

    $('#hud-energy-val').textContent = `${Math.round(state.player.energy)}`;
    const eFill = $('#hud-energy-fill');
    eFill.style.width = `${enPct.toFixed(1)}%`;
    eFill.className = `mini-bar-fill ${enPct < 25 ? 'fill-bear' : enPct < 55 ? 'fill-warn' : 'fill-bull'}`;

    $('#hud-health-val').textContent = `${Math.round(hpPct)}%`;
    const hFill = $('#hud-health-fill');
    hFill.style.width = `${hpPct.toFixed(1)}%`;
    hFill.className = `mini-bar-fill ${hpPct < 30 ? 'fill-bear' : hpPct < 60 ? 'fill-warn' : 'fill-bull'}`;

    $('#hud-brl').textContent = formatCompactBrl(state.cashBrl);
    // Display active local currency equivalent or USD
    const fxLbl = $('#hud-fx-label');
    if (c.currency === 'BRL' || c.currency === 'USD') {
      fxLbl.textContent = 'USD LÍQUIDO';
      $('#hud-usd').textContent = formatCompactUsd(state.cashUsd);
    } else {
      const localRate = Math.max(0.0001, state.fxRates?.[c.currency] || c.fxToBrl);
      const localVal = (state.cashUsd * usdRate) / localRate;
      fxLbl.textContent = `USD / ${c.currency}`;
      $('#hud-usd').textContent = `${c.currencySymbol} ${localVal >= 1e6 ? (localVal / 1e6).toFixed(1) + 'M' : localVal >= 1e3 ? (localVal / 1e3).toFixed(1) + 'K' : localVal.toFixed(0)}`;
    }
    $('#hud-nw').textContent = formatCompactBrl(nw);
    $('#hud-date').textContent = `A${state.year} • M${state.month} • D${state.day}`;
    $('#hud-country').textContent = `${c.flag} ${c.name}`;

    // Scene overlay tags (single clean overlay on top of #canvas-panel)
    const stab = Math.round(getEffectiveStability(state));
    $('#scene-jurisdiction-tag').textContent = `${c.flag} ${c.name} • IR ${(c.incomeTax * 100).toFixed(0)}% • Estab. ${stab}%`;
    $('#scene-leader-tag').textContent = `G${state.player.generation} ${trait.icon} • ${Math.floor(state.player.age)}a • Foco ${Math.round(state.player.focus)}`;

    const badges = [];
    if (state.accountFreezeDays > 0) badges.push(`<span class="badge badge-bear">BLOQUEIO ${state.accountFreezeDays}d</span>`);
    if (state.heat >= 40) badges.push(`<span class="badge badge-bear">CALOR ${Math.round(state.heat)}%</span>`);
    if (state.holding?.founded) badges.push(`<span class="badge badge-gold">${state.holding.name}</span>`);
    if (state.activeMacroEvents?.length > 0) badges.push(`<span class="badge badge-gold">${state.activeMacroEvents[0].title}</span>`);
    if (state.player.health < 30) badges.push(`<span class="badge badge-bear">RISCO BURNOUT</span>`);
    $('#scene-status-badges').innerHTML = badges.slice(0, 3).join('');

    // Ticker marquee (duplicate sequence for smooth infinite scroll)
    const items = (state.newsLog || []).slice(0, 10).map((n) => {
      const cls = n.severity === 'gold' ? 'tk-gold' : n.severity === 'alert' ? 'tk-alert' : n.severity === 'bull' ? 'tk-bull' : n.severity === 'bear' ? 'tk-bear' : '';
      return `<span class="${cls}"><strong>[${n.tag}]</strong> ${escapeHtml(n.text)}</span>`;
    }).join('');
    $('#ticker-marquee').innerHTML = items + items;

    // Mute icons sync (crisp gold SVG)
    const muteSvg = AudioEngine.muted ? SVG_SOUND_OFF : SVG_SOUND_ON;
    $('#btn-hud-mute').innerHTML = muteSvg;
    const cm = $('#btn-cover-mute');
    if (cm) cm.innerHTML = muteSvg;
  }

  function updateScene(tab) {
    const meta = SCENE_META[tab] || SCENE_META.career;
    const img = $('#scene-img');
    if (img && !img.getAttribute('src').endsWith(meta.img)) {
      img.style.opacity = '0.35';
      setTimeout(() => {
        img.src = meta.img;
        img.onload = () => { img.style.opacity = '1'; };
        if (img.complete) img.style.opacity = '1';
      }, 90);
    }
    $('#scene-title').textContent = meta.title;
    ctx.animator.setSceneMode(meta.mode);
  }

  function renderActiveTab() {
    const tab = ctx.activeTab;
    const el = $('#tab-content');
    if (!el || !ctx.state) return;

    document.querySelectorAll('.tab-btn').forEach((b) => {
      const active = b.dataset.tab === tab;
      b.classList.toggle('active', active);
      b.setAttribute('aria-selected', active ? 'true' : 'false');
    });

    if (lastRenderedTab !== tab) {
      el.scrollTop = 0;
      lastRenderedTab = tab;
    }

    updateScene(tab);
    updateHud();

    switch (tab) {
      case 'career': renderCareer(el); break;
      case 'market': renderMarket(el); break;
      case 'fx': renderFxAndVisas(el); break;
      case 'press': renderShadowPress(el); break;
      case 'library': renderLibrary(el); break;
      case 'empire': renderEmpire(el); break;
      default: renderCareer(el);
    }
  }

  // ── TAB 1: CARREIRA & MINIGAMES ──────────────────────────────────
  function renderCareer(el) {
    const s = ctx.state;
    const maxIdx = getAvailableCareerIdx(s);
    const country = getCountry(s);
    const trait = getEffectiveTrait(s);

    el.innerHTML = `
      <div class="panel-head">
        <div>
          <h2>CARREIRA &amp; DISCIPLINA</h2>
          <p class="panel-sub">${escapeHtml(s.player.name)} • Traço: ${trait.icon} ${trait.name} • IR local ${(country.incomeTax * 100).toFixed(0)}%</p>
        </div>
        <span class="badge badge-gold">Turnos: ${s.player.workCount || 0}</span>
      </div>
      <div class="kpi-strip">
        <div class="kpi-box"><div class="kpi-lbl">Nível / XP</div><div class="kpi-val gold">Nv ${s.player.level} (${s.player.xp}/${s.player.xpNext})</div></div>
        <div class="kpi-box"><div class="kpi-lbl">Foco</div><div class="kpi-val">${Math.round(s.player.focus)} / 100</div></div>
        <div class="kpi-box"><div class="kpi-lbl">Ganhos Trabalho</div><div class="kpi-val bull">${formatCompactBrl(s.stats.totalWorkBrl)}</div></div>
      </div>
      <div class="card-list">
        ${CAREERS.map((c, idx) => {
          const unlocked = s.player.level >= c.levelReq && s.player.focus >= c.focusReq;
          const canEnergy = s.player.energy >= c.energyCost;
          const isBest = idx === maxIdx;
          const estNet = c.payBrl * (1 - country.incomeTax) * (1 + Math.min(1.5, s.player.focus / 140));
          return `
            <div class="card ${isBest ? 'card-gold' : ''}">
              <div class="card-row">
                <div>
                  <div class="card-title">${escapeHtml(c.title)} ${isBest ? '<span class="badge badge-gold">ATUAL</span>' : ''}</div>
                  <p class="card-desc">${escapeHtml(c.desc)}</p>
                </div>
                <div class="mk-price">
                  <strong class="bull">~${formatBrl(estNet)}</strong>
                  <span class="muted">líquido/turno</span>
                </div>
              </div>
              <div class="card-meta">
                <span>⚡ -${c.energyCost} energia</span>
                <span>❤ -${c.healthCost} saúde</span>
                <span>★ +${c.xpGain} XP</span>
                ${!unlocked ? `<span class="bear">Requer Nv ${c.levelReq} • Foco ${c.focusReq}</span>` : `<span class="gold">Minigame: ${c.minigameName} (até 1.85×)</span>`}
              </div>
              <div class="card-actions">
                <button class="btn btn-outline btn-sm" data-work-quick="${c.id}" ${!unlocked || !canEnergy ? 'disabled' : ''}>Turno Rápido (1.0×)</button>
                <button class="btn btn-gold btn-sm" data-work-mini="${c.id}" ${!unlocked || !canEnergy ? 'disabled' : ''}>▶ ${c.minigameName}</button>
              </div>
            </div>
          `;
        }).join('')}
      </div>
    `;

    el.querySelectorAll('[data-work-quick]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const res = performWorkShift(s, btn.dataset.workQuick, 1.0);
        handleWorkResult(res);
      });
    });
    el.querySelectorAll('[data-work-mini]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const career = CAREERS.find((c) => c.id === btn.dataset.workMini);
        if (!career || s.player.energy < career.energyCost) {
          toast('Energia insuficiente! Avance o dia ou descanse.', 'bear');
          return;
        }
        AudioEngine.play('click');
        openModal(`<div id="minigame-mount"></div>`, false, false);
        launchMinigame($('#minigame-mount'), career, (mgRes) => {
          closeModal();
          const traitMod = mgRes.mult > 1.05 ? (getEffectiveTrait(s).mods.minigameBonus || 0) : 0;
          const finalMult = mgRes.mult + traitMod;
          if (mgRes.mult >= 1.2) s.stats.totalMinigameWins++;
          const res = performWorkShift(s, career.id, finalMult);
          handleWorkResult(res, `${mgRes.label} (${finalMult.toFixed(2)}×)`);
        });
      });
    });
  }

  function handleWorkResult(res, bonusLabel = '') {
    if (!res.ok) {
      AudioEngine.play('error');
      toast(res.msg, 'bear');
      return;
    }
    if (res.leveledUp) {
      AudioEngine.play('levelUp');
      ctx.animator.triggerGoldWave();
      toast(`LEVEL UP! Agora você é Nível ${ctx.state.player.level}!`, 'gold');
    } else {
      AudioEngine.play('buy');
    }
    toast(`${bonusLabel ? bonusLabel + ' — ' : ''}+${formatBrl(res.netBrl)} | +${res.xp} XP`, 'bull');
    if (ctx.state.player.energy < 22) {
      toast('Energia baixa! Avance o dia (+1 DIA) para recuperar.', 'bear');
    }
    ctx.save();
    renderActiveTab();
  }

  // ── TAB 2: BOLSA & RENDA FIXA ────────────────────────────────────
  function renderMarket(el) {
    const s = ctx.state;
    const c = getCountry(s);
    const portVal = computePortfolioValueBrl(s);
    const capTax = getCapitalGainsTaxRate(s);
    const annualBondRate = Math.max(0.005, c.interestRate + c.bondYieldBonus + (getEffectiveTrait(s).mods.bondYieldBonus || 0) + s.globalRateMod);

    const list = ASSETS.filter((a) => uiState.marketFilter === 'all' || a.type === uiState.marketFilter);

    el.innerHTML = `
      <div class="panel-head">
        <div>
          <h2>MERCADO DE CAPITAIS</h2>
          <p class="panel-sub">IR Ganho: ${(capTax * 100).toFixed(1)}% (${c.name}) • Dividendos creditados todo Dia 1</p>
        </div>
        ${s.accountFreezeDays > 0 ? `<span class="badge badge-bear">BLOQUEADO ${s.accountFreezeDays}d</span>` : `<span class="badge badge-bull">PREGÃO ABERTO</span>`}
      </div>
      <div class="kpi-strip">
        <div class="kpi-box"><div class="kpi-lbl">Carteira B3/Global</div><div class="kpi-val gold">${formatCompactBrl(portVal)}</div></div>
        <div class="kpi-box"><div class="kpi-lbl">Títulos Soberanos</div><div class="kpi-val">${formatCompactUsd(s.bondsUsd)}</div></div>
        <div class="kpi-box"><div class="kpi-lbl">Dividendos Totais</div><div class="kpi-val bull">${formatCompactBrl(s.stats.totalDividendsBrl)}</div></div>
      </div>

      <div class="card card-gold">
        <div class="card-row">
          <div>
            <div class="card-title">🏛 ${escapeHtml(c.bondName)} <span class="badge badge-gold">${(annualBondRate * 100).toFixed(2)}% a.a.</span></div>
            <p class="card-desc">Renda fixa soberana de ${c.flag} ${c.name}. Juros pagos diariamente em USD (Saldo: ${formatCompactUsd(s.cashUsd)}).</p>
          </div>
          <div class="card-actions" style="margin:0;">
            <button class="btn btn-bull btn-sm" id="btn-bond-buy">APLICAR</button>
            <button class="btn btn-outline btn-sm" id="btn-bond-sell" ${s.bondsUsd <= 0 ? 'disabled' : ''}>RESGATAR</button>
          </div>
        </div>
      </div>

      <div class="filter-row">
        <button class="chip ${uiState.marketFilter === 'all' ? 'active' : ''}" data-mk-filter="all">Todos (${ASSETS.length})</button>
        <button class="chip ${uiState.marketFilter === 'stock' ? 'active' : ''}" data-mk-filter="stock">Ações Ordinárias</button>
        <button class="chip ${uiState.marketFilter === 'fii' ? 'active' : ''}" data-mk-filter="fii">FIIs Mensais</button>
      </div>

      <div class="card-list">
        ${list.map((a) => {
          const px = s.marketPrices[a.ticker];
          const hist = s.marketHistory[a.ticker] || [px, px];
          const prev = hist[hist.length - 2] || px;
          const chg = ((px - prev) / Math.max(0.01, prev)) * 100;
          const isUp = chg >= 0;
          const pos = s.portfolio[a.ticker] || { qty: 0, avgPrice: 0 };
          const pnlPct = pos.qty > 0 && pos.avgPrice > 0 ? ((px - pos.avgPrice) / pos.avgPrice) * 100 : 0;
          const isCamp = s.activeCampaigns.some((cm) => cm.targetTicker === a.ticker);
          return `
            <div class="market-row">
              <div>
                <div class="mk-ticker">${a.ticker} ${a.type === 'fii' ? '<span class="badge badge-gold">FII</span>' : ''} ${isCamp ? '<span class="badge badge-bear">PRESS</span>' : ''}</div>
                <div class="mk-name">${escapeHtml(a.name)} • DY ${(a.divYieldMonthly * 100).toFixed(2)}%/m</div>
                ${pos.qty > 0 ? `<div class="mk-name ${pnlPct >= 0 ? 'bull' : 'bear'}">Pos: ${pos.qty} cotas • PM R$ ${pos.avgPrice.toFixed(2)} (${pnlPct >= 0 ? '+' : ''}${pnlPct.toFixed(1)}%)</div>` : ''}
              </div>
              <div>${renderSparklineSvg(hist, isUp)}</div>
              <div class="mk-price">
                <strong>R$ ${px.toFixed(2)}</strong>
                <span class="${isUp ? 'bull' : 'bear'}">${isUp ? '▲' : '▼'} ${Math.abs(chg).toFixed(2)}%</span>
              </div>
              <button class="btn btn-outline btn-sm" data-open-trade="${a.ticker}">OPERAR</button>
            </div>
          `;
        }).join('')}
      </div>
    `;

    el.querySelectorAll('[data-mk-filter]').forEach((b) => {
      b.addEventListener('click', () => {
        uiState.marketFilter = b.dataset.mkFilter;
        renderMarket(el);
      });
    });
    el.querySelectorAll('[data-open-trade]').forEach((b) => {
      b.addEventListener('click', () => openTradeModal(b.dataset.openTrade));
    });
    $('#btn-bond-buy').addEventListener('click', () => openBondModal('buy'));
    $('#btn-bond-sell').addEventListener('click', () => openBondModal('sell'));
  }

  function openTradeModal(ticker) {
    const s = ctx.state;
    const asset = ASSET_BY_TICKER[ticker];
    if (!asset) return;
    let side = 'buy';
    let qty = 1;

    const draw = () => {
      const px = s.marketPrices[ticker];
      const pos = s.portfolio[ticker] || { qty: 0, avgPrice: 0 };
      const maxBuy = Math.max(0, Math.floor(s.cashBrl / (px * 1.005)));
      const estTotal = qty * px;
      const estProfit = side === 'sell' ? qty * (px - pos.avgPrice) : 0;
      const estTax = estProfit > 0 ? estProfit * getCapitalGainsTaxRate(s) : 0;

      openModal(`
        <div class="modal-header">
          <div>
            <h3 class="modal-title">${ticker} — ${escapeHtml(asset.name)}</h3>
            <p class="panel-sub">${escapeHtml(asset.desc)}</p>
          </div>
          <button class="btn btn-ghost btn-sm" data-close-modal>✕</button>
        </div>
        <div class="filter-row" style="margin-bottom:10px;">
          <button class="chip ${side === 'buy' ? 'active' : ''}" id="tr-side-buy">COMPRAR</button>
          <button class="chip ${side === 'sell' ? 'active' : ''}" id="tr-side-sell">VENDER (${pos.qty})</button>
        </div>
        <div class="kpi-strip" style="margin-bottom:10px;">
          <div class="kpi-box"><div class="kpi-lbl">Cotação</div><div class="kpi-val gold">R$ ${px.toFixed(2)}</div></div>
          <div class="kpi-box"><div class="kpi-lbl">Liquidez</div><div class="kpi-val">${Math.round(asset.liquidity * 100)}%</div></div>
          <div class="kpi-box"><div class="kpi-lbl">Caixa BRL</div><div class="kpi-val bull">${formatCompactBrl(s.cashBrl)}</div></div>
        </div>
        <label class="hud-label" for="tr-qty-input">QUANTIDADE DE COTAS</label>
        <input id="tr-qty-input" type="number" min="1" step="1" class="input-dark" value="${qty}" />
        <div class="lot-row">
          <button class="btn btn-ghost btn-sm" data-lot="-10">-10</button>
          <button class="btn btn-ghost btn-sm" data-lot="-1">-</button>
          <button class="btn btn-ghost btn-sm" data-lot="+1">+</button>
          <button class="btn btn-ghost btn-sm" data-lot="+10">+10</button>
          <button class="btn btn-ghost btn-sm" data-lot="+100">+100</button>
          <button class="btn btn-outline btn-sm" data-lot="MAX">MAX</button>
        </div>
        <div class="card" style="margin-bottom:12px;">
          <div class="card-row"><span class="muted">Total Estimado:</span><strong class="num gold">${formatBrl(estTotal)}</strong></div>
          ${side === 'sell' ? `<div class="card-row"><span class="muted">Lucro/Prejuízo Est.:</span><strong class="num ${estProfit >= 0 ? 'bull' : 'bear'}">${formatBrl(estProfit)}</strong></div>` : ''}
          ${side === 'sell' ? `<div class="card-row"><span class="muted">Imposto Est.:</span><strong class="num warn">${formatBrl(estTax)}</strong></div>` : ''}
        </div>
        <div class="card-actions" style="justify-content:flex-end;">
          <button class="btn btn-ghost" data-close-modal>Cancelar</button>
          <button id="tr-confirm-btn" class="btn ${side === 'buy' ? 'btn-bull' : 'btn-danger'} btn-lg">
            CONFIRMAR ${side === 'buy' ? 'COMPRA' : 'VENDA'}
          </button>
        </div>
      `);

      $('#tr-side-buy').onclick = () => { side = 'buy'; qty = Math.max(1, Math.min(qty, maxBuy || 1)); draw(); };
      $('#tr-side-sell').onclick = () => { side = 'sell'; qty = Math.max(1, Math.min(qty, pos.qty || 1)); draw(); };
      $('#tr-qty-input').oninput = (e) => { qty = Math.max(0, Math.floor(Number(e.target.value) || 0)); };
      document.querySelectorAll('[data-lot]').forEach((b) => {
        b.onclick = () => {
          const op = b.dataset.lot;
          if (op === 'MAX') qty = side === 'buy' ? maxBuy : pos.qty;
          else qty = Math.max(1, qty + Number(op));
          draw();
        };
      });
      $('#tr-confirm-btn').onclick = () => {
        const res = tradeAsset(s, ticker, side, $('#tr-qty-input').value);
        if (!res.ok) {
          AudioEngine.play('error');
          toast(res.msg, 'bear');
          return;
        }
        AudioEngine.play(side);
        ctx.animator.triggerFlash(side === 'buy' ? '46,204,113' : '212,175,55', 0.14);
        toast(
          side === 'buy'
            ? `Compra: ${res.qty} ${res.ticker} a R$ ${res.execPrice.toFixed(2)}`
            : `Venda: ${res.qty} ${res.ticker} | Líquido ${formatBrl(res.netProceeds)}`,
          side === 'buy' ? 'bull' : 'gold'
        );
        closeModal();
        ctx.save();
        renderActiveTab();
      };
    };
    draw();
  }

  function openBondModal(side) {
    const s = ctx.state;
    const maxVal = side === 'buy' ? Math.floor(s.cashUsd) : Math.floor(s.bondsUsd);
    openModal(`
      <div class="modal-header">
        <h3 class="modal-title">${side === 'buy' ? 'Aplicar em Títulos Soberanos' : 'Resgatar Títulos Soberanos'}</h3>
        <button class="btn btn-ghost btn-sm" data-close-modal>✕</button>
      </div>
      <p class="panel-sub">Disponível: ${formatCompactUsd(maxVal)}</p>
      <input id="bond-amt" type="number" class="input-dark" value="${Math.max(0, Math.floor(maxVal * 0.5))}" min="1" />
      <div class="lot-row">
        <button class="btn btn-ghost btn-sm" id="bond-25">25%</button>
        <button class="btn btn-ghost btn-sm" id="bond-50">50%</button>
        <button class="btn btn-outline btn-sm" id="bond-max">MAX</button>
      </div>
      <div class="card-actions" style="justify-content:flex-end;">
        <button class="btn btn-gold" id="bond-ok">CONFIRMAR</button>
      </div>
    `);
    $('#bond-25').onclick = () => { $('#bond-amt').value = Math.floor(maxVal * 0.25); };
    $('#bond-50').onclick = () => { $('#bond-amt').value = Math.floor(maxVal * 0.5); };
    $('#bond-max').onclick = () => { $('#bond-amt').value = maxVal; };
    $('#bond-ok').onclick = () => {
      const res = tradeBonds(s, side, Number($('#bond-amt').value));
      if (!res.ok) { AudioEngine.play('error'); toast(res.msg, 'bear'); return; }
      AudioEngine.play(side);
      toast(`${side === 'buy' ? 'Aplicado' : 'Resgatado'} US$ ${res.amountUsd.toLocaleString('pt-BR')}`, 'bull');
      closeModal();
      ctx.save();
      renderActiveTab();
    };
  }

  // ── TAB 3: CÂMBIO, VISTOS & MAPA MUNDIAL (28 PAÍSES) ─────────────
  function renderFxAndVisas(el) {
    const s = ctx.state;
    const rate = getUsdRate(s);
    const spread = getFxSpread(s);
    const exitRate = getEffectiveExitTaxRate(s);
    const selC = COUNTRY_BY_ID[uiState.selectedCountryId] || COUNTRY_BY_ID.UY;
    const selVisaUsd = getEffectiveVisaCostUsd(s, selC.id);
    const selUnlocked = s.unlockedVisas.includes(selC.id);
    const filtered = COUNTRIES.filter((c) => uiState.fxRegionFilter === 'all' || c.region === uiState.fxRegionFilter);

    el.innerHTML = `
      <div class="panel-head">
        <div>
          <h2>CÂMBIO &amp; 28 JURISDIÇÕES</h2>
          <p class="panel-sub">USD/BRL: <strong class="num gold">R$ ${rate.toFixed(3)}</strong> • Spread efetivo: ${(spread * 100).toFixed(2)}% • Exit Tax atual: ${(exitRate * 100).toFixed(1)}%</p>
        </div>
        <span class="badge badge-gold">${s.unlockedVisas.length}/28 VISTOS</span>
      </div>

      <div class="card card-gold">
        <div class="form-grid-2">
          <div>
            <label class="hud-label">CONVERTER BRL → USD</label>
            <div class="fx-box" style="margin-top:4px;">
              <input id="fx-brl-in" type="number" class="input-dark" value="${Math.max(100, Math.floor(s.cashBrl * 0.5))}" min="1" />
              <button id="btn-fx-to-usd" class="btn btn-gold btn-sm">BRL→USD</button>
            </div>
          </div>
          <div>
            <label class="hud-label">CONVERTER USD → BRL</label>
            <div class="fx-box" style="margin-top:4px;">
              <input id="fx-usd-in" type="number" class="input-dark" value="${Math.max(0, Math.floor(s.cashUsd * 0.5))}" min="1" />
              <button id="btn-fx-to-brl" class="btn btn-outline btn-sm">USD→BRL</button>
            </div>
          </div>
        </div>
        <div class="card-meta">
          <span>Cofre Blindado (Imune à Herança): <strong class="gold">${formatCompactUsd(s.vaultUsd)}</strong></span>
          <button id="btn-vault-dep" class="chip">Guardar no Cofre</button>
          <button id="btn-vault-wd" class="chip">Sacar do Cofre</button>
        </div>
      </div>

      <div class="world-map-wrap">
        ${renderWorldMapSvg(s, uiState.fxRegionFilter, uiState.selectedCountryId)}
      </div>

      <!-- Selected Country Inspection Card -->
      <div class="card card-gold">
        <div class="card-row">
          <div>
            <div class="card-title">${selC.flag} ${selC.name} <span class="badge badge-gold">${selC.currency} (${(s.fxRates[selC.currency] || selC.fxToBrl).toFixed(selC.fxToBrl < 0.1 ? 4 : 2)} BRL)</span></div>
            <p class="card-desc">${escapeHtml(selC.lore)}</p>
          </div>
          ${s.countryId === selC.id
            ? `<span class="badge badge-bull">SEDE ATUAL</span>`
            : `<button id="btn-migrate-sel" class="btn btn-gold btn-sm">${selUnlocked ? 'TRANSFERIR SEDE' : `GOLDEN VISA ${formatCompactUsd(selVisaUsd)}`}</button>`}
        </div>
        <div class="card-meta">
          <span>IR Renda: ${(selC.incomeTax * 100).toFixed(0)}%</span>
          <span>Ganho Cap.: ${(selC.capitalGainsTax * 100).toFixed(0)}%</span>
          <span>Exit Tax: ${(selC.exitTax * 100).toFixed(0)}%</span>
          <span>Herança: ${(selC.inheritanceTax * 100).toFixed(0)}%</span>
          <span>Estab.: ${Math.round(getEffectiveStability(s, selC.id))}%</span>
          <span class="warn">Risco Guerra: ${selC.warSanctionRisk}%</span>
          <span class="bull">Juros: ${(selC.interestRate * 100).toFixed(2)}%</span>
        </div>
      </div>

      <div class="filter-row">
        <button class="chip ${uiState.fxRegionFilter === 'all' ? 'active' : ''}" data-reg="all">Todas (28)</button>
        ${REGIONS.map((r) => `<button class="chip ${uiState.fxRegionFilter === r.id ? 'active' : ''}" data-reg="${r.id}">${r.name}</button>`).join('')}
      </div>

      <div class="country-grid">
        ${filtered.map((c) => {
          const isHq = s.countryId === c.id;
          const isUnl = s.unlockedVisas.includes(c.id);
          return `
            <div class="country-card ${isHq ? 'active-hq' : ''} ${uiState.selectedCountryId === c.id ? 'selected' : ''}" data-pick-country="${c.id}">
              <div class="card-row">
                <strong>${c.flag} ${c.name}</strong>
                ${isHq ? '<span class="badge badge-bull">HQ</span>' : isUnl ? '<span class="badge badge-gold">VISTO</span>' : `<span class="num muted" style="font-size:10px;">${formatCompactUsd(getEffectiveVisaCostUsd(s, c.id))}</span>`}
              </div>
              <div class="card-meta" style="margin-top:4px;font-size:10px;">
                <span>Ganho ${(c.capitalGainsTax * 100).toFixed(0)}%</span>
                <span>Herança ${(c.inheritanceTax * 100).toFixed(0)}%</span>
                <span>${c.currency}</span>
              </div>
            </div>
          `;
        }).join('')}
      </div>
    `;

    $('#btn-fx-to-usd').onclick = () => {
      const res = convertFx(s, 'brl_to_usd', Number($('#fx-brl-in').value));
      if (!res.ok) { AudioEngine.play('error'); toast(res.msg, 'bear'); return; }
      AudioEngine.play('buy');
      toast(`Convertido: +US$ ${res.received.toFixed(2)} (spread ${(res.spread * 100).toFixed(2)}%)`, 'bull');
      ctx.save(); renderActiveTab();
    };
    $('#btn-fx-to-brl').onclick = () => {
      const res = convertFx(s, 'usd_to_brl', Number($('#fx-usd-in').value));
      if (!res.ok) { AudioEngine.play('error'); toast(res.msg, 'bear'); return; }
      AudioEngine.play('sell');
      toast(`Convertido: +${formatBrl(res.received)}`, 'gold');
      ctx.save(); renderActiveTab();
    };
    $('#btn-vault-dep').onclick = () => openVaultModal('deposit');
    $('#btn-vault-wd').onclick = () => openVaultModal('withdraw');
    el.querySelectorAll('[data-reg]').forEach((b) => {
      b.onclick = () => { uiState.fxRegionFilter = b.dataset.reg; renderFxAndVisas(el); };
    });
    el.querySelectorAll('[data-pick-country], .map-node').forEach((n) => {
      n.onclick = () => {
        uiState.selectedCountryId = n.dataset.pickCountry || n.dataset.countryId;
        AudioEngine.play('click');
        renderFxAndVisas(el);
      };
    });
    const migBtn = $('#btn-migrate-sel');
    if (migBtn) {
      migBtn.onclick = () => {
        const res = migrateToCountry(s, selC.id);
        if (!res.ok) { AudioEngine.play('error'); toast(res.msg, 'bear'); return; }
        AudioEngine.play('levelUp');
        ctx.animator.triggerGoldWave();
        toast(`Nova sede fiscal: ${res.target.flag} ${res.target.name}!`, 'gold');
        ctx.save(); renderActiveTab();
      };
    }
  }

  function openVaultModal(direction) {
    const s = ctx.state;
    const maxUsd = direction === 'deposit' ? s.cashUsd : s.vaultUsd;
    openModal(`
      <div class="modal-header">
        <h3 class="modal-title">${direction === 'deposit' ? 'Blindar no Cofre' : 'Resgatar do Cofre'}</h3>
        <button class="btn btn-ghost btn-sm" data-close-modal>✕</button>
      </div>
      <p class="panel-sub">Recursos no Cofre Blindado escapam do imposto direto de herança na virada de geração.</p>
      <p class="num gold">Disponível: ${formatCompactUsd(maxUsd)}</p>
      <input id="vault-amt" type="number" class="input-dark" value="${Math.floor(maxUsd * 0.5)}" min="1" />
      <div class="card-actions" style="justify-content:flex-end;">
        <button class="btn btn-outline btn-sm" id="vault-max">MAX</button>
        <button class="btn btn-gold" id="vault-ok">CONFIRMAR</button>
      </div>
    `);
    $('#vault-max').onclick = () => { $('#vault-amt').value = Math.floor(maxUsd); };
    $('#vault-ok').onclick = () => {
      const res = transferVault(s, direction, Number($('#vault-amt').value));
      if (!res.ok) { AudioEngine.play('error'); toast(res.msg, 'bear'); return; }
      AudioEngine.play('buy');
      toast(`Cofre atualizado: ${formatCompactUsd(s.vaultUsd)}`, 'gold');
      closeModal(); ctx.save(); renderActiveTab();
    };
  }

  // ── TAB 4: SHADOW PRESS ──────────────────────────────────────────
  function renderShadowPress(el) {
    const s = ctx.state;
    el.innerHTML = `
      <div class="panel-head">
        <div>
          <h2>SHADOW PRESS</h2>
          <p class="panel-sub">Manipulação narrativa, vazamentos, hype, desmentidos e guerra editorial.</p>
        </div>
        <span class="badge ${s.heat >= 60 ? 'badge-bear' : 'badge-gold'}">CALOR ${Math.round(s.heat)}%</span>
      </div>

      <div class="card card-gold">
        <div class="card-row" style="margin-bottom:6px;">
          <strong class="gold">Radar Regulatório &amp; Risco de Investigação</strong>
          <span class="num ${s.heat >= 65 ? 'bear' : 'gold'}">${Math.round(s.heat)} / 100</span>
        </div>
        <div class="heat-bar"><div class="heat-fill" style="width:${Math.round(s.heat)}%;"></div></div>
        <p class="card-desc" style="margin-top:6px;">
          Acima de 68%, operações geram risco real de multa imediata e bloqueio de pregão.
          Ativas agora: <strong>${s.activeCampaigns.length}</strong> campanha(s).
        </p>
      </div>

      <div class="form-grid-2">
        <div>
          <label class="hud-label">ALVO DA OPERAÇÃO</label>
          <select id="press-mode" class="select-dark" style="margin-top:4px;">
            <option value="asset" ${uiState.pressTargetMode === 'asset' ? 'selected' : ''}>Ativo na Bolsa</option>
            <option value="rival" ${uiState.pressTargetMode === 'rival' ? 'selected' : ''}>Rival Dinástico</option>
          </select>
        </div>
        <div>
          <label class="hud-label">SELECIONE O ALVO</label>
          ${uiState.pressTargetMode === 'asset'
            ? `<select id="press-target" class="select-dark" style="margin-top:4px;">
                 ${ASSETS.map((a) => `<option value="${a.ticker}" ${uiState.pressTargetTicker === a.ticker ? 'selected' : ''}>${a.ticker} — ${a.name}</option>`).join('')}
               </select>`
            : `<select id="press-target" class="select-dark" style="margin-top:4px;">
                 ${s.rivals.map((r) => `<option value="${r.id}" ${uiState.pressTargetRivalId === r.id ? 'selected' : ''}>${r.emblem} ${r.name}</option>`).join('')}
               </select>`}
        </div>
      </div>

      <div class="camp-grid">
        ${SHADOW_CAMPAIGNS.map((c) => {
          const cost = Math.round(c.costBaseBrl * (1 + s.player.level * 0.08));
          const afford = s.cashBrl >= cost;
          return `
            <div class="card">
              <div class="card-row">
                <strong class="card-title">${escapeHtml(c.name)}</strong>
                <span class="badge ${c.direction === 'up' ? 'badge-bull' : c.direction === 'cool' ? 'badge-gold' : 'badge-bear'}">${c.tag}</span>
              </div>
              <p class="card-desc">${escapeHtml(c.desc)}</p>
              <div class="card-meta">
                <span>Custo: <strong class="gold">${formatCompactBrl(cost)}</strong></span>
                <span>Calor: ${c.heatAdd >= 0 ? '+' : ''}${c.heatAdd}</span>
                <span>${c.durationDays}d</span>
              </div>
              <div class="card-actions">
                <button class="btn ${c.direction === 'cool' ? 'btn-outline' : 'btn-gold'} btn-sm" data-launch-camp="${c.id}" ${!afford ? 'disabled' : ''}>EXECUTAR</button>
              </div>
            </div>
          `;
        }).join('')}
      </div>

      ${s.activeCampaigns.length > 0 ? `
        <div class="card">
          <div class="card-title" style="margin-bottom:6px;">Operações em Curso</div>
          ${s.activeCampaigns.map((cm) => `
            <div class="card-row" style="font-family:var(--font-mono);font-size:11px;padding:3px 0;">
              <span>${cm.targetTicker} • ${cm.dailyImpact >= 0 ? '▲' : '▼'} ${(cm.dailyImpact * 100).toFixed(2)}%/dia</span>
              <span class="gold">${cm.remainingDays}d restantes</span>
            </div>
          `).join('')}
        </div>
      ` : ''}
    `;

    $('#press-mode').onchange = (e) => { uiState.pressTargetMode = e.target.value; renderShadowPress(el); };
    $('#press-target').onchange = (e) => {
      if (uiState.pressTargetMode === 'asset') uiState.pressTargetTicker = e.target.value;
      else uiState.pressTargetRivalId = e.target.value;
    };
    el.querySelectorAll('[data-launch-camp]').forEach((b) => {
      b.onclick = () => {
        const res = launchShadowCampaign(
          s,
          b.dataset.launchCamp,
          uiState.pressTargetMode === 'asset' ? uiState.pressTargetTicker : null,
          uiState.pressTargetMode === 'rival' ? uiState.pressTargetRivalId : null
        );
        if (!res.ok) { AudioEngine.play('error'); toast(res.msg, 'bear'); return; }
        if (res.fined > 0) {
          AudioEngine.play('alert');
          ctx.animator.triggerFlash('231,76,60', 0.25);
          toast(`Investigação! Multa de ${formatBrl(res.fined)} e bloqueio de ${res.frozen}d.`, 'alert');
        } else {
          AudioEngine.play('shadow');
          ctx.animator.triggerFlash('212,175,55', 0.16);
          toast(`Campanha "${res.camp.name}" publicada!`, 'gold');
        }
        ctx.save(); renderActiveTab();
      };
    });
  }

  // ── TAB 5: BIBLIOTECA, RITUAL & SAÚDE ────────────────────────────
  function renderLibrary(el) {
    const s = ctx.state;
    const clinicCost = Math.round(280 + s.player.level * 180 + Math.min(25000, computeNetWorthBrl(s) * 0.004));
    const maxAge = computeMaxAge(s, getBookBonuses(s));

    el.innerHTML = `
      <div class="panel-head">
        <div>
          <h2>BIBLIOTECA &amp; SAÚDE</h2>
          <p class="panel-sub">Rituais de leitura, café, foco e preservação biológica ao longo de séculos.</p>
        </div>
        <span class="badge badge-gold">${s.ownedBooks.length}/${BOOKS.length} OBRAS</span>
      </div>

      <div class="kpi-strip">
        <div class="kpi-box"><div class="kpi-lbl">Saúde</div><div class="kpi-val ${s.player.health < 35 ? 'bear' : 'bull'}">${Math.round(s.player.health)}%</div></div>
        <div class="kpi-box"><div class="kpi-lbl">Foco</div><div class="kpi-val gold">${Math.round(s.player.focus)} / 100</div></div>
        <div class="kpi-box"><div class="kpi-lbl">Expectativa</div><div class="kpi-val">${Math.floor(s.player.age)} / ${maxAge}a</div></div>
      </div>

      <div class="card card-gold">
        <div class="card-title">Rituais Diários</div>
        <div class="card-actions">
          <button class="btn btn-gold btn-sm" id="lib-coffee">☕ Café + Leitura (R$ 18 • +12 Foco, +36 XP)</button>
          <button class="btn btn-outline btn-sm" id="lib-meditate">☽ Descanso &amp; Silêncio (+35 Energia, +6 Saúde)</button>
          <button class="btn btn-bull btn-sm" id="lib-clinic">✚ Clínica Privada (${formatCompactBrl(clinicCost)})</button>
        </div>
      </div>

      <div class="grid-2">
        ${BOOKS.map((b) => {
          const owned = s.ownedBooks.includes(b.id);
          return `
            <div class="card ${owned ? 'card-gold' : ''}">
              <div class="card-row">
                <strong class="card-title">${escapeHtml(b.title)}</strong>
                ${owned ? '<span class="badge badge-bull">LIDO</span>' : `<span class="num gold" style="font-size:11px;">${formatCompactBrl(b.costBrl)}</span>`}
              </div>
              <p class="card-desc">${escapeHtml(b.desc)}</p>
              ${!owned ? `<div class="card-actions"><button class="btn btn-outline btn-sm" data-buy-book="${b.id}" ${s.cashBrl < b.costBrl ? 'disabled' : ''}>ADQUIRIR OBRA</button></div>` : ''}
            </div>
          `;
        }).join('')}
      </div>
    `;

    $('#lib-coffee').onclick = () => {
      const res = performLibraryAction(s, 'coffee_study');
      if (!res.ok) { AudioEngine.play('error'); toast(res.msg, 'bear'); return; }
      AudioEngine.play(res.leveledUp ? 'levelUp' : 'click');
      toast(res.msg, 'gold');
      ctx.save(); renderActiveTab();
    };
    $('#lib-meditate').onclick = () => {
      const res = performLibraryAction(s, 'meditate');
      AudioEngine.play('dividend');
      toast(res.msg, 'bull');
      ctx.save(); renderActiveTab();
    };
    $('#lib-clinic').onclick = () => {
      const res = performLibraryAction(s, 'clinic');
      if (!res.ok) { AudioEngine.play('error'); toast(res.msg, 'bear'); return; }
      AudioEngine.play('dividend');
      toast(res.msg, 'bull');
      ctx.save(); renderActiveTab();
    };
    el.querySelectorAll('[data-buy-book]').forEach((b) => {
      b.onclick = () => {
        const res = buyBook(s, b.dataset.buyBook);
        if (!res.ok) { AudioEngine.play('error'); toast(res.msg, 'bear'); return; }
        AudioEngine.play('levelUp');
        ctx.animator.triggerGoldWave();
        toast(`"${res.book.title}" incorporado (+${res.xp} XP)!`, 'gold');
        ctx.save(); renderActiveTab();
      };
    });
  }

  // ── TAB 6: IMPÉRIO, HOLDINGS, RIVAIS & DINASTIA ──────────────────
  function renderEmpire(el) {
    const s = ctx.state;
    const books = getBookBonuses(s);
    const trait = getEffectiveTrait(s);
    const hYield = computeHoldingDailyYieldUsd(s, books, trait.mods);
    const hVal = computeHoldingTotalValueUsd(s);
    const maxAge = computeMaxAge(s, books);

    el.innerHTML = `
      <div class="panel-head">
        <div>
          <h2>IMPÉRIO &amp; DINASTIA (300 ANOS)</h2>
          <p class="panel-sub">Ano ${s.year}/300 • ${s.holding.controlledCountries.length}/28 jurisdições alcançadas • ${s.chronicle.length} gerações concluídas</p>
        </div>
        <span class="badge badge-gold">G${s.player.generation}</span>
      </div>

      <div class="filter-row">
        <button class="chip ${uiState.empireSubTab === 'holding' ? 'active' : ''}" data-emp-sub="holding">Holding &amp; Cadeias</button>
        <button class="chip ${uiState.empireSubTab === 'rivals' ? 'active' : ''}" data-emp-sub="rivals">Rivais Dinásticos (${s.rivals.length})</button>
        <button class="chip ${uiState.empireSubTab === 'dynasty' ? 'active' : ''}" data-emp-sub="dynasty">Linhagem &amp; Sucessão</button>
      </div>

      <div id="empire-sub-mount"></div>
    `;

    el.querySelectorAll('[data-emp-sub]').forEach((b) => {
      b.onclick = () => { uiState.empireSubTab = b.dataset.empSub; renderEmpire(el); };
    });

    const mount = $('#empire-sub-mount');

    if (uiState.empireSubTab === 'holding') {
      if (!s.holding.founded) {
        mount.innerHTML = `
          <div class="card card-gold">
            <h3 class="card-title" style="font-family:var(--font-display);font-size:17px;color:var(--gold-hi);">Constituir Holding Soberana</h3>
            <p class="card-desc">Converta capital em USD para registrar sua holding matriz e destravar subsidiárias em 6 cadeias produtivas com sinergia vertical (+18% por elo conectado).</p>
            <div class="form-grid-2" style="margin:12px 0;">
              <input id="holding-name-in" class="input-dark" value="${escapeHtml(s.holding.name)}" maxlength="36" />
              <button id="btn-found-holding" class="btn btn-gold" ${s.cashUsd < s.holding.foundCostUsd ? 'disabled' : ''}>REGISTRAR (${formatCompactUsd(s.holding.foundCostUsd)})</button>
            </div>
            <p class="card-meta">Seu saldo em moeda forte: <strong class="gold">${formatCompactUsd(s.cashUsd)}</strong></p>
          </div>
        `;
        $('#btn-found-holding').onclick = () => {
          const res = foundHolding(s, $('#holding-name-in').value);
          if (!res.ok) { AudioEngine.play('error'); toast(res.msg, 'bear'); return; }
          AudioEngine.play('generation');
          ctx.animator.triggerGoldWave();
          toast(`${s.holding.name} constituída com sucesso!`, 'gold');
          ctx.save(); renderActiveTab();
        };
      } else {
        mount.innerHTML = `
          <div class="kpi-strip" style="margin-bottom:10px;">
            <div class="kpi-box"><div class="kpi-lbl">Valor Holding</div><div class="kpi-val gold">${formatCompactUsd(hVal)}</div></div>
            <div class="kpi-box"><div class="kpi-lbl">Fluxo Diário</div><div class="kpi-val bull">+${formatCompactUsd(hYield.totalUsd)}/d</div></div>
            <div class="kpi-box"><div class="kpi-lbl">Sinergias</div><div class="kpi-val">${hYield.synergyPairs} elos (+${hYield.synergyBonus}%)</div></div>
          </div>
          <div class="grid-2">
            ${SECTORS.map((sec) => {
              const sub = s.holding.subsidiaries[sec.id] || { level: 0, valueUsd: 0 };
              const costUsd = getHoldingUpgradeCostUsd(s, sec.id);
              const synActive = (s.holding.subsidiaries[sec.synergyWith]?.level || 0) > 0;
              return `
                <div class="card ${sub.level > 0 ? 'card-gold' : ''}">
                  <div class="card-row">
                    <strong class="card-title">${sec.icon} ${sec.name}</strong>
                    <span class="badge ${sub.level > 0 ? 'badge-gold' : ''}">NV ${sub.level}/10</span>
                  </div>
                  <p class="card-desc">${escapeHtml(sec.desc)}</p>
                  <div class="card-meta">
                    <span>Valor: ${formatCompactUsd(sub.valueUsd)}</span>
                    ${synActive ? '<span class="bull">Sinergia +18%</span>' : `<span class="muted">Conecta: ${sec.synergyWith}</span>`}
                  </div>
                  <div class="card-actions">
                    <button class="btn btn-gold btn-sm" data-upg-sec="${sec.id}" ${s.cashUsd < costUsd || sub.level >= 10 ? 'disabled' : ''}>
                      ${sub.level === 0 ? 'FUNDIR' : 'EXPANDIR'} (${formatCompactUsd(costUsd)})
                    </button>
                  </div>
                </div>
              `;
            }).join('')}
          </div>
        `;
        mount.querySelectorAll('[data-upg-sec]').forEach((b) => {
          b.onclick = () => {
            const res = upgradeSubsidiary(s, b.dataset.upgSec);
            if (!res.ok) { AudioEngine.play('error'); toast(res.msg, 'bear'); return; }
            AudioEngine.play('buy');
            toast(`${res.sector.name} expandido para Nv ${res.level}!`, 'bull');
            ctx.save(); renderActiveTab();
          };
        });
      }
    } else if (uiState.empireSubTab === 'rivals') {
      mount.innerHTML = `
        <div class="card-list">
          ${s.rivals.map((r) => {
            const rel = getRelationLabel(r.relation);
            const orig = COUNTRY_BY_ID[r.origin];
            return `
              <div class="card">
                <div class="card-row">
                  <div>
                    <div class="card-title" style="color:${r.color};">${r.emblem} ${escapeHtml(r.name)} ${orig ? orig.flag : ''}</div>
                    <p class="card-desc">${escapeHtml(r.desc)}</p>
                  </div>
                  <div class="mk-price">
                    <strong class="gold">${formatCompactUsd(r.wealthUsd)}</strong>
                    <span class="${rel.cls}">${rel.text}</span>
                  </div>
                </div>
                <div class="card-meta">
                  <span>Setor: ${r.focusSector}</span>
                  <span>Agressividade: ${Math.round(r.aggression * 100)}%</span>
                  ${r.truceDays > 0 ? `<span class="bull">Trégua: ${r.truceDays}d</span>` : ''}
                </div>
                <div class="card-actions">
                  <button class="btn btn-outline btn-sm" data-rival-act="truce" data-rival-id="${r.id}">Trégua (US$ 18K)</button>
                  <button class="btn btn-bull btn-sm" data-rival-act="poison_pill" data-rival-id="${r.id}">Poison Pill (US$ 35K)</button>
                  <button class="btn btn-danger btn-sm" data-rival-act="raid" data-rival-id="${r.id}">Ataque Hostil (US$ 28K)</button>
                </div>
              </div>
            `;
          }).join('')}
        </div>
      `;
      mount.querySelectorAll('[data-rival-act]').forEach((b) => {
        b.onclick = () => {
          const res = rivalDiplomacy(s, b.dataset.rivalId, b.dataset.rivalAct);
          if (!res.ok) { AudioEngine.play('error'); toast(res.msg, 'bear'); return; }
          AudioEngine.play(b.dataset.rivalAct === 'raid' ? 'shadow' : 'buy');
          toast(res.msg, 'gold');
          ctx.save(); renderActiveTab();
        };
      });
    } else {
      // DYNASTY & SUCCESSION
      const taxInfo = getSuccessionTaxPreview(s, false);
      mount.innerHTML = `
        <div class="card card-gold" style="margin-bottom:10px;">
          <div class="card-row">
            <div>
              <div class="card-title">${escapeHtml(s.player.name)} — Geração ${s.player.generation}</div>
              <p class="card-desc">Traço: <strong>${trait.icon} ${trait.name}</strong> — ${escapeHtml(trait.desc)}</p>
            </div>
            <button id="btn-abdicate" class="btn btn-gold btn-sm">CONSELHO DE SUCESSÃO</button>
          </div>
          <div class="card-meta">
            <span>Idade: ${Math.floor(s.player.age)} / ${maxAge} anos</span>
            <span>Lealdade: ${s.player.loyalty}%</span>
            <span>Imposto Herança (${taxInfo.countryFlag} ${taxInfo.countryName}): ${(taxInfo.effectiveRate * 100).toFixed(1)}%</span>
            <span>Cofre Blindado: <strong class="gold">${formatCompactUsd(s.vaultUsd)}</strong></span>
          </div>
        </div>
        <div class="card" style="margin-bottom:10px;">
          <div class="card-row" style="margin-bottom:6px;">
            <span class="card-title">Evolução Patrimonial (Escala Log)</span>
            <span class="num gold" style="font-size:11px;">Pico: ${formatCompactBrl(s.peakNetWorthBrl)}</span>
          </div>
          ${renderNetWorthChartSvg(s.netWorthHistory || [s.peakNetWorthBrl])}
        </div>
        <div class="card">
          <div class="card-title" style="margin-bottom:8px;">Crônica da Linhagem (${s.chronicle.length} anteriores)</div>
          ${s.chronicle.length === 0
            ? `<p class="card-desc">A Geração 1 ainda escreve o primeiro capítulo. Abdique ou alcance o fim biológico para convocar o Conselho de Sucessão.</p>`
            : s.chronicle.slice().reverse().map((g) => {
                const tr = TRAIT_BY_ID[g.traitId];
                return `<div class="card-row" style="padding:6px 0;border-bottom:1px solid rgba(255,255,255,0.06);font-size:11.5px;">
                  <span><strong class="gold">G${g.generation} ${escapeHtml(g.name)}</strong> (${tr ? tr.name : ''}) • A${g.startYear}–A${g.endYear}</span>
                  <span class="muted">${g.cause} • Pico ${formatCompactBrl(g.peakNetWorthBrl)}</span>
                </div>`;
              }).join('')}
        </div>
      `;
      $('#btn-abdicate').onclick = () => {
        triggerSuccessionCouncil(s, 'Abdicação Voluntária');
        openSuccessionModal();
      };
    }
  }

  // ── MODALS: DILEMMA, SUCCESSION, MENU, NEWS, VICTORY ────────────
  function openDilemmaModal() {
    const s = ctx.state;
    const d = s.pendingDilemma;
    if (!d) return;
    AudioEngine.play('alert');
    openModal(`
      <div class="modal-header">
        <div>
          <span class="badge badge-gold">${d.badge}</span>
          <h3 class="modal-title" style="margin-top:6px;">${escapeHtml(d.title)}</h3>
        </div>
      </div>
      <p class="card-desc" style="font-size:13px;margin-bottom:14px;">${escapeHtml(d.desc)}</p>
      <div class="card-list">
        ${d.choices.map((ch) => `
          <button class="btn ${ch.tone === 'gold' ? 'btn-gold' : ch.tone === 'bull' ? 'btn-bull' : ch.tone === 'danger' ? 'btn-danger' : 'btn-outline'}"
                  style="justify-content:space-between;text-align:left;white-space:normal;padding:12px 14px;"
                  data-dil-choice="${ch.id}">
            <span><strong>${escapeHtml(ch.label)}</strong></span>
            <span style="font-size:10.5px;opacity:0.85;">${escapeHtml(ch.hint)}</span>
          </button>
        `).join('')}
      </div>
    `, false, false);

    document.querySelectorAll('[data-dil-choice]').forEach((b) => {
      b.onclick = () => {
        const res = resolveDilemmaChoice(s, b.dataset.dilChoice);
        closeModal();
        AudioEngine.play('gold');
        toast(res.outcome, 'gold');
        ctx.save();
        renderActiveTab();
      };
    });
  }

  function openSuccessionModal() {
    const s = ctx.state;
    const ps = s.pendingSuccession;
    if (!ps) return;
    if (!uiState.selectedHeirId || !ps.candidates.some((c) => c.id === uiState.selectedHeirId)) {
      uiState.selectedHeirId = ps.candidates[0].id;
    }

    const draw = () => {
      const tax = getSuccessionTaxPreview(s, uiState.useOffshoreTrust);
      openModal(`
        <div class="modal-header">
          <div>
            <span class="badge badge-gold">CONSELHO DE SUCESSÃO</span>
            <h3 class="modal-title" style="margin-top:4px;">Transição para a Geração ${s.player.generation + 1}</h3>
          </div>
        </div>
        <p class="panel-sub">Causa: <strong>${escapeHtml(ps.cause)}</strong> • Sede: ${tax.countryFlag} ${tax.countryName} • Imposto efetivo: <strong class="warn">${(tax.effectiveRate * 100).toFixed(1)}%</strong> (Cofre Blindado protegido: ${formatCompactUsd(s.vaultUsd)}).</p>
        <div class="heir-grid">
          ${ps.candidates.map((h) => {
            const tr = TRAIT_BY_ID[h.traitId];
            const sel = h.id === uiState.selectedHeirId;
            return `
              <div class="heir-card ${sel ? 'selected' : ''}" data-pick-heir="${h.id}">
                <div class="card-row"><strong class="gold">${tr.icon} ${tr.name}</strong><span class="badge">${h.age}a</span></div>
                <div class="card-title" style="margin-top:6px;">${escapeHtml(h.name)}</div>
                <div class="card-desc">${h.roleLabel}</div>
                <div class="card-meta" style="margin-top:8px;">
                  <span>Saúde ${h.health}%</span>
                  <span>Foco ${h.focus}</span>
                  <span class="${h.loyalty < 76 ? 'warn' : 'bull'}">Lealdade ${h.loyalty}%</span>
                </div>
                <p class="card-desc" style="font-size:10.5px;margin-top:6px;">${escapeHtml(tr.desc)}</p>
              </div>
            `;
          }).join('')}
        </div>
        <label style="display:flex;align-items:center;gap:8px;font-size:12px;margin-bottom:14px;cursor:pointer;">
          <input type="checkbox" id="chk-trust" ${uiState.useOffshoreTrust ? 'checked' : ''} />
          <span>Acionar Trust Offshore de Sucessão (reduz -35% do imposto sobre liquidez, taxa até 4%)</span>
        </label>
        <div class="card-actions" style="justify-content:flex-end;">
          <button id="btn-confirm-heir" class="btn btn-gold btn-lg">COROAR HERDEIRO</button>
        </div>
      `, true, false);

      document.querySelectorAll('[data-pick-heir]').forEach((c) => {
        c.onclick = () => { uiState.selectedHeirId = c.dataset.pickHeir; draw(); };
      });
      $('#chk-trust').onchange = (e) => { uiState.useOffshoreTrust = e.target.checked; draw(); };
      $('#btn-confirm-heir').onclick = () => {
        const res = confirmSuccession(s, uiState.selectedHeirId, uiState.useOffshoreTrust);
        closeModal();
        AudioEngine.play('generation');
        ctx.animator.triggerGoldWave();
        toast(`Geração ${res.heir.generation} iniciada: ${res.heir.name} (${res.trait.name})!`, 'gold');
        ctx.save();
        renderActiveTab();
      };
    };
    draw();
  }

  function openMenuModal() {
    const s = ctx.state;
    const nw = computeNetWorthBrl(s);
    openModal(`
      <div class="modal-header">
        <h3 class="modal-title">MENU &amp; INTEGRIDADE</h3>
        <button class="btn btn-ghost btn-sm" data-close-modal>✕</button>
      </div>
      <div class="kpi-strip" style="margin-bottom:12px;">
        <div class="kpi-box"><div class="kpi-lbl">IntegrityGuard</div><div class="kpi-val bull">VERIFICADO ✓</div></div>
        <div class="kpi-box"><div class="kpi-lbl">Pico Patrimônio</div><div class="kpi-val gold">${formatCompactBrl(s.peakNetWorthBrl)}</div></div>
        <div class="kpi-box"><div class="kpi-lbl">Trades / Migrações</div><div class="kpi-val">${s.stats.totalTrades} / ${s.stats.totalMigrations}</div></div>
      </div>
      <div class="card" style="margin-bottom:12px;">
        <div class="card-title" style="margin-bottom:8px;">Áudio &amp; Ambiência</div>
        <div style="display:grid;gap:8px;">
          <label class="card-row"><span>Trilha Orquestral</span><input id="sl-music" type="range" min="0" max="1" step="0.05" value="${AudioEngine.musicVolume}" /></label>
          <label class="card-row"><span>Efeitos Sonoros (SFX)</span><input id="sl-sfx" type="range" min="0" max="1" step="0.05" value="${AudioEngine.sfxVolume}" /></label>
        </div>
      </div>
      <div class="card-actions" style="flex-direction:column;">
        <button id="menu-save" class="btn btn-gold">SALVAR PROGRESSO AGORA</button>
        <button id="menu-export" class="btn btn-outline">COPIAR BACKUP ASSINADO</button>
        <button id="menu-import" class="btn btn-outline">IMPORTAR BACKUP</button>
        <button id="menu-news" class="btn btn-ghost">VER CRÔNICA / NOTÍCIAS</button>
        <button id="menu-cover" class="btn btn-ghost">VOLTAR À CAPA</button>
        <button id="menu-reset" class="btn btn-danger">APAGAR SAVE E REINICIAR</button>
      </div>
    `);

    $('#sl-music').oninput = (e) => AudioEngine.setMusicVolume(e.target.value);
    $('#sl-sfx').oninput = (e) => AudioEngine.setSfxVolume(e.target.value);
    $('#menu-save').onclick = () => { ctx.save(); toast('Save gravado e assinado com sucesso.', 'bull'); };
    $('#menu-export').onclick = () => {
      try {
        const code = IntegrityGuard.exportBackup(s);
        navigator.clipboard?.writeText(code).catch(() => {});
        prompt('Copie seu código de backup assinado:', code);
      } catch (err) {
        toast(`Erro ao exportar: ${err.message}`, 'bear');
      }
    };
    $('#menu-import').onclick = () => {
      const code = prompt('Cole seu código SHADOW1...:');
      if (!code) return;
      const res = IntegrityGuard.importBackup(code);
      if (!res.ok) { AudioEngine.play('error'); toast(res.reason, 'bear'); return; }
      ctx.replaceState(res.state);
      closeModal();
      toast(`Backup restaurado (Ano ${res.state.year} — ${formatCompactBrl(nw)}).`, 'bull');
    };
    $('#menu-news').onclick = openNewsModal;
    $('#menu-cover').onclick = () => { closeModal(); ctx.showScreen('cover'); };
    $('#menu-reset').onclick = () => {
      if (confirm('Tem certeza? Isso apagará toda a dinastia salva e reiniciará no Ano 1 — Dia 1 com R$ 150,00.')) {
        closeModal();
        ctx.resetNewGame();
      }
    };
  }

  function openNewsModal() {
    const s = ctx.state;
    openModal(`
      <div class="modal-header">
        <h3 class="modal-title">BOLETIM GLOBAL &amp; CRÔNICA</h3>
        <button class="btn btn-ghost btn-sm" data-close-modal>✕</button>
      </div>
      <div style="display:flex;flex-direction:column;gap:7px;max-height:58vh;overflow-y:auto;">
        ${(s.newsLog || []).slice(0, 35).map((n) => `
          <div class="card" style="padding:8px 10px;">
            <div class="card-row" style="font-family:var(--font-mono);font-size:10px;">
              <span class="${n.severity === 'gold' ? 'gold' : n.severity === 'alert' ? 'bear' : n.severity === 'bull' ? 'bull' : 'muted'}">[${n.tag}]</span>
              <span class="muted">A${n.year} • M${n.month} • D${n.day}</span>
            </div>
            <p style="margin:3px 0 0;font-size:12px;">${escapeHtml(n.text)}</p>
          </div>
        `).join('')}
      </div>
    `, true);
  }

  function openVictoryModal() {
    const s = ctx.state;
    const nw = computeNetWorthBrl(s);
    openModal(`
      <div class="modal-header">
        <h3 class="modal-title">🏆 300 ANOS CONCLUÍDOS — LEGADO IMORTAL</h3>
      </div>
      <p class="card-desc" style="font-size:13px;">A linhagem <strong>${escapeHtml(s.dynastyName)}</strong> atravessou três séculos de crises, guerras, juros e sucessões!</p>
      <div class="kpi-strip" style="margin:14px 0;">
        <div class="kpi-box"><div class="kpi-lbl">Patrimônio Final</div><div class="kpi-val gold">${formatCompactBrl(nw)}</div></div>
        <div class="kpi-box"><div class="kpi-lbl">Gerações</div><div class="kpi-val">${s.player.generation}</div></div>
        <div class="kpi-box"><div class="kpi-lbl">Países / Livros</div><div class="kpi-val">${s.holding.controlledCountries.length}/28 • ${s.ownedBooks.length}/12</div></div>
      </div>
      <div class="card-actions" style="justify-content:flex-end;">
        <button id="vic-sandbox" class="btn btn-gold">CONTINUAR (MODO SANDBOX)</button>
        <button id="vic-new" class="btn btn-outline">NOVA DINASTIA</button>
      </div>
    `, true, false);
    $('#vic-sandbox').onclick = () => { s.sandboxMode = true; closeModal(); ctx.save(); };
    $('#vic-new').onclick = () => { closeModal(); ctx.resetNewGame(); };
  }

  return {
    toast,
    closeModal,
    updateHud,
    renderActiveTab,
    openDilemmaModal,
    openSuccessionModal,
    openMenuModal,
    openNewsModal,
    openVictoryModal,
  };
}

function escapeHtml(str) {
  return String(str ?? '').replace(/[&<>"']/g, (m) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  }[m]));
}
