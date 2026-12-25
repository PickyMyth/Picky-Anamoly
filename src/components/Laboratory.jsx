import { useEffect, useRef, useState, useMemo } from 'react';
import gsap from 'gsap';
import { subscribe } from '../utils/runtime.js';

/**
 * THE LABORATORY — active experiments as interactive 3D objects.
 * Each experiment is an <Experiment> panel: a rotating CSS-3D "cell"
 * (not a rectangular card) that tilts toward the cursor and opens a
 * brief when clicked. Data is procedural, in-repo — no backend.
 */

const EXPERIMENTS = [
  {
    id: 'LAB-014',
    codename: 'TISSUE ENGINE',
    field: 'MATTER',
    energy: 0.82,
    tone: '#b7a6ff',
    brief: 'Grows load-bearing structures from acoustic lattices. Currently 61% of a spine.',
    state: 'ACTIVE — 61%',
  },
  {
    id: 'LAB-019',
    codename: 'MEMORY GLASS',
    field: 'OPTICS',
    energy: 0.46,
    tone: '#8f8ba4',
    brief: 'Silica that remembers the last image it reflected. Erasure is still irreversible.',
    state: 'ACTIVE — CALIBRATING',
  },
  {
    id: 'LAB-023',
    codename: 'HUNTING STATIC',
    field: 'SIGNAL',
    energy: 0.67,
    tone: '#c9c4e8',
    brief: 'Interference pattern that moves toward whoever hears it. Do not listen directly.',
    state: 'ACTIVE — CONTAINED',
  },
  {
    id: 'LAB-031',
    codename: 'PATIENT WEATHER',
    field: 'FIELD',
    energy: 0.29,
    tone: '#7a6cc4',
    brief: 'A cubic meter of climate kept indoors. It has begun to expect the afternoon.',
    state: 'OBSERVING',
  },
];

/** One experiment cell — tilts in 3D toward cursor, expands on click. */
function Experiment({ exp, active, onToggle, idx }) {
  const ref = useRef();
  const innerRef = useRef();

  // Cursor tilt via runtime subscription — no per-frame React renders.
  useEffect(() => {
    const el = ref.current;
    if (!el) return () => {};
    let raf = 0;
    return subscribe((s) => {
      if (raf) return;
      raf = requestAnimationFrame(() => {
        raf = 0;
        const r = el.getBoundingClientRect();
        const cx = r.left + r.width / 2;
        const cy = r.top + r.height / 2;
        const dx = (s.pointer.x - cx) / window.innerWidth;
        const dy = (s.pointer.y - cy) / window.innerHeight;
        const rx = Math.max(-1, Math.min(1, dy * 3.2)) * -7;
        const ry = Math.max(-1, Math.min(1, dx * 3.2)) * 9;
        el.style.setProperty('--rx', `${rx.toFixed(2)}deg`);
        el.style.setProperty('--ry', `${ry.toFixed(2)}deg`);
      });
    });
  }, []);

  return (
    <article
      ref={ref}
      className={`exp ${active ? 'exp--open' : ''}`}
      style={{ '--tone': exp.tone, '--i': idx }}
    >
      <button
        className="exp__cell"
        onClick={onToggle}
        aria-expanded={active}
        aria-controls={`exp-body-${exp.id}`}
      >
        <span className="exp__glow" aria-hidden="true" />
        <span className="exp__ring" aria-hidden="true" />
        <span className="exp__ring exp__ring--2" aria-hidden="true" />
        <span className="exp__core" aria-hidden="true">
          <span className="exp__core-pulse" style={{ '--e': exp.energy }} />
        </span>
        <span className="exp__id">{exp.id}</span>
        <span className="exp__field">{exp.field}</span>
      </button>

      <div className="exp__body" id={`exp-body-${exp.id}`} hidden={!active}>
        <h3 className="exp__name">{exp.codename}</h3>
        <p className="exp__brief">{exp.brief}</p>
        <div className="exp__meter" aria-hidden="true">
          <span style={{ transform: `scaleX(${exp.energy})` }} />
        </div>
        <span className="exp__state">{exp.state}</span>
      </div>
    </article>
  );
}

export function Laboratory({ visible }) {
  const rootRef = useRef();
  const [open, setOpen] = useState(null);
  const [inView, setInView] = useState(false);

  useEffect(() => {
    if (!visible) return () => {};
    const el = rootRef.current;
    const io = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting && !inView) {
          setInView(true);
          const ctx = gsap.context(() => {
            gsap.fromTo(
              '.exp',
              { opacity: 0, y: 26 },
              { opacity: 1, y: 0, duration: 0.7, ease: 'power3.out', stagger: 0.09 },
            );
          }, el);
          io.disconnect();
          return () => ctx.revert();
        }
      },
      { threshold: 0.2 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [visible, inView]);

  return (
    <section id="laboratory" className="lab chamber" ref={rootRef}>
      <div className="chamber__inner">
        <p className="lab__kicker">CHAMBER III // LIVE TESTING</p>
        <h2 className="lab__title">
          THE <em>LABORATORY</em>
        </h2>
        <p className="lab__note">
          Four experiments currently under observation. Cells are live — approach with the
          cursor to wake them. Click to open the brief.
        </p>

        <div className="lab__grid">
          {EXPERIMENTS.map((e, i) => (
            <Experiment
              key={e.id}
              exp={e}
              idx={i}
              active={open === e.id}
              onToggle={() => setOpen(open === e.id ? null : e.id)}
            />
          ))}
        </div>
      </div>
    </section>
  );
}
