/**
 * Shared interaction runtime — one singleton that tracks scroll progress,
 * pointer state and the active section. Scene + DOM subscribe to it so we
 * never attach dozens of listeners or trigger React re-renders per frame.
 */

export const SECTIONS = [
  { id: 'index', label: 'THE ANOMALY' },
  { id: 'archive', label: 'THE ARCHIVE' },
  { id: 'laboratory', label: 'THE LABORATORY' },
  { id: 'unknown', label: 'THE UNKNOWN' },
];

const state = {
  scroll: 0, // raw window.scrollY
  progress: 0, // 0..1 across the whole document
  velocity: 0, // smoothed scroll velocity
  pointer: { x: 0, y: 0, nx: 0, ny: 0, down: false },
  section: 'index',
  sectionIndex: 0,
  reduced: false,
  listeners: new Set(),
  _lastScroll: 0,
  _ticking: false,
};

export function getRuntime() {
  return state;
}

export function subscribe(fn) {
  state.listeners.add(fn);
  return () => state.listeners.delete(fn);
}

function emit() {
  state.listeners.forEach((fn) => {
    try {
      fn(state);
    } catch {
      /* subscriber errors never break the loop */
    }
  });
}

let _velAcc = 0;

function onScroll() {
  const max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
  const y = window.scrollY || window.scrollYOffset || 0;
  state.velocity = state.velocity * 0.82 + (y - state._lastScroll) * 0.18;
  state._lastScroll = y;
  state.scroll = y;
  state.progress = Math.min(1, Math.max(0, y / max));

  // Active section — cheap probe, only on scroll.
  let idx = 0;
  for (let i = 0; i < SECTIONS.length; i++) {
    const el = document.getElementById(SECTIONS[i].id);
    if (el && el.getBoundingClientRect().top <= window.innerHeight * 0.45) idx = i;
  }
  if (idx !== state.sectionIndex) {
    state.sectionIndex = idx;
    state.section = SECTIONS[idx].id;
  }
  if (!state._ticking) {
    state._ticking = true;
    requestAnimationFrame(() => {
      state._ticking = false;
      emit();
    });
  }
}

function onPointer(e) {
  state.pointer.x = e.clientX;
  state.pointer.y = e.clientY;
  state.pointer.nx = (e.clientX / window.innerWidth) * 2 - 1;
  state.pointer.ny = (e.clientY / window.innerHeight) * 2 - 1;
  _velAcc = 0;
}

function onDown() {
  state.pointer.down = true;
}

function onUp() {
  state.pointer.down = false;
}

let started = false;

export function startRuntime() {
  if (started || typeof window === 'undefined') return () => {};
  started = true;
  state.reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('mousemove', onPointer, { passive: true });
  window.addEventListener('pointerdown', onDown, { passive: true });
  window.addEventListener('pointerup', onUp, { passive: true });
  onScroll();
  return () => {
    window.removeEventListener('scroll', onScroll);
    window.removeEventListener('mousemove', onPointer);
    window.removeEventListener('pointerdown', onDown);
    window.removeEventListener('pointerup', onUp);
  };
}

/** Convenience raf-loop that receives (state, delta). */
export function onFrame(fn) {
  let last = performance.now();
  let alive = true;
  const loop = (now) => {
    if (!alive) return;
    const delta = Math.min(0.1, (now - last) / 1000);
    last = now;
    fn(state, delta);
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
  return () => {
    alive = false;
  };
}
