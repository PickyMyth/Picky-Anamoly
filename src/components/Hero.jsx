import { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { RUN_ID, versionString, coord, pad } from '../lib/codes.js';
import { subscribe } from '../utils/runtime.js';
import { getFoundEggs } from '../utils/easter.js';

/**
 * THE ANOMALY — hero chamber. Title over the creature, live telemetry,
 * and a specimen readout that unlocks via the triple-click egg.
 */
export function Hero({ visible }) {
  const rootRef = useRef();
  const telemetryRef = useRef();
  const depthRef = useRef();

  useEffect(() => {
    if (!visible) return;
    const ctx = gsap.context(() => {
      gsap.fromTo(
        '.hero__line',
        { yPercent: 110 },
        { yPercent: 0, duration: 1.1, ease: 'power4.out', stagger: 0.12, delay: 0.2 },
      );
      gsap.fromTo(
        '.hero__meta, .hero__telemetry, .hero__scroll',
        { opacity: 0, y: 12 },
        { opacity: 1, y: 0, duration: 0.8, ease: 'power2.out', stagger: 0.12, delay: 0.7 },
      );
    }, rootRef);
    return () => ctx.revert();
  }, [visible]);

  // Live telemetry.
  useEffect(() => {
    if (!visible) return;
    const id = setInterval(() => {
      if (telemetryRef.current) {
        telemetryRef.current.textContent = `${pad(coord())} / ${pad(coord())} / ${pad(coord())}`;
      }
    }, 140);
    return () => clearInterval(id);
  }, [visible]);

  // Travel depth readout — camera z derived from scroll progress.
  useEffect(() => {
    if (!visible) return () => {};
    const el = depthRef.current;
    return subscribe((s) => {
      if (el) el.textContent = `Z ${(-s.progress * 42).toFixed(2)}`;
    });
  }, [visible]);

  const specimen = getFoundEggs().includes('specimen');

  return (
    <section id="index" className="hero" ref={rootRef}>
      <div className="hero__inner">
        <p className="hero__kicker">RESEARCH &amp; EXPERIMENTAL TECHNOLOGY</p>

        <h1 className="hero__title">
          <span className="hero__line-wrap">
            <span className="hero__line">CONVENTIONAL</span>
          </span>
          <span className="hero__line-wrap">
            <span className="hero__line hero__line--accent">THINKING</span>
          </span>
          <span className="hero__line-wrap">
            <span className="hero__line">
              ENDS <em>HERE</em>.
            </span>
          </span>
        </h1>

        <div className="hero__meta">
          <span>DIVISION 06 / ANOMALY</span>
          <span className="hero__dot" />
          <span>{RUN_ID}</span>
          <span className="hero__dot" />
          <span>{versionString()}</span>
        </div>

        {specimen && (
          <div className="hero__specimen">
            SPECIMEN 00-Δ // OBSERVED IT RECONSTRUCT WHEN NOT OBSERVED
          </div>
        )}
      </div>

      <aside className="hero__telemetry" aria-hidden="false">
        <div className="hero__telemetry-label">FIELD TELEMETRY</div>
        <div className="hero__telemetry-val" ref={telemetryRef}>
          000 / 000 / 000
        </div>
        <div className="hero__telemetry-depth" ref={depthRef}>Z 7.20</div>
      </aside>

      <div className="hero__scroll">SCROLL TO DESCEND ↓</div>
    </section>
  );
}
