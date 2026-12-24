/**
 * Interactive SVG World Map displaying all 28 jurisdictions across 6 geopolitical blocs.
 */

import { COUNTRIES, REGIONS } from './data/countries.js';

const REGION_COLOR = Object.fromEntries(REGIONS.map((r) => [r.id, r.color]));

const CONTINENTS_PATH = `
  <path d="M90,115 L145,88 L225,85 L290,108 L295,132 L252,155 L235,192 L205,212 L192,232 L170,222 L154,196 L112,174 L84,142 Z"/>
  <path d="M225,244 L268,240 L315,274 L334,312 L310,368 L280,425 L260,432 L248,376 L236,315 L218,278 Z"/>
  <path d="M300,72 L352,60 L372,88 L332,110 L298,95 Z"/>
  <path d="M442,102 L456,98 L458,122 L440,124 Z"/>
  <path d="M446,110 L488,82 L538,85 L562,112 L554,148 L528,164 L498,166 L472,156 L448,144 Z"/>
  <path d="M452,178 L518,176 L552,202 L582,248 L560,318 L534,378 L504,382 L492,315 L466,274 L444,230 Z"/>
  <path d="M554,100 L642,76 L765,78 L868,108 L852,148 L792,182 L758,214 L718,236 L678,220 L654,196 L622,226 L588,212 L566,184 L552,152 Z"/>
  <path d="M776,304 L858,308 L878,358 L848,392 L788,382 L768,342 Z"/>
  <path d="M780,152 L808,146 L814,178 L790,186 Z"/>
  <path d="M708,244 L768,252 L772,272 L706,266 Z"/>
  <path d="M868,370 L896,368 L898,402 L872,404 Z"/>
`;

export function renderWorldMapSvg(state, selectedRegion = 'all', selectedCountryId = null) {
  const activeId = state.countryId;
  const activeC = COUNTRIES.find((c) => c.id === activeId);
  const unlocked = new Set(state.unlockedVisas || ['BR']);
  const controlled = new Set(state.holding?.controlledCountries || ['BR']);

  const nodes = COUNTRIES.map((c) => {
    const dim = selectedRegion !== 'all' && c.region !== selectedRegion;
    const isActive = c.id === activeId;
    const isSel = c.id === selectedCountryId;
    const isUnlocked = unlocked.has(c.id);
    const isControlled = controlled.has(c.id);
    const fill = isActive ? '#2ecc71' : isSel ? '#fff0a6' : isUnlocked ? '#f5d36c' : REGION_COLOR[c.region];
    const r = isActive ? 7.5 : isSel ? 6.8 : isControlled ? 5.8 : 4.6;
    const opacity = dim ? 0.22 : 1;

    return `
      <g class="map-node ${isActive ? 'is-active' : ''}" data-country-id="${c.id}" opacity="${opacity}" style="cursor:pointer;">
        ${isActive ? `<circle cx="${c.mapX}" cy="${c.mapY}" r="14" fill="rgba(46,204,113,0.18)" stroke="#2ecc71" stroke-width="1"/>` : ''}
        ${isSel && !isActive ? `<circle cx="${c.mapX}" cy="${c.mapY}" r="11" fill="rgba(245,211,108,0.2)" stroke="#f5d36c" stroke-width="1"/>` : ''}
        <circle cx="${c.mapX}" cy="${c.mapY}" r="${r}" fill="${fill}" stroke="#050505" stroke-width="1.3"/>
        <title>${c.flag} ${c.name} — Renda ${(c.incomeTax * 100).toFixed(0)}% | Ganho ${(c.capitalGainsTax * 100).toFixed(0)}% | Herança ${(c.inheritanceTax * 100).toFixed(0)}%</title>
      </g>
    `;
  }).join('');

  // Trade/migration arcs from active HQ to unlocked visas
  const arcs = COUNTRIES.filter((c) => unlocked.has(c.id) && c.id !== activeId && activeC).map((c) => {
    const mx = (activeC.mapX + c.mapX) / 2;
    const my = Math.min(activeC.mapY, c.mapY) - 38;
    return `<path d="M${activeC.mapX},${activeC.mapY} Q${mx},${Math.max(20, my)} ${c.mapX},${c.mapY}" fill="none" stroke="rgba(245,211,108,0.45)" stroke-width="1.3" stroke-dasharray="4 4"/>`;
  }).join('');

  // Subtle alert ring on countries affected by active war/sanction macro events
  const activeAlerts = (state.activeMacroEvents || []).filter((e) => e.severity === 'alert');
  const alertRings = activeAlerts.length > 0
    ? COUNTRIES.filter((c) => c.warSanctionRisk >= 15).map((c) =>
        `<circle cx="${c.mapX}" cy="${c.mapY}" r="11" fill="rgba(231,76,60,0.12)" stroke="#e74c3c" stroke-width="1" stroke-dasharray="2 2"/>`
      ).join('')
    : '';

  const legend = REGIONS.map((r) =>
    `<span style="display:inline-flex;align-items:center;gap:4px;font-size:10px;color:#a6a090;"><i style="width:7px;height:7px;border-radius:50%;background:${r.color};display:inline-block;"></i>${r.name}</span>`
  ).join('');

  return `
    <svg viewBox="0 0 960 460" class="world-map-svg" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Mapa global das 28 jurisdições">
      <defs>
        <radialGradient id="wmOcean" cx="50%" cy="46%" r="58%">
          <stop offset="0%" stop-color="#11151f"/>
          <stop offset="100%" stop-color="#050609"/>
        </radialGradient>
      </defs>
      <rect width="960" height="460" rx="8" fill="url(#wmOcean)" stroke="rgba(212,175,55,0.2)"/>
      <g fill="rgba(212,175,55,0.14)" stroke="rgba(212,175,55,0.34)" stroke-width="1.1">
        ${CONTINENTS_PATH}
      </g>
      <g class="map-arcs">${arcs}</g>
      <g class="map-alerts">${alertRings}</g>
      <g class="map-nodes">${nodes}</g>
    </svg>
    <div style="display:flex;flex-wrap:wrap;gap:10px;justify-content:center;padding:6px 4px 2px;">
      <span style="display:inline-flex;align-items:center;gap:4px;font-size:10px;color:#2ecc71;"><i style="width:7px;height:7px;border-radius:50%;background:#2ecc71;display:inline-block;"></i>Sede Atual</span>
      ${legend}
    </div>
  `;
}

/** Draw Net Worth evolution area chart across generations/years. */
export function renderNetWorthChartSvg(points = [], w = 440, h = 92) {
  if (!points || points.length < 2) {
    return `<div style="font-size:11px;color:#6e695c;padding:10px 0;">Avance os anos para traçar a curva de patrimônio da dinastia.</div>`;
  }
  const safe = points.map((v) => Math.max(1, v));
  const logs = safe.map((v) => Math.log10(v));
  const min = Math.min(...logs);
  const max = Math.max(...logs);
  const span = Math.max(0.2, max - min);
  const step = w / (logs.length - 1);
  const coords = logs.map((lv, i) => `${(i * step).toFixed(1)},${(h - 10 - ((lv - min) / span) * (h - 20)).toFixed(1)}`).join(' ');
  const area = `0,${h} ${coords} ${w},${h}`;
  return `
    <svg width="100%" height="${h}" viewBox="0 0 ${w} ${h}" preserveAspectRatio="none" aria-label="Evolução do patrimônio líquido (escala log)">
      <defs>
        <linearGradient id="nwGrad" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stop-color="#f5d36c" stop-opacity="0.34"/>
          <stop offset="100%" stop-color="#D4AF37" stop-opacity="0.02"/>
        </linearGradient>
      </defs>
      <polygon points="${area}" fill="url(#nwGrad)"/>
      <polyline fill="none" stroke="#f5d36c" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" points="${coords}"/>
    </svg>
  `;
}

/** Draw tiny responsive Canvas sparkline for market tickers. */
export function renderSparklineSvg(points = [], isUp = true, w = 88, h = 28) {
  if (!points || points.length < 2) return '';
  const min = Math.min(...points);
  const max = Math.max(...points);
  const span = Math.max(0.01, max - min);
  const step = w / (points.length - 1);
  const coords = points.map((v, i) => {
    const x = (i * step).toFixed(1);
    const y = (h - 3 - ((v - min) / span) * (h - 6)).toFixed(1);
    return `${x},${y}`;
  }).join(' ');
  const color = isUp ? '#2ecc71' : '#e74c3c';
  return `<svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" class="sparkline" aria-hidden="true">
    <polyline fill="none" stroke="${color}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" points="${coords}"/>
  </svg>`;
}
