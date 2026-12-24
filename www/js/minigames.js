/**
 * Interactive Precision & Risk Minigames tied to the Career ladder.
 * Players can skip straight to a standard shift (1.0x) or play a crisp 10-15s
 * skill challenge to earn up to 1.85x pay & XP!
 */

import { AudioEngine } from './audio.js';

export function launchMinigame(container, career, onComplete) {
  const mode = career.minigame || 'timing';
  if (mode === 'delivery') {
    return runTimingBar(container, career, {
      title: 'ROTA EXPRESSA NOTURNA',
      subtitle: 'Pare o cursor na janela verde (3 semáforos seguidos) para bônus máximo.',
      rounds: 3,
      speedBase: 1.35,
      zoneWidth: 0.24,
      labels: ['Sinal 1 — Avenida', 'Sinal 2 — Ponte', 'Sinal 3 — Centro'],
    }, onComplete);
  }
  if (mode === 'cargo') {
    return runCargoSort(container, career, onComplete);
  }
  if (mode === 'arbitrage') {
    return runArbitrageReflex(container, career, onComplete);
  }
  if (mode === 'negotiation') {
    return runNegotiationRisk(container, career, onComplete);
  }
  return runTimingBar(container, career, {
    title: 'AUDITORIA RELÂMPAGO',
    subtitle: 'Trave cada linha do balanço dentro da faixa dourada de conformidade.',
    rounds: 3,
    speedBase: 1.55,
    zoneWidth: 0.20,
    labels: ['Caixa', 'Passivo', 'Margem Líquida'],
  }, onComplete);
}

function runTimingBar(container, career, cfg, onComplete) {
  let round = 0;
  let score = 0;
  let pos = 0;
  let dir = 1;
  let targetStart = 0.38;
  let running = true;
  let raf = 0;
  let last = performance.now();

  const render = () => {
    const targetEnd = targetStart + cfg.zoneWidth;
    container.innerHTML = `
      <div class="mg-wrap">
        <div class="mg-kicker">${career.title.toUpperCase()} • ${cfg.rounds - round} RESTANTES</div>
        <h3 class="mg-title">${cfg.title}</h3>
        <p class="mg-sub">${cfg.subtitle}</p>
        <div class="mg-round-label">${cfg.labels[round] || `Etapa ${round + 1}`}</div>
        <div class="mg-bar-track">
          <div class="mg-bar-zone" style="left:${(targetStart * 100).toFixed(1)}%;width:${(cfg.zoneWidth * 100).toFixed(1)}%;"></div>
          <div class="mg-bar-gold" style="left:${((targetStart + cfg.zoneWidth * 0.32) * 100).toFixed(1)}%;width:${(cfg.zoneWidth * 0.36 * 100).toFixed(1)}%;"></div>
          <div id="mg-cursor" class="mg-bar-cursor" style="left:${(pos * 100).toFixed(1)}%;"></div>
        </div>
        <div class="mg-score-row">
          <span>Acertos: <strong>${score.toFixed(1)}</strong> / ${cfg.rounds}</span>
          <span>Zona: ${(targetStart * 100).toFixed(0)}%–${(targetEnd * 100).toFixed(0)}%</span>
        </div>
        <div class="mg-actions">
          <button id="mg-stop-btn" class="btn btn-gold btn-lg">TRAVAR AGORA [ESPAÇO]</button>
          <button id="mg-cancel-btn" class="btn btn-ghost">Turno Simples (1.0×)</button>
        </div>
      </div>
    `;
    const cursorEl = container.querySelector('#mg-cursor');
    const stopBtn = container.querySelector('#mg-stop-btn');
    const cancelBtn = container.querySelector('#mg-cancel-btn');

    const cleanup = () => {
      running = false;
      cancelAnimationFrame(raf);
      window.removeEventListener('keydown', onKey);
    };

    const handleStop = () => {
      if (!running) return;
      const gStart = targetStart + cfg.zoneWidth * 0.32;
      const gEnd = gStart + cfg.zoneWidth * 0.36;
      if (pos >= gStart && pos <= gEnd) {
        score += 1.0;
        AudioEngine.play('hit');
      } else if (pos >= targetStart && pos <= targetEnd) {
        score += 0.7;
        AudioEngine.play('buy');
      } else {
        AudioEngine.play('error');
      }
      round += 1;
      if (round >= cfg.rounds) {
        cleanup();
        const ratio = score / cfg.rounds;
        const mult = Number((0.90 + ratio * 0.95).toFixed(2));
        onComplete({ mult, label: ratio >= 0.85 ? 'Execução Perfeita!' : ratio >= 0.5 ? 'Bom Desempenho' : 'Atraso na Rota' });
        return;
      }
      targetStart = 0.14 + Math.random() * (0.72 - cfg.zoneWidth);
      pos = Math.random() * 0.2;
      dir = 1;
      render();
    };

    const onKey = (e) => {
      if (e.code === 'Space' || e.code === 'Enter') {
        e.preventDefault();
        handleStop();
      }
    };
    window.addEventListener('keydown', onKey);
    stopBtn.addEventListener('click', handleStop);
    cancelBtn.addEventListener('click', () => {
      cleanup();
      onComplete({ mult: 1.0, label: 'Turno Padrão' });
    });

    const step = (now) => {
      if (!running) return;
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const speed = cfg.speedBase + round * 0.28;
      pos += dir * speed * dt;
      if (pos >= 1) { pos = 1; dir = -1; }
      if (pos <= 0) { pos = 0; dir = 1; }
      if (cursorEl) cursorEl.style.left = `${(pos * 100).toFixed(2)}%`;
      raf = requestAnimationFrame(step);
    };
    last = performance.now();
    raf = requestAnimationFrame(step);
  };

  render();
}

function runCargoSort(container, career, onComplete) {
  let round = 0;
  const total = 5;
  let hits = 0;
  const codes = [
    { label: 'OURO • SUIÇA', kind: 'priority' },
    { label: 'GRÃO • PORTO', kind: 'standard' },
    { label: 'CHIPS • ÁSIA', kind: 'priority' },
    { label: 'CARVÃO • SUL', kind: 'standard' },
    { label: 'DOSSIÊ • ALFA', kind: 'priority' },
    { label: 'AÇO • DOCA 4', kind: 'standard' },
  ];
  const timerStart = performance.now();
  const timeLimitMs = 11000;
  let finished = false;
  let current = codes[Math.floor(Math.random() * codes.length)];

  const finish = () => {
    if (finished) return;
    finished = true;
    clearInterval(tickId);
    const ratio = hits / total;
    const mult = Number((0.92 + ratio * 0.90).toFixed(2));
    onComplete({ mult, label: `${hits}/${total} contêineres corretos` });
  };

  const draw = () => {
    const rem = Math.max(0, (timeLimitMs - (performance.now() - timerStart)) / 1000);
    container.innerHTML = `
      <div class="mg-wrap">
        <div class="mg-kicker">PORTO • ${hits}/${total} ACERTOS • ${rem.toFixed(1)}s</div>
        <h3 class="mg-title">TRIAGEM DE CONTÊINER</h3>
        <p class="mg-sub">Separe cargas críticas (<strong>OURO, CHIPS, DOSSIÊ</strong>) para a Doca VIP e comuns para a Doca Padrão.</p>
        <div class="mg-crate">${current.label}</div>
        <div class="mg-actions">
          <button id="mg-std" class="btn btn-outline btn-lg">DOCA PADRÃO</button>
          <button id="mg-vip" class="btn btn-gold btn-lg">DOCA VIP ★</button>
        </div>
        <button id="mg-cancel-btn" class="btn btn-ghost mg-skip">Turno Simples (1.0×)</button>
      </div>
    `;
    const choose = (kind) => {
      if (finished) return;
      if (kind === current.kind) {
        hits++;
        AudioEngine.play('hit');
      } else {
        AudioEngine.play('error');
      }
      round++;
      if (round >= total) { finish(); return; }
      current = codes[Math.floor(Math.random() * codes.length)];
      draw();
    };
    container.querySelector('#mg-std').addEventListener('click', () => choose('standard'));
    container.querySelector('#mg-vip').addEventListener('click', () => choose('priority'));
    container.querySelector('#mg-cancel-btn').addEventListener('click', () => {
      finished = true;
      clearInterval(tickId);
      onComplete({ mult: 1.0, label: 'Turno Padrão' });
    });
  };

  const tickId = setInterval(() => {
    if (finished) return;
    if (performance.now() - timerStart >= timeLimitMs) { finish(); return; }
    const k = container.querySelector('.mg-kicker');
    if (k) {
      const rem = Math.max(0, (timeLimitMs - (performance.now() - timerStart)) / 1000);
      k.textContent = `PORTO • ${hits}/${total} ACERTOS • ${rem.toFixed(1)}s`;
    }
  }, 150);

  draw();
}

function runArbitrageReflex(container, career, onComplete) {
  let round = 0;
  const total = 4;
  let score = 0;
  let pair = null;

  const nextRound = () => {
    const base = 5.40 + Math.random() * 0.4;
    const spread = 0.04 + Math.random() * 0.09;
    const quotes = [
      { venue: 'B3 SP', px: base },
      { venue: 'NY Desk', px: base + (Math.random() > 0.5 ? spread : -spread * 0.4) },
      { venue: 'Zurich FX', px: base - (Math.random() > 0.5 ? spread : -spread * 0.3) },
      { venue: 'SG Pool', px: base + (Math.random() - 0.5) * 0.06 },
    ];
    let bestIdx = 0;
    for (let i = 1; i < quotes.length; i++) {
      if (quotes[i].px < quotes[bestIdx].px) bestIdx = i;
    }
    pair = { quotes, bestIdx };

    container.innerHTML = `
      <div class="mg-wrap">
        <div class="mg-kicker">ARBITRAGEM • RODADA ${round + 1}/${total}</div>
        <h3 class="mg-title">ARBITRAGEM DE TELA</h3>
        <p class="mg-sub">Clique instantaneamente na praça com o <strong>MENOR preço de compra</strong> para capturar o spread.</p>
        <div class="mg-quotes">
          ${quotes.map((q, idx) => `
            <button class="mg-quote-card" data-idx="${idx}">
              <span class="mg-venue">${q.venue}</span>
              <span class="mg-px">R$ ${q.px.toFixed(3)}</span>
            </button>
          `).join('')}
        </div>
        <button id="mg-cancel-btn" class="btn btn-ghost mg-skip">Turno Simples (1.0×)</button>
      </div>
    `;
    container.querySelectorAll('.mg-quote-card').forEach((btn) => {
      btn.addEventListener('click', () => {
        const idx = Number(btn.dataset.idx);
        if (idx === pair.bestIdx) {
          score++;
          AudioEngine.play('hit');
        } else {
          AudioEngine.play('error');
        }
        round++;
        if (round >= total) {
          const mult = Number((0.90 + (score / total) * 0.95).toFixed(2));
          onComplete({ mult, label: `${score}/${total} spreads capturados` });
        } else {
          nextRound();
        }
      });
    });
    container.querySelector('#mg-cancel-btn').addEventListener('click', () => {
      onComplete({ mult: 1.0, label: 'Turno Padrão' });
    });
  };
  nextRound();
}

function runNegotiationRisk(container, career, onComplete) {
  let potMult = 1.0;
  let step = 0;
  const risks = [0.08, 0.18, 0.28, 0.38];
  const rewards = [0.22, 0.26, 0.30, 0.35];

  const draw = () => {
    const bustChance = Math.round((risks[step] || 0.45) * 100);
    container.innerHTML = `
      <div class="mg-wrap">
        <div class="mg-kicker">MESA DE CONSELHO • RODADA ${step + 1}/4</div>
        <h3 class="mg-title">PACTO DE ALAVANCAGEM</h3>
        <p class="mg-sub">Feche o acordo agora ou pressione o conselho para elevar o multiplicador. Risco crescente de recusa!</p>
        <div class="mg-pot">
          <div class="mg-pot-val">${potMult.toFixed(2)}×</div>
          <div class="mg-pot-sub">Prêmio atual da rodada</div>
        </div>
        <div class="mg-actions">
          <button id="mg-lock" class="btn btn-gold btn-lg">ASSINAR (${potMult.toFixed(2)}×)</button>
          ${step < 4 ? `<button id="mg-push" class="btn btn-danger btn-lg">PRESSIONAR (+${Math.round(rewards[step] * 100)}% • ${bustChance}% risco)</button>` : ''}
        </div>
      </div>
    `;
    container.querySelector('#mg-lock').addEventListener('click', () => {
      AudioEngine.play('buy');
      onComplete({ mult: Number(potMult.toFixed(2)), label: step === 0 ? 'Acordo Conservador' : 'Acordo Fechado em Alta!' });
    });
    const pushBtn = container.querySelector('#mg-push');
    if (pushBtn) {
      pushBtn.addEventListener('click', () => {
        if (Math.random() < risks[step]) {
          AudioEngine.play('error');
          onComplete({ mult: 0.78, label: 'Conselho Recusou — Acordo Reduzido' });
        } else {
          potMult += rewards[step];
          step++;
          AudioEngine.play('hit');
          if (step >= 4) {
            onComplete({ mult: Number(potMult.toFixed(2)), label: 'Domínio Total do Conselho!' });
          } else {
            draw();
          }
        }
      });
    }
  };
  draw();
}
