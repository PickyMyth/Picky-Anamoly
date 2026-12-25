import { useEffect, useRef, useState, useCallback } from 'react';
import './styles/app.css';
import { useQuality, setSavedQuality } from './hooks/useQuality.js';
import { AnomalyCanvas } from './components/scene/AnomalyCanvas.jsx';
import { Loading } from './components/Loading.jsx';
import { Nav } from './components/Nav.jsx';
import { Hero } from './components/Hero.jsx';
import { Archive } from './components/Archive.jsx';
import { Laboratory } from './components/Laboratory.jsx';
import { Unknown } from './components/Unknown.jsx';
import { ChamberHud } from './components/ChamberHud.jsx';
import { Footer } from './components/Footer.jsx';
import { startRuntime, subscribe } from './utils/runtime.js';
import { initEasterEggs } from './utils/easter.js';
import { setAudioSection } from './utils/audio.js';

/**
 * Picky Anomaly — Phase 02: the descent.
 *
 * One persistent 3D world behind the document; scroll travels the camera
 * through four chambers (Anomaly → Archive → Laboratory → Unknown).
 * The DOM layers above are chamber interiors; the canvas never unmounts.
 */
export default function App() {
  const quality = useQuality();
  const [loaded, setLoaded] = useState(false);
  const [revealed, setRevealed] = useState(false);
  const [toast, setToast] = useState(null);
  const [downgraded, setDowngraded] = useState(false);
  const reduced = typeof window !== 'undefined' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const toastTimer = useRef();
  const stutter = useRef({ frames: 0, last: performance.now() });

  // Start the shared interaction runtime once.
  useEffect(() => startRuntime(), []);

  // Audio follows the active chamber.
  useEffect(() => {
    if (!revealed) return () => {};
    return subscribe((s) => setAudioSection(s.section));
  }, [revealed]);

  // Easter eggs + toast relay.
  useEffect(() => {
    if (!revealed) return () => {};
    return initEasterEggs((key) => {
      clearTimeout(toastTimer.current);
      const MSG = {
        overclock: 'OVERCLOCK ENGAGED — SIGNAL AMPLIFIED',
        console: 'DECODE CONSOLE OPEN',
        invert: 'SIGNAL INVERSION DETECTED',
        specimen: 'HIDDEN SPECIMEN LOG DECLASSIFIED',
      };
      setToast(MSG[key] || key.toUpperCase());
      toastTimer.current = setTimeout(() => setToast(null), 3600);
    });
  }, [revealed]);

  // Auto-downgrade: if we're on the probed-low device and frames stutter
  // badly after reveal, drop DPR once and inform the observer.
  useEffect(() => {
    if (!revealed || !quality.probedLow || quality.quality === 0) return () => {};
    let raf;
    const tick = (now) => {
      const dt = now - stutter.current.last;
      stutter.current.last = now;
      if (dt > 34) stutter.current.frames += 1;
      else stutter.current.frames = Math.max(0, stutter.current.frames - 1);
      if (stutter.current.frames > 90) {
        setDowngraded(true);
        setSavedQuality(0);
        setTimeout(() => window.location.reload(), 1400);
        return;
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [revealed, quality]);

  const handleLoadDone = useCallback(() => {
    setLoaded(true);
    setTimeout(() => setRevealed(true), 300);
  }, []);

  return (
    <main className="app">
      <AnomalyCanvas quality={quality} introDone={loaded} reduced={reduced} />

      {!loaded && <Loading onDone={handleLoadDone} />}

      <Nav visible={revealed} quality={quality} />
      <ChamberHud visible={revealed} />

      <Hero visible={revealed} />
      <Archive visible={revealed} />
      <Laboratory visible={revealed} />
      <Unknown visible={revealed} />
      <Footer />

      <div className={`fx-toast ${toast ? 'fx-toast--on' : ''}`} role="status">
        {toast}
      </div>

      {downgraded && (
        <div className="fx-toast fx-toast--on">FIELD TOO HEAVY — DROPPING TO LOW PRESET</div>
      )}
    </main>
  );
}
