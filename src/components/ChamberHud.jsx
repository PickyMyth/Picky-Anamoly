import { useEffect, useRef } from 'react';
import { subscribe, SECTIONS } from '../utils/runtime.js';

/**
 * Chamber HUD — fixed overlay: depth rail (travel progress + chamber ticks),
 * live chamber readout, and a cursor sigil that reacts to motion.
 * All updates go through the runtime singleton — no React re-renders.
 */
export function ChamberHud({ visible }) {
  const thumbRef = useRef();
  const depthRef = useRef();
  const sigilRef = useRef();

  useEffect(() => {
    if (!visible) return () => {};
    const ticks = document.querySelectorAll('.chud__tick');
    return subscribe((s) => {
      if (thumbRef.current) {
        thumbRef.current.style.top = `${(s.progress * 100).toFixed(2)}%`;
      }
      if (depthRef.current) {
        const sec = SECTIONS[s.sectionIndex];
        depthRef.current.textContent = `CH.${String(s.sectionIndex + 1).padStart(2, '0')} — ${sec.label}`;
      }
      ticks.forEach((t, i) => {
        t.classList.toggle('chud__tick--past', i <= s.sectionIndex);
      });
      if (sigilRef.current) {
        const v = Math.min(1, Math.abs(s.velocity) * 0.06);
        sigilRef.current.style.opacity = String(0.35 + v * 0.65);
        sigilRef.current.style.transform = `rotate(${s.pointer.nx * 18}deg) scale(${1 + v * 0.25})`;
      }
    });
  }, [visible]);

  return (
    <div className={`chud ${visible ? 'chud--on' : ''}`} aria-hidden="true">
      <div className="chud__rail">
        {SECTIONS.map((s, i) => (
          <span key={s.id} className="chud__tick" style={{ top: `${(i / (SECTIONS.length - 1)) * 100}%` }} />
        ))}
        <span className="chud__thumb" ref={thumbRef} />
      </div>
      <div className="chud__depth" ref={depthRef}>CH.01 — THE ANOMALY</div>
      <div className="chud__sigil" ref={sigilRef}>
        <svg viewBox="0 0 40 40" width="24" height="24">
          <circle cx="20" cy="20" r="15" fill="none" stroke="currentColor" strokeWidth="1" opacity="0.5" />
          <circle cx="20" cy="20" r="7" fill="none" stroke="currentColor" strokeWidth="1" opacity="0.8" />
          <line x1="20" y1="1" x2="20" y2="9" stroke="currentColor" strokeWidth="1" />
          <line x1="20" y1="31" x2="20" y2="39" stroke="currentColor" strokeWidth="1" />
          <line x1="1" y1="20" x2="9" y2="20" stroke="currentColor" strokeWidth="1" />
          <line x1="31" y1="20" x2="39" y2="20" stroke="currentColor" strokeWidth="1" />
        </svg>
      </div>
    </div>
  );
}
