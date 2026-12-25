import React, { useEffect, useRef } from "react";
import gsap from "gsap";
import { prefersReducedMotion } from "../utils/motion.js";

export default function Preloader({ onComplete }) {
  const rootRef = useRef(null);
  const fillRef = useRef(null);
  const pctRef = useRef(null);
  const stampRef = useRef(null);
  const doneRef = useRef(false);

  useEffect(() => {
    const reduced = prefersReducedMotion();
    const tl = gsap.timeline({
      onComplete: () => {
        if (!doneRef.current) {
          doneRef.current = true;
          onComplete?.();
        }
      },
    });

    const counter = { v: 0 };
    const fmt = (v) => `${String(Math.floor(v)).padStart(3, "0")}%`;

    // Boot log lines — no content promises, pure lab flavor
    const stamps = [
      "> INITIALIZING OBSERVATION DECK",
      "> CALIBRATING FIELD SENSORS",
      "> ANOMALY SIGNATURE LOCKED",
      "> VISUAL CORTEX LINK ESTABLISHED",
    ];

    if (reduced) {
      gsap.set(fillRef.current, { scaleX: 1 });
      if (pctRef.current) pctRef.current.textContent = "100%";
      return () => tl.kill();
    }

    tl.to(counter, {
      v: 100,
      duration: 2.8,
      ease: "power2.inOut",
      onUpdate: () => {
        const v = counter.v;
        if (pctRef.current) pctRef.current.textContent = fmt(v);
        if (fillRef.current)
          gsap.set(fillRef.current, { scaleX: v / 100 });
        if (stampRef.current) {
          const idx = Math.min(3, Math.floor((v / 100) * stamps.length));
          const next = stamps[idx];
          if (stampRef.current.textContent !== next)
            stampRef.current.textContent = next;
        }
      },
    });

    // flicker + exit
    tl.to(rootRef.current, {
      opacity: 0.35,
      duration: 0.07,
      repeat: 2,
      yoyo: true,
      ease: "none",
    });
    tl.to(
      rootRef.current,
      { yPercent: -100, duration: 0.9, ease: "power4.inOut" },
      "+=0.15"
    );

    return () => {
      tl.kill();
    };
  }, [onComplete]);

  const skip = () => {
    if (doneRef.current) return;
    doneRef.current = true;
    gsap.killTweensOf(rootRef.current);
    gsap.to(rootRef.current, {
      yPercent: -100,
      duration: 0.5,
      ease: "power3.in",
      onComplete,
    });
  };

  return (
    <section
      ref={rootRef}
      className="preloader"
      onClick={skip}
      aria-label="Loading"
    >
      <div className="preloader__inner">
        <div className="preloader__top">
          <span className="tag">PICKY STUDIO — R&amp;D DIVISION</span>
          <span className="tag tag--dim2">EST. 2026</span>
        </div>
        <div className="preloader__bar">
          <div ref={fillRef} className="preloader__fill" />
        </div>
        <div className="preloader__bottom">
          <h1 className="preloader__word">
            PICKY <span className="accent">ANOMALY</span>
          </h1>
          <span ref={pctRef} className="tag tag--red">
            000%
          </span>
        </div>
        <div style={{ display: "flex", justifyContent: "space-between" }}>
          <span ref={stampRef} className="tag tag--dim2">
            &gt; INITIALIZING OBSERVATION DECK
          </span>
          <span className="tag tag--dim2">CLICK TO SKIP</span>
          <noscript />
        </div>
      </div>
    </section>
  );
}
