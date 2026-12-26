/**
 * IntegrityGuard — Client-side anti-tamper & numerical invariant protector for 金 SHADOW.
 * Validates numeric ranges, blocks NaN/Infinity/illegal negatives, signs localStorage saves
 * with a multi-round deterministic digest, and triggers session lockdown if tampering is found.
 * Note: In Android WebView/Capacitor JS cannot uninstall the APK from the OS; it locks the
 * active session and clears only the corrupted save slot upon user reset.
 */

const SAVE_KEY = 'shadow_gold_save_v1';
const GUARD_SALT = 'KIN_SHADOW_IMPERIAL_300Y_v1::9F4A2C7E::WOLF_CROWN';
const MAX_SAFE_CASH = 1e16; // 10 quadrillion cap to catch overflow exploits
const MAX_SHARES = 1e12;

export const IntegrityGuard = {
  locked: false,
  reason: null,

  /** Multi-round 64-bit-like folded signature in hex (fast, pure JS, zero async overhead). */
  sign(payloadStr) {
    let h1 = 0xdeadbeef ^ GUARD_SALT.length;
    let h2 = 0x41c6ce57 ^ GUARD_SALT.length;
    const str = `${GUARD_SALT}|${payloadStr}|${payloadStr.length}`;
    for (let i = 0; i < str.length; i++) {
      const ch = str.charCodeAt(i);
      h1 = Math.imul(h1 ^ ch, 2654435761);
      h2 = Math.imul(h2 ^ ch, 1597334677);
    }
    h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
    h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
    const p1 = (h1 >>> 0).toString(16).padStart(8, '0');
    const p2 = (h2 >>> 0).toString(16).padStart(8, '0');
    // Second folding pass
    let h3 = 0x811c9dc5;
    for (let i = str.length - 1; i >= 0; i--) {
      h3 ^= str.charCodeAt(i);
      h3 = Math.imul(h3, 0x01000193);
    }
    const p3 = (h3 >>> 0).toString(16).padStart(8, '0');
    return `${p1}${p2}${p3}`;
  },

  /** Returns true if value is finite number within [min, max]. */
  isValidNumber(v, min = 0, max = MAX_SAFE_CASH) {
    return typeof v === 'number' && Number.isFinite(v) && !Number.isNaN(v) && v >= min && v <= max;
  },

  /** Hard-clamps a value only for harmless UI drift; throws on structural NaN if strict. */
  clamp(v, min, max, fallback = min) {
    if (typeof v !== 'number' || !Number.isFinite(v)) return fallback;
    return Math.min(max, Math.max(min, v));
  },

  lock(reason) {
    this.locked = true;
    this.reason = reason;
    if (typeof window !== 'undefined' && typeof window.dispatchEvent === 'function') {
      window.dispatchEvent(new CustomEvent('shadow:tamper', { detail: { reason } }));
    }
    return { ok: false, reason };
  },

  resetLock() {
    this.locked = false;
    this.reason = null;
  },

  /** Validates every critical invariant of the canonical game state. */
  validateState(state) {
    if (!state || typeof state !== 'object') {
      return { ok: false, reason: 'Estrutura de estado ausente ou corrompida.' };
    }
    if (state.version !== 1) {
      return { ok: false, reason: 'Versão de save incompatível.' };
    }
    // Date invariants
    if (!this.isValidNumber(state.year, 1, 500) ||
        !this.isValidNumber(state.month, 1, 12) ||
        !this.isValidNumber(state.day, 1, 30) ||
        !this.isValidNumber(state.totalDays, 1, 200000)) {
      return { ok: false, reason: 'Calendário fora da faixa válida (possível adulteração).' };
    }
    // Balances
    if (!this.isValidNumber(state.cashBrl, 0, MAX_SAFE_CASH) ||
        !this.isValidNumber(state.cashUsd, 0, MAX_SAFE_CASH) ||
        !this.isValidNumber(state.vaultUsd, 0, MAX_SAFE_CASH)) {
      return { ok: false, reason: 'Saldo ou Cofre Blindado com valor inválido (NaN/negativo/overflow).' };
    }
    if (!this.isValidNumber(state.debtBrl, 0, MAX_SAFE_CASH)) {
      return { ok: false, reason: 'Passivo financeiro corrompido.' };
    }
    // Player vitals
    const p = state.player;
    if (!p || typeof p !== 'object') {
      return { ok: false, reason: 'Dados do personagem ausentes.' };
    }
    if (!this.isValidNumber(p.level, 1, 200) ||
        !this.isValidNumber(p.xp, 0, 1e12) ||
        !this.isValidNumber(p.energy, 0, 200) ||
        !this.isValidNumber(p.health, 0, 200) ||
        !this.isValidNumber(p.focus, 0, 200) ||
        !this.isValidNumber(p.age, 16, 130) ||
        !this.isValidNumber(p.generation, 1, 80) ||
        !this.isValidNumber(p.loyalty, 0, 100)) {
      return { ok: false, reason: 'Atributos vitais do líder fora da faixa permitida.' };
    }
    // Shadow press heat
    if (!this.isValidNumber(state.heat, 0, 100) ||
        !this.isValidNumber(state.accountFreezeDays, 0, 365)) {
      return { ok: false, reason: 'Parâmetros da Shadow Press corrompidos.' };
    }
    // Portfolio check
    if (!state.portfolio || typeof state.portfolio !== 'object') {
      return { ok: false, reason: 'Carteira de ativos ausente.' };
    }
    for (const [ticker, pos] of Object.entries(state.portfolio)) {
      if (!pos || !this.isValidNumber(pos.qty, 0, MAX_SHARES) || !this.isValidNumber(pos.avgPrice, 0, MAX_SAFE_CASH)) {
        return { ok: false, reason: `Posição adulterada no ativo ${ticker}.` };
      }
    }
    // Markets check
    if (!state.marketPrices || typeof state.marketPrices !== 'object') {
      return { ok: false, reason: 'Cotações de mercado corrompidas.' };
    }
    for (const [ticker, price] of Object.entries(state.marketPrices)) {
      if (!this.isValidNumber(price, 0.01, MAX_SAFE_CASH)) {
        return { ok: false, reason: `Cotação inválida para ${ticker}.` };
      }
    }
    // FX check
    if (!state.fxRates || typeof state.fxRates !== 'object') {
      return { ok: false, reason: 'Tabela cambial corrompida.' };
    }
    for (const [code, rate] of Object.entries(state.fxRates)) {
      if (!this.isValidNumber(rate, 0.0001, 1e6)) {
        return { ok: false, reason: `Taxa de câmbio inválida para ${code}.` };
      }
    }
    // Sovereign bonds
    if (!this.isValidNumber(state.bondsUsd, 0, MAX_SAFE_CASH)) {
      return { ok: false, reason: 'Posição em títulos soberanos inválida.' };
    }
    // Country ID
    if (typeof state.countryId !== 'string' || state.countryId.length !== 2) {
      return { ok: false, reason: 'Código de jurisdição inválido.' };
    }
    // Holdings check
    if (state.holding && state.holding.subsidiaries) {
      for (const [sid, sub] of Object.entries(state.holding.subsidiaries)) {
        if (!sub || !this.isValidNumber(sub.level, 0, 10) || !this.isValidNumber(sub.valueUsd, 0, MAX_SAFE_CASH)) {
          return { ok: false, reason: `Subsidiária adulterada: ${sid}.` };
        }
      }
    }
    return { ok: true, reason: null };
  },

  /** Saves state with cryptographic-style checksum envelope to localStorage. */
  save(state, storage = typeof localStorage !== 'undefined' ? localStorage : null) {
    if (this.locked) return { ok: false, reason: this.reason || 'Sessão bloqueada.' };
    const check = this.validateState(state);
    if (!check.ok) {
      return this.lock(check.reason);
    }
    if (!storage) return { ok: false, reason: 'Storage indisponível.' };
    try {
      const payload = JSON.stringify(state);
      const sig = this.sign(payload);
      const envelope = JSON.stringify({ v: 1, sig, ts: Date.now(), payload });
      storage.setItem(SAVE_KEY, envelope);
      return { ok: true, sig };
    } catch (err) {
      return { ok: false, reason: `Falha ao gravar save: ${err.message}` };
    }
  },

  /** Checks if a save exists and verifies its signature without modifying it. */
  inspect(storage = null) {
    try {
      const store = storage || (typeof localStorage !== 'undefined' ? localStorage : null);
      if (!store) return { exists: false, valid: false, reason: null, state: null };
      const raw = store.getItem(SAVE_KEY);
      if (!raw) return { exists: false, valid: false, reason: null, state: null };
      const env = JSON.parse(raw);
      if (!env || env.v !== 1 || typeof env.sig !== 'string' || typeof env.payload !== 'string') {
        return { exists: true, valid: false, reason: 'Envelope de save violado ou malformado.', state: null };
      }
      const expected = this.sign(env.payload);
      if (env.sig !== expected) {
        return { exists: true, valid: false, reason: 'Assinatura/checksum inválida — save adulterado manualmente.', state: null };
      }
      const state = JSON.parse(env.payload);
      const check = this.validateState(state);
      if (!check.ok) {
        return { exists: true, valid: false, reason: check.reason, state: null };
      }
      return { exists: true, valid: true, reason: null, state, ts: env.ts };
    } catch {
      return { exists: false, valid: false, reason: null, state: null };
    }
  },

  /** Exports signed backup string for portability. */
  exportBackup(state) {
    const check = this.validateState(state);
    if (!check.ok) throw new Error(check.reason);
    const payload = JSON.stringify(state);
    const sig = this.sign(payload);
    const b64 = typeof btoa === 'function'
      ? btoa(unescape(encodeURIComponent(payload)))
      : Buffer.from(payload, 'utf8').toString('base64');
    return `SHADOW1.${b64}.${sig}`;
  },

  /** Imports and strictly validates a signed backup string. */
  importBackup(code) {
    if (typeof code !== 'string' || !code.startsWith('SHADOW1.')) {
      return { ok: false, reason: 'Código de backup inválido.' };
    }
    const parts = code.trim().split('.');
    if (parts.length !== 3) return { ok: false, reason: 'Formato de backup incorreto.' };
    try {
      const payload = typeof atob === 'function'
        ? decodeURIComponent(escape(atob(parts[1])))
        : Buffer.from(parts[1], 'base64').toString('utf8');
      if (this.sign(payload) !== parts[2]) {
        return { ok: false, reason: 'Assinatura do backup adulterada!' };
      }
      const state = JSON.parse(payload);
      const check = this.validateState(state);
      if (!check.ok) return { ok: false, reason: check.reason };
      return { ok: true, state };
    } catch {
      return { ok: false, reason: 'Não foi possível decodificar o backup.' };
    }
  },

  clearSave(storage = typeof localStorage !== 'undefined' ? localStorage : null) {
    if (storage) storage.removeItem(SAVE_KEY);
    this.resetLock();
  },

  SAVE_KEY,
};
