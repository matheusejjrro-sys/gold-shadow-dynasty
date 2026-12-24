/**
 * Single Canvas Renderer (animator.js) for 金 SHADOW.
 * Drives living ambient atmosphere (rain, gold embers, dust motes, radar pulses)
 * over the active scene image on #canvas-panel and #cover-canvas with ZERO duplicate DOM layers.
 */

export class SceneAnimator {
  constructor() {
    this.canvas = null;
    this.ctx = null;
    this.coverCanvas = null;
    this.coverCtx = null;
    this.mode = 'rain'; // 'rain' | 'trading' | 'fx' | 'library' | 'press' | 'empire'
    this.particles = [];
    this.waves = [];
    this.rafId = null;
    this.lastTime = 0;
    this.activeScreen = 'cover';
    this.flashAlpha = 0;
    this.flashColor = '212,175,55';
  }

  attach(sceneCanvas, coverCanvas) {
    this.canvas = sceneCanvas;
    this.ctx = sceneCanvas ? sceneCanvas.getContext('2d') : null;
    this.coverCanvas = coverCanvas;
    this.coverCtx = coverCanvas ? coverCanvas.getContext('2d') : null;
    this._seedParticles();
    this.resize();
    window.addEventListener('resize', () => this.resize());
    if (!this.rafId) {
      this.lastTime = performance.now();
      this.rafId = requestAnimationFrame((t) => this._tick(t));
    }
  }

  setScreen(screenName) {
    this.activeScreen = screenName;
    this.resize();
  }

  setSceneMode(mode) {
    if (this.mode === mode) return;
    this.mode = mode;
    this._seedParticles();
    this.triggerFlash('212,175,55', 0.16);
  }

  triggerFlash(rgb = '212,175,55', alpha = 0.22) {
    this.flashColor = rgb;
    this.flashAlpha = Math.max(this.flashAlpha, alpha);
  }

  triggerGoldWave() {
    this.waves.push({ r: 10, maxR: 900, alpha: 0.72, color: '245,211,108' });
    this.triggerFlash('245,211,108', 0.28);
  }

  resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    for (const c of [this.canvas, this.coverCanvas]) {
      if (!c) continue;
      const rect = c.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        c.width = Math.round(rect.width * dpr);
        c.height = Math.round(rect.height * dpr);
        const ctx = c.getContext('2d');
        if (ctx) ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      }
    }
  }

  _seedParticles() {
    this.particles = [];
    const count = this.mode === 'rain' ? 75 : this.mode === 'empire' ? 52 : 42;
    for (let i = 0; i < count; i++) {
      this.particles.push(this._makeParticle(true));
    }
  }

  _makeParticle(randomY = false) {
    const isRain = this.mode === 'rain';
    return {
      x: Math.random(),
      y: randomY ? Math.random() : (isRain ? -0.06 : 1.05),
      vx: isRain ? -0.055 - Math.random() * 0.03 : (Math.random() - 0.5) * 0.015,
      vy: isRain ? 0.85 + Math.random() * 0.55 : -(0.025 + Math.random() * 0.045),
      size: isRain ? 12 + Math.random() * 20 : 1 + Math.random() * 2.4,
      alpha: isRain ? 0.08 + Math.random() * 0.14 : 0.18 + Math.random() * 0.5,
      hue: this.mode === 'trading'
        ? (Math.random() < 0.45 ? '46,204,113' : Math.random() < 0.72 ? '212,175,55' : '231,76,60')
        : this.mode === 'press'
          ? (Math.random() < 0.35 ? '231,76,60' : '212,175,55')
          : '245,211,108',
    };
  }

  _drawOverlay(ctx, w, h, dt, forceRain = false) {
    ctx.clearRect(0, 0, w, h);
    const mode = forceRain ? 'rain' : this.mode;

    // Gentle living particles
    for (let i = 0; i < this.particles.length; i++) {
      const p = this.particles[i];
      if (forceRain) {
        p.x += (-0.06) * dt;
        p.y += (0.95 + (i % 5) * 0.14) * dt;
        if (p.y > 1.08 || p.x < -0.05) {
          p.x = Math.random() * 1.15;
          p.y = -0.06;
        }
        ctx.strokeStyle = `rgba(245,220,165,${p.alpha * 0.85})`;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(p.x * w, p.y * h);
        ctx.lineTo(p.x * w - 5, p.y * h + p.size * 1.25);
        ctx.stroke();
        continue;
      }

      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (p.y < -0.1 || p.y > 1.12 || p.x < -0.1 || p.x > 1.1) {
        this.particles[i] = this._makeParticle(false);
        continue;
      }

      if (mode === 'rain') {
        ctx.strokeStyle = `rgba(245,220,165,${p.alpha})`;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(p.x * w, p.y * h);
        ctx.lineTo(p.x * w - 4, p.y * h + p.size);
        ctx.stroke();
      } else {
        const px = p.x * w;
        const py = p.y * h;
        const rad = p.size * 2.6;
        const g = ctx.createRadialGradient(px, py, 0, px, py, rad);
        g.addColorStop(0, `rgba(${p.hue},${p.alpha})`);
        g.addColorStop(1, `rgba(${p.hue},0)`);
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(px, py, rad, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Subtle sweep scanline for trading/press/empire ambiance
    if (!forceRain && (mode === 'trading' || mode === 'empire')) {
      const t = (performance.now() * 0.00018) % 1;
      const sy = t * h;
      const sg = ctx.createLinearGradient(0, sy - 24, 0, sy + 24);
      sg.addColorStop(0, 'rgba(212,175,55,0)');
      sg.addColorStop(0.5, 'rgba(212,175,55,0.06)');
      sg.addColorStop(1, 'rgba(212,175,55,0)');
      ctx.fillStyle = sg;
      ctx.fillRect(0, sy - 24, w, 48);
    }

    // Expanding gold pulse waves (level up, day jump, succession)
    for (let i = this.waves.length - 1; i >= 0; i--) {
      const wv = this.waves[i];
      wv.r += dt * 780;
      wv.alpha -= dt * 0.88;
      if (wv.alpha <= 0 || wv.r > wv.maxR) {
        this.waves.splice(i, 1);
        continue;
      }
      ctx.strokeStyle = `rgba(${wv.color},${wv.alpha})`;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(w / 2, h / 2, wv.r, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Flash transition pulse
    if (this.flashAlpha > 0.002 && !forceRain) {
      ctx.fillStyle = `rgba(${this.flashColor},${this.flashAlpha})`;
      ctx.fillRect(0, 0, w, h);
      this.flashAlpha = Math.max(0, this.flashAlpha - dt * 0.65);
    }
  }

  _tick(now) {
    const dt = Math.min(0.05, Math.max(0.001, (now - this.lastTime) / 1000));
    this.lastTime = now;

    if (this.activeScreen === 'cover' && this.coverCtx && this.coverCanvas) {
      const r = this.coverCanvas.getBoundingClientRect();
      if (r.width > 0 && r.height > 0) {
        this._drawOverlay(this.coverCtx, r.width, r.height, dt, true);
      }
    } else if (this.activeScreen === 'game' && this.ctx && this.canvas) {
      const r = this.canvas.getBoundingClientRect();
      if (r.width > 0 && r.height > 0) {
        this._drawOverlay(this.ctx, r.width, r.height, dt, false);
      }
    }

    this.rafId = requestAnimationFrame((t) => this._tick(t));
  }
}

export const Animator = new SceneAnimator();
