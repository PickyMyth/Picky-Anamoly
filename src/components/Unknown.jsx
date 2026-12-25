import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { subscribe } from '../utils/runtime.js';

/**
 * THE UNKNOWN — upcoming concepts and mysterious previews.
 * Redacted transmission cards; text decodes (scramble → plain) while the
 * chamber is hovered. One card stays forever redacted — on purpose.
 */

const CONCEPTS = [
  {
    id: 'UNK-000',
    date: '——.——.——',
    clear: 'A DOOR THAT ONLY OPENS FROM THE OTHER SIDE',
    redacted: 'The prototype refuses to describe itself. It arrived finished.',
    openness: 1,
  },
  {
    id: 'UNK-002',
    date: '2027.Q1',
    clear: 'INSTRUMENTS FOR LISTENING TO ROOMS',
    redacted: 'Acoustic archaeology for spaces that have forgotten their own history.',
    openness: 0.66,
  },
  {
    id: 'UNK-005',
    date: '2027.Q3',
    clear: 'CARTOGRAPHY OF ABSENT PLACES',
    redacted: 'Mapping what is missing: negative space as a navigable territory.',
    openness: 0.4,
  },
];

function Scramble({ text, active }) {
  const [out, setOut] = useState(text.replace(/[^\s]/g, '█'));

  useEffect(() => {
    if (!active) {
      setOut(text.replace(/[^\s]/g, '█'));
      return () => {};
    }
    const CH = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789# ΔΞΨ';
    let frame = 0;
    const iv = setInterval(() => {
      frame += 1;
      const reveal = Math.floor((frame / 26) * text.length);
      setOut(
        text
          .split('')
          .map((ch, i) => {
            if (ch === ' ') return ' ';
            if (i < reveal) return ch;
            return CH[(Math.random() * CH.length) | 0];
          })
          .join(''),
      );
      if (reveal >= text.length) clearInterval(iv);
    }, 40);
    return () => clearInterval(iv);
  }, [active, text]);

  return <>{out}</>;
}

function Concept({ c }) {
  const ref = useRef();
  const [hover, setHover] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return () => {};
    let raf = 0;
    return subscribe((s) => {
      if (raf) return;
      raf = requestAnimationFrame(() => {
        raf = 0;
        const r = el.getBoundingClientRect();
        const dx = (s.pointer.x - (r.left + r.width / 2)) / window.innerWidth;
        el.style.setProperty('--shift', `${(dx * 14).toFixed(1)}px`);
      });
    });
  }, []);

  const locked = c.openness >= 1;

  return (
    <article
      ref={ref}
      className={`unk ${locked ? 'unk--locked' : ''}`}
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
      style={{ '--openness': c.openness }}
    >
      <div className="unk__top">
        <span className="unk__id">{c.id}</span>
        <span className="unk__date">{c.date}</span>
        <span className="unk__signal" aria-hidden="true">
          <i /><i /><i />
        </span>
      </div>
      <h3 className="unk__title">
        {locked ? (
          <Scramble text={c.clear} active={hover} />
        ) : (
          <>
            <span className="unk__title-clear">
              <Scramble text={c.clear} active={hover} />
            </span>
            <span className="unk__title-ghost">{c.redacted}</span>
          </>
        )}
      </h3>
      <p className="unk__redacted">
        {locked ? '▮▮▮▮ ▮▮▮▮▮▮▮ ▮▮ ▮▮▮▮▮▮▮▮▮ — ▮▮▮▮ ▮▮ ▮▮▮ ▮▮▮▮▮▮' : hover ? c.redacted : c.redacted.replace(/[^\s.]/g, '▮')}
      </p>
      <div className="unk__bar" aria-hidden="true">
        <span style={{ transform: `scaleX(${hover ? 1 : c.openness * 0.5})` }} />
      </div>
      <span className="unk__cta">{locked ? 'TRANSMISSION INCOMPLETE' : hover ? 'PREVIEW DECRYPTING' : 'PREVIEW ENCRYPTED'}</span>
    </article>
  );
}

export function Unknown({ visible }) {
  const rootRef = useRef();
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
              '.unk',
              { opacity: 0, y: 30, filter: 'blur(6px)' },
              { opacity: 1, y: 0, filter: 'blur(0px)', duration: 0.9, ease: 'power3.out', stagger: 0.12 },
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
    <section id="unknown" className="unknown chamber" ref={rootRef}>
      <div className="chamber__inner">
        <p className="unk__kicker">CHAMBER IV // RECEIVING TRANSMISSIONS</p>
        <h2 className="unk__title-main">
          THE <em>UNKNOWN</em>
        </h2>
        <p className="unk__note">
          Concepts still forming. Previews arrive partially encrypted — hover to decrypt what
          has resolved so far. One signal refuses to.
        </p>

        <div className="unk__grid">
          {CONCEPTS.map((c) => (
            <Concept key={c.id} c={c} />
          ))}
        </div>
      </div>
    </section>
  );
}
