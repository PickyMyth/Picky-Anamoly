import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { MODULE_ID, RUN_ID, REV } from '../lib/codes.js';

/**
 * Cinematic initialization sequence — Phase 02.
 * Three beats: containment breach scan → anomaly waveform → authorization.
 * Everything is synthesized (CSS/GSAP), no assets. Calls onDone() at the end.
 */
export function Loading({ onDone }) {
  const rootRef = useRef();
  const waveRef = useRef();
  const [boot, setBoot] = useState([]);
  const [pct, setPct] = useState(0);

  useEffect(() => {
    const lines = [
      'BOOT       //  ANOMALY-CORE v2 HANDSHAKE',
      'CONTAIN    //  MAGNETIC FIELD RISING',
      'SCAN       //  WAVEFORM UNSTABLE — EXPECTED',
      'OBSERVE    //  FOUR CHAMBERS DETECTED',
      'GRANT      //  OBSERVER ACCESS GRANTED',
    ];
    let i = 0;
    const iv = setInterval(() => {
      setBoot((p) => [...p, lines[i]]);
      i += 1;
      if (i >= lines.length) clearInterval(iv);
    }, 340);

    // Fake-but-honest progress: eased to 100 over ~2.6s.
    const pv = { v: 0 };
    const prog = gsap.to(pv, {
      v: 100,
      duration: 2.6,
      ease: 'power2.inOut',
      onUpdate: () => setPct(Math.round(pv.v)),
    });

    // Waveform — a sampling of the anomaly signal, drawn as bars.
    const bars = waveRef.current ? waveRef.current.children : [];
    const waveTl = gsap.to(bars, {
      scaleY: (idx) => 0.25 + Math.abs(Math.sin(idx * 1.7)) * 0.95,
      duration: 0.42,
      ease: 'sine.inOut',
      repeat: -1,
      yoyo: true,
      stagger: { each: 0.035, from: 'center' },
    });

    const tl = gsap.timeline({
      onComplete: () => {
        if (typeof onDone === 'function') onDone();
      },
    });
    tl.to('.loading__beacon', { opacity: 1, duration: 0.4 }, 0.1)
      .to(waveRef.current, { opacity: 1, duration: 0.6 }, 0.3)
      .to(rootRef.current, { opacity: 0, duration: 0.7, ease: 'power2.inOut', delay: 2.75 })
      .set(rootRef.current, { display: 'none' });

    return () => {
      clearInterval(iv);
      prog.kill();
      waveTl.kill();
      tl.kill();
    };
  }, [onDone]);

  return (
    <div className="loading" ref={rootRef}>
      <div className="loading__beacon" />
      <div className="loading__center">
        <div className="loading__wave" ref={waveRef} aria-hidden="true">
          {Array.from({ length: 24 }, (_, i) => (
            <span key={i} style={{ transform: 'scaleY(0.1)' }} />
          ))}
        </div>
        <div className="loading__pct">{pct}%</div>
        <div className="loading__bar">
          <span style={{ transform: `scaleX(${pct / 100})` }} />
        </div>
      </div>

      <div className="loading__grid">
        <div className="loading__id"><span>MOD</span> {MODULE_ID}</div>
        <div className="loading__id"><span>RUN</span> {RUN_ID}</div>
        <div className="loading__id"><span>REV</span> {REV}</div>
        <div className="loading__id loading__id--dim"><span>SYS</span> CONTAINMENT ACTIVE</div>
      </div>

      <div className="loading__log">
        {boot.map((l, idx) => (
          <div key={idx} className="loading__line">{l}</div>
        ))}
      </div>

      <div className="loading__tag">PICKY ANOMALY</div>
    </div>
  );
}
