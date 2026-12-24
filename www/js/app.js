/**
 * Application Bootstrap & Main Controller for 金 SHADOW.
 * Coordinates Loading -> IntegrityGuard -> Cover -> Intro Video (with autoplay fallback) -> Game.
 */

import { IntegrityGuard } from './integrity.js';
import { AudioEngine } from './audio.js';
import { Animator } from './animator.js';
import {
  advanceDay,
  advanceDays,
  computeNetWorthBrl,
  createInitialState,
  formatCompactBrl,
} from './state.js';
import { createUIController } from './ui.js';

const $ = (sel) => document.querySelector(sel);

const ctx = {
  state: null,
  activeTab: 'career',
  animator: Animator,
  ui: null,

  showScreen(name) {
    document.querySelectorAll('.screen').forEach((sc) => {
      sc.classList.toggle('active', sc.id === `screen-${name}`);
    });
    Animator.setScreen(name);
    if (name === 'game' && this.ui) {
      this.ui.renderActiveTab();
    }
  },

  save() {
    if (!this.state) return;
    const res = IntegrityGuard.save(this.state);
    if (!res.ok) {
      triggerTamperLock(res.reason);
    }
  },

  replaceState(newState) {
    this.state = newState;
    this.save();
    this.showScreen('game');
    this.ui.renderActiveTab();
  },

  resetNewGame() {
    IntegrityGuard.clearSave();
    this.state = createInitialState('Alexandre Shadow', 'Shadow');
    this.activeTab = 'career';
    this.save();
    this.showScreen('game');
    this.ui.renderActiveTab();
    this.ui.toast('Nova linhagem iniciada: Ano 1 — Dia 1 com R$ 150,00!', 'gold');
  },
};

ctx.ui = createUIController(ctx);

function triggerTamperLock(reason) {
  $('#tamper-reason').textContent = reason || 'Assinatura de integridade violada.';
  ctx.showScreen('tamper');
}

window.addEventListener('shadow:tamper', (e) => {
  triggerTamperLock(e.detail?.reason);
});

function refreshCoverSaveState() {
  const info = IntegrityGuard.inspect();
  const contBtn = $('#btn-continue-game');
  const metaEl = $('#cover-save-meta');
  if (!info.exists) {
    contBtn.classList.add('hidden');
    metaEl.classList.add('hidden');
    return;
  }
  if (!info.valid) {
    triggerTamperLock(info.reason);
    return;
  }
  const s = info.state;
  const nw = computeNetWorthBrl(s);
  contBtn.classList.remove('hidden');
  metaEl.classList.remove('hidden');
  metaEl.textContent = `Save íntegro: G${s.player.generation} • Ano ${s.year} M${s.month} D${s.day} • Patrimônio ${formatCompactBrl(nw)}`;
}

function playIntroThenStart() {
  ctx.showScreen('intro');
  const video = $('#intro-video');
  const fallback = $('#intro-fallback');
  const soundBtn = $('#btn-intro-sound');
  let finished = false;
  let fallbackTimer = null;

  const finishIntro = () => {
    if (finished) return;
    finished = true;
    clearTimeout(fallbackTimer);
    try { video.pause(); video.currentTime = 0; } catch { /* ignore */ }
    ctx.showScreen('game');
    AudioEngine.unlockAndStartAmbient();
    ctx.ui.toast('Ano 1 — Dia 1. Bem-vindo à casa 金 SHADOW.', 'gold');
  };

  $('#btn-skip-intro').onclick = finishIntro;
  soundBtn.onclick = () => {
    video.muted = !video.muted;
    soundBtn.textContent = video.muted ? '🔇 ATIVAR SOM' : '🔊 SOM ATIVO';
    if (!video.muted) video.play().catch(() => {});
  };

  video.onended = finishIntro;
  video.onerror = () => {
    video.classList.add('hidden');
    fallback.classList.remove('hidden');
    fallbackTimer = setTimeout(finishIntro, 2400);
  };

  // Hard safety timeout so WebView can never stall on intro
  fallbackTimer = setTimeout(finishIntro, 14500);

  video.classList.remove('hidden');
  fallback.classList.add('hidden');
  video.muted = true;
  soundBtn.textContent = '🔇 ATIVAR SOM';
  video.currentTime = 0;

  const playPromise = video.play();
  if (playPromise && typeof playPromise.catch === 'function') {
    playPromise.catch(() => {
      // Autoplay blocked by WebView — show graceful static emblem fallback then enter game
      video.classList.add('hidden');
      fallback.classList.remove('hidden');
      clearTimeout(fallbackTimer);
      fallbackTimer = setTimeout(finishIntro, 2000);
    });
  }
}

function bindEvents() {
  // Tamper reset button
  $('#btn-tamper-reset').onclick = () => {
    IntegrityGuard.clearSave();
    refreshCoverSaveState();
    ctx.showScreen('cover');
    ctx.ui.toast('Save corrompido removido. Sessão limpa e pronta.', 'gold');
  };

  // Cover actions
  $('#btn-start-game').onclick = () => {
    AudioEngine.unlockAndStartAmbient();
    AudioEngine.play('click');
    const info = IntegrityGuard.inspect();
    if (info.exists && info.valid) {
      if (!confirm('Iniciar nova jornada substituirá o save atual. Deseja continuar?')) return;
    }
    ctx.state = createInitialState('Alexandre Shadow', 'Shadow');
    ctx.activeTab = 'career';
    ctx.save();
    playIntroThenStart();
  };

  $('#btn-continue-game').onclick = () => {
    AudioEngine.unlockAndStartAmbient();
    AudioEngine.play('click');
    const info = IntegrityGuard.inspect();
    if (!info.valid) {
      triggerTamperLock(info.reason);
      return;
    }
    ctx.state = info.state;
    ctx.showScreen('game');
    if (ctx.state.pendingSuccession) ctx.ui.openSuccessionModal();
    else if (ctx.state.pendingDilemma) ctx.ui.openDilemmaModal();
  };

  // Audio toggles
  const handleMute = () => {
    const muted = AudioEngine.toggleMute();
    ctx.ui.updateHud();
    if (!muted) AudioEngine.play('click');
  };
  $('#btn-cover-mute').onclick = handleMute;
  $('#btn-hud-mute').onclick = handleMute;

  // Time advance buttons
  const handleAdvance = (days) => {
    if (!ctx.state) return;
    if (ctx.state.pendingSuccession) { ctx.ui.openSuccessionModal(); return; }
    if (ctx.state.pendingDilemma) { ctx.ui.openDilemmaModal(); return; }
    AudioEngine.unlockAndStartAmbient();

    const summary = days === 1
      ? (() => {
          const r = advanceDay(ctx.state, true);
          return {
            days: r.blocked ? 0 : 1,
            events: r.events || [],
            dividends: r.events?.filter((e) => e.type === 'dividend').reduce((a, b) => a + b.amountBrl, 0) || 0,
            macros: r.events?.filter((e) => e.type === 'macro').map((e) => e.event.title) || [],
            stoppedBy: r.blocked ? r.reason : null,
          };
        })()
      : advanceDays(ctx.state, days);

    AudioEngine.play('day');
    if (summary.dividends > 0) {
      AudioEngine.play('dividend');
      ctx.ui.toast(`Dividendos mensais: +${formatCompactBrl(summary.dividends)}!`, 'bull');
    }
    if (summary.macros.length > 0) {
      AudioEngine.play('alert');
      ctx.ui.toast(`Choque Macro: ${summary.macros[0]}`, 'gold');
    }
    if (summary.events.some((e) => e.type === 'burnout')) {
      AudioEngine.play('alert');
      ctx.ui.toast('BURNOUT! Cuide da saúde na Biblioteca.', 'bear');
    }

    ctx.save();
    ctx.ui.renderActiveTab();

    if (ctx.state.pendingSuccession) ctx.ui.openSuccessionModal();
    else if (ctx.state.pendingDilemma) ctx.ui.openDilemmaModal();
    else if (summary.events.some((e) => e.type === 'victory')) ctx.ui.openVictoryModal();
  };

  $('#btn-next-day').onclick = () => handleAdvance(1);
  $('#btn-next-week').onclick = () => handleAdvance(7);
  $('#btn-next-month').onclick = () => handleAdvance(30);

  $('#btn-menu').onclick = () => {
    AudioEngine.play('click');
    ctx.ui.openMenuModal();
  };

  // Terminal tabs
  document.querySelectorAll('.tab-btn').forEach((btn) => {
    btn.onclick = () => {
      AudioEngine.play('click');
      ctx.activeTab = btn.dataset.tab;
      ctx.ui.renderActiveTab();
    };
  });

  // Canvas panel quick shortcuts
  document.querySelectorAll('[data-jump-tab]').forEach((btn) => {
    btn.onclick = () => {
      AudioEngine.play('click');
      ctx.activeTab = btn.dataset.jumpTab;
      ctx.ui.renderActiveTab();
    };
  });

  // Ticker click opens News modal
  const ticker = $('#news-ticker');
  ticker.onclick = () => ctx.ui.openNewsModal();
  ticker.onkeydown = (e) => { if (e.key === 'Enter' || e.key === ' ') ctx.ui.openNewsModal(); };

  // Global keyboard shortcuts (helpful on desktop/tablets)
  window.addEventListener('keydown', (e) => {
    if (!$('#screen-game').classList.contains('active')) return;
    if (!$('#modal-root').classList.contains('hidden')) {
      if (e.key === 'Escape' && !ctx.state?.pendingSuccession && !ctx.state?.pendingDilemma) {
        ctx.ui.closeModal();
      }
      return;
    }
    if (['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement?.tagName)) return;
    if (e.key === ' ') {
      e.preventDefault();
      handleAdvance(1);
    } else if (e.key === '1') { ctx.activeTab = 'career'; ctx.ui.renderActiveTab(); }
    else if (e.key === '2') { ctx.activeTab = 'market'; ctx.ui.renderActiveTab(); }
    else if (e.key === '3') { ctx.activeTab = 'fx'; ctx.ui.renderActiveTab(); }
    else if (e.key === '4') { ctx.activeTab = 'press'; ctx.ui.renderActiveTab(); }
    else if (e.key === '5') { ctx.activeTab = 'library'; ctx.ui.renderActiveTab(); }
    else if (e.key === '6') { ctx.activeTab = 'empire'; ctx.ui.renderActiveTab(); }
  });
}

async function boot() {
  Animator.attach($('#scene-canvas'), $('#cover-canvas'));
  bindEvents();

  const bar = $('#loading-bar-fill');
  const status = $('#loading-status');
  const steps = [
    [18, 'Validando IntegrityGuard...'],
    [40, 'Carregando 28 jurisdições globais...'],
    [62, 'Inicializando mercados, FIIs e câmbio...'],
    [82, 'Despertando linhagem & Shadow Press...'],
    [100, 'Pronto.'],
  ];

  // Check save integrity right at boot!
  const inspect = IntegrityGuard.inspect();
  for (const [pct, txt] of steps) {
    bar.style.width = `${pct}%`;
    status.textContent = txt;
    await new Promise((r) => setTimeout(r, 150));
    if (pct === 18 && inspect.exists && !inspect.valid) {
      triggerTamperLock(inspect.reason);
      return;
    }
  }

  refreshCoverSaveState();
  ctx.showScreen('cover');
}

// Expose tiny read-only debug handle strictly for automated Playwright inspection
window.__SHADOW_DEBUG__ = {
  getStateSummary: () => ctx.state ? {
    year: ctx.state.year, month: ctx.state.month, day: ctx.state.day,
    cashBrl: ctx.state.cashBrl, cashUsd: ctx.state.cashUsd,
    countryId: ctx.state.countryId, gen: ctx.state.player.generation,
    level: ctx.state.player.level, health: ctx.state.player.health,
  } : null,
};

boot();
