/**
 * Experimental identification codes — the minimal, research-lab interface.
 * All codes are deterministic/stable per module so the UI never flickers
 * between renders.
 */

const HEX = '0123456789ABCDEF';

function hex(bytes) {
  let out = '';
  for (let i = 0; i < bytes; i++) out += HEX[(Math.random() * 16) | 0];
  return out;
}

function seq(prefix, len) {
  return `${prefix}-${hex(len)}`;
}

/** Stable per-session module id, e.g. "MOD-0A1F". */
export const MODULE_ID = seq('MOD', 4);

/** Stable per-session run id, e.g. "RUN-3B7D2A". */
export const RUN_ID = seq('RUN', 6);

/** Stable build revision. */
export const REV = 'PHASE-01';

/** Pseudo-version string, e.g. "v0.1.0.0". */
export function versionString() {
  return 'v0.1.0.0';
}

/** Random 3-digit coordinate for telemetry readouts. */
export function coord() {
  return (Math.random() * 999) | 0;
}

/** Format a number as a fixed-width telemetry string. */
export function pad(n, w = 3) {
  return String(n).padStart(w, '0');
}
