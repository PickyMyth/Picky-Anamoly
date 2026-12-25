/**
 * Discoverable Easter eggs — hidden experimental interfaces.
 * 1. KONAMI-style code → "OVERCLOCK" mode (iridescent shift + fast pulse).
 * 2. Long-press the nav brand (2s) → decode log console overlay.
 * 3. Typing "anomaly" anywhere → inverts the signal channel briefly.
 * 4. Triple-click the hero telemetry → dump a hidden specimen readout.
 */

import { subscribe, getRuntime } from './runtime.js';
import { blip } from './audio.js';

const found = new Set();

function mark(key, onFound) {
  if (found.has(key)) return false;
  found.add(key);
  try {
    localStorage.setItem('pa_eggs', JSON.stringify([...found]));
  } catch {
    /* private mode */
  }
  if (onFound) onFound(key);
  return true;
}

export function getFoundEggs() {
  return [...found];
}

export function restoreEggs() {
  try {
    const raw = localStorage.getItem('pa_eggs');
    if (raw) JSON.parse(raw).forEach((k) => found.add(k));
  } catch {
    /* ignore */
  }
}

/** Applies visual side effects for each egg. */
function applyEffect(key) {
  const root = document.documentElement;
  switch (key) {
    case 'overclock':
      root.setAttribute('data-egg-overclock', '');
      blip(1244);
      break;
    case 'console':
      root.setAttribute('data-egg-console', '');
      blip(740);
      break;
    case 'invert':
      root.setAttribute('data-egg-invert', '');
      setTimeout(() => root.removeAttribute('data-egg-invert'), 6000);
      blip(311);
      break;
    case 'specimen':
      root.setAttribute('data-egg-specimen', '');
      blip(1046);
      break;
    default:
      break;
  }
}

let installed = false;

export function initEasterEggs(toast) {
  if (installed || typeof window === 'undefined') return () => {};
  installed = true;
  restoreEggs();

  const unlock = (key) => {
    const isNew = mark(key, (k) => {
      applyEffect(k);
      if (toast) toast(key);
    });
    if (!isNew) applyEffect(key); // re-trigger visuals even if already found
  };

  // 1 — Konami sequence → OVERCLOCK.
  const KONAMI = [
    'ArrowUp', 'ArrowUp', 'ArrowDown', 'ArrowDown',
    'ArrowLeft', 'ArrowRight', 'ArrowLeft', 'ArrowRight',
    'b', 'a',
  ];
  let kIdx = 0;
  const onKey = (e) => {
    const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
    if (k === KONAMI[kIdx]) {
      kIdx += 1;
      if (kIdx === KONAMI.length) {
        kIdx = 0;
        unlock('overclock');
      }
    } else {
      kIdx = k === KONAMI[0] ? 1 : 0;
    }

    // 3 — type "anomaly"
    if (e.key.length === 1) {
      eggBuffer += 'x'.length ? e.key.toLowerCase() : '';
      if (eggBuffer.length > 12) eggBuffer = eggBuffer.slice(-12);
      if (eggBuffer.endsWith('anomaly')) {
        eggBuffer = '';
        unlock('invert');
      }
    }
  };

  let eggBuffer = '';

  // 2 — long-press brand → decode console.
  let pressTimer = null;
  const onBrandDown = () => {
    pressTimer = setTimeout(() => unlock('console'), 1400);
  };
  const onBrandUp = () => clearTimeout(pressTimer);

  // 4 — triple-click telemetry.
  let clicks = 0;
  let clickTimer = null;
  const onTelemetryClick = () => {
    clicks += 1;
    clearTimeout(clickTimer);
    clickTimer = setTimeout(() => {
      clicks = 0;
    }, 700);
    if (clicks >= 3) {
      clicks = 0;
      unlock('specimen');
    }
  };

  window.addEventListener('keydown', onKey, { passive: true });

  const bind = () => {
    const brand = document.querySelector('.nav__brand');
    if (brand) {
      brand.addEventListener('pointerdown', onBrandDown);
      brand.addEventListener('pointerup', onBrandUp);
      brand.addEventListener('pointerleave', onBrandUp);
    }
    const tele = document.querySelector('.hero__telemetry');
    if (tele) {
      tele.addEventListener('click', onTelemetryClick);
      tele.style.pointerEvents = 'auto';
      tele.style.cursor = 'crosshair';
    }
  };
  // Retry binding — nav/hero mount shortly after boot.
  let tries = 0;
  const iv = setInterval(() => {
    bind();
    if (++tries > 20 || (document.querySelector('.nav__brand') && document.querySelector('.hero__telemetry'))) {
      clearInterval(iv);
    }
  }, 400);

  // Section-reactive: entering THE UNKNOWN with overclock active grants nothing
  // extra, but we log progress for the decode console.
  subscribe((s) => {
    if (s.section === 'unknown' && found.has('overclock')) {
      const el = document.querySelector('.fx-decode__line--egg');
      if (el) el.textContent = 'SIGNAL LOCKED — OVERCLOCK CARRIER DETECTED';
    }
  });

  return () => {
    window.removeEventListener('keydown', onKey);
    clearInterval(iv);
    getRuntime();
  };
}
