/**
 * Procedural ambient soundscape — 100% Web Audio synthesis, zero assets.
 * Three interconnected layers: a deep sub drone, a slow shimmer pad, and
 * a sparse "signal" ping that spatializes around the stereo field.
 *
 * Starts only after an explicit user gesture (browser policy compliant).
 */

let ctx = null;
let master = null;
let layers = null;
let running = false;
let currentSection = 'index';

function makeNoiseBuffer(c) {
  const len = c.sampleRate * 2;
  const buf = c.createBuffer(1, len, c.sampleRate);
  const data = buf.getChannelData(0);
  let last = 0;
  for (let i = 0; i < len; i++) {
    const white = Math.random() * 2 - 1;
    last = (last + 0.02 * white) / 1.02; // cheap brown-ish noise
    data[i] = last * 3.2;
  }
  return buf;
}

function buildGraph(c) {
  const master = c.createGain();
  master.gain.value = 0;
  const comp = c.createDynamicsCompressor();
  master.connect(comp).connect(c.destination);

  // — Sub drone: two detuned sines + slow LFO on gain.
  const droneGain = c.createGain();
  droneGain.gain.value = 0.16;
  droneGain.connect(master);
  const droneFilter = c.createBiquadFilter();
  droneFilter.type = 'lowpass';
  droneFilter.frequency.value = 220;
  droneFilter.connect(droneGain);
  [36.7, 55.0, 73.4].forEach((f, i) => {
    const o = c.createOscillator();
    o.type = 'sine';
    o.frequency.value = f;
    const g = c.createGain();
    g.gain.value = [0.5, 0.3, 0.22][i];
    o.connect(g).connect(droneFilter);
    o.start();
  });
  const droneLfo = c.createOscillator();
  droneLfo.frequency.value = 0.07;
  const droneLfoGain = c.createGain();
  droneLfoGain.gain.value = 0.06;
  droneLfo.connect(droneLfoGain).connect(droneGain.gain);
  droneLfo.start();

  // — Shimmer pad: filtered noise through a slowly swept bandpass.
  const noise = c.createBufferSource();
  noise.buffer = makeNoiseBuffer(c);
  noise.loop = true;
  const padFilter = c.createBiquadFilter();
  padFilter.type = 'bandpass';
  padFilter.Q.value = 14;
  padFilter.frequency.value = 600;
  const padGain = c.createGain();
  padGain.gain.value = 0.05;
  noise.connect(padFilter).connect(padGain).connect(master);
  noise.start();
  const padLfo = c.createOscillator();
  padLfo.frequency.value = 0.05;
  const padLfoGain = c.createGain();
  padLfoGain.gain.value = 420;
  padLfo.connect(padLfoGain).connect(padFilter.frequency);
  padLfo.start();

  // — Signal pings: sparse panned sine blips, echo-fed.
  const pingBus = c.createGain();
  pingBus.gain.value = 0.5;
  const delay = c.createDelay(1.2);
  delay.delayTime.value = 0.55;
  const delayFb = c.createGain();
  delayFb.gain.value = 0.34;
  const delayFilter = c.createBiquadFilter();
  delayFilter.type = 'lowpass';
  delayFilter.frequency.value = 1600;
  pingBus.connect(master);
  pingBus.connect(delay);
  delay.connect(delayFb).connect(delayFilter).connect(delay);
  delay.connect(master);

  // — Horizon bed: very low filtered noise that thickens with scroll depth.
  const horizon = c.createBufferSource();
  horizon.buffer = makeNoiseBuffer(c);
  horizon.loop = true;
  const horizonFilter = c.createBiquadFilter();
  horizonFilter.type = 'lowpass';
  horizonFilter.frequency.value = 90;
  const horizonGain = c.createGain();
  horizonGain.gain.value = 0.12;
  horizon.connect(horizonFilter).connect(horizonGain).connect(master);
  horizon.start();

  return { master, droneGain, padGain, pingBus, horizonGain, horizonFilter };
}

function schedulePing(c, g) {
  if (!running) return;
  const o = c.createOscillator();
  o.type = Math.random() < 0.5 ? 'sine' : 'triangle';
  const scale = [196.0, 233.1, 261.6, 311.1, 349.2, 466.2];
  o.frequency.value = scale[(Math.random() * scale.length) | 0];
  const pan = c.createStereoPanner();
  pan.pan.value = Math.random() * 1.6 - 0.8;
  const env = c.createGain();
  env.gain.setValueAtTime(0.0001, c.currentTime);
  env.gain.exponentialRampToValueAtTime(0.05 + Math.random() * 0.04, c.currentTime + 0.02);
  env.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + 1.4 + Math.random());
  o.connect(pan).connect(env).connect(g.pingBus);
  o.start();
  o.stop(c.currentTime + 2.6);
  setTimeout(schedulePing, 2400 + Math.random() * 5200, c, g);
}

/** Per-section mixing — the soundscape "travels" as you scroll. */
function mixForSection(section, t) {
  if (!ctx || !layers) return;
  const now = ctx.currentTime;
  const set = (param, v) => param.setTargetAtTime(v, now, t);
  const m = {
    index: { drone: 0.16, pad: 0.05, ping: 0.5, horizon: 0.1, hz: 90 },
    archive: { drone: 0.1, pad: 0.085, ping: 0.32, horizon: 0.16, hz: 130 },
    laboratory: { drone: 0.13, pad: 0.04, ping: 0.62, horizon: 0.12, hz: 150 },
    unknown: { drone: 0.19, pad: 0.11, ping: 0.26, horizon: 0.22, hz: 70 },
  }[section] || { drone: 0.14, pad: 0.06, ping: 0.45, horizon: 0.12, hz: 100 };
  set(layers.droneGain.gain, m.drone, 4);
  set(layers.padGain.gain, m.pad, 4);
  set(layers.pingBus.gain, m.ping, 3);
  set(layers.horizonGain.gain, m.horizon, 5);
  set(layers.horizonFilter.frequency, m.hz, 5);
}

export function initAudio() {
  if (ctx) return true;
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    ctx = new AC();
    layers = buildGraph(ctx);
    return true;
  } catch {
    ctx = null;
    return false;
  }
}

export function startAudio() {
  if (!initAudio() || running) return;
  if (ctx.state === 'suspended') ctx.resume();
  running = true;
  layers.master.gain.setTargetAtTime(0.9, ctx.currentTime, 1.6);
  schedulePing(ctx, layers);
  mixForSection(currentSection, 2);
}

export function stopAudio() {
  if (!ctx || !running) return;
  running = false;
  layers.master.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.7);
}

export function isAudioRunning() {
  return running;
}

export function setAudioSection(section) {
  currentSection = section;
  if (running) mixForSection(section, 3);
}

/** Short synthesized confirm blip for UI interactions (egg found, etc). */
export function blip(freq = 880) {
  if (!ctx || !running) return;
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  o.type = 'sine';
  o.frequency.value = freq;
  g.gain.setValueAtTime(0.0001, ctx.currentTime);
  g.gain.exponentialRampToValueAtTime(0.06, ctx.currentTime + 0.015);
  g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.35);
  o.connect(g).connect(layers.master);
  o.start();
  o.stop(ctx.currentTime + 0.4);
}
