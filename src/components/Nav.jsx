import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { MODULE_ID } from '../lib/codes.js';
import { SECTIONS, subscribe } from '../utils/runtime.js';
import { isAudioRunning, startAudio, stopAudio, blip } from '../utils/audio.js';

const GFX = ['LOW', 'MED', 'HIGH'];

/**
 * Navigation — fixed bar with section links, live chamber readout,
 * an ambient sound toggle and a graphics preset cycler.
 */
export function Nav({ visible, quality }) {
  const ref = useRef();
  const [active, setActive] = useState('index');
  const [sound, setSound] = useState(false);
  const gfx = quality.quality;

  useEffect(() => {
    if (visible) {
      gsap.fromTo(
        ref.current,
        { y: -24, opacity: 0 },
        { y: 0, opacity: 1, duration: 0.9, ease: 'power3.out' },
      );
    }
  }, [visible]);

  useEffect(() => subscribe((s) => setActive(s.section)), []);

  const toggleSound = () => {
    if (isAudioRunning()) {
      stopAudio();
      setSound(false);
    } else {
      startAudio();
      setSound(true);
      blip(660);
    }
  };

  const cycleGfx = () => {
    const next = (gfx + 1) % 3;
    try {
      localStorage.setItem('pa_gfx', String(next));
    } catch { /* ignore */ }
    window.location.reload();
  };

  return (
    <header className="nav" ref={ref} style={{ opacity: visible ? undefined : 0 }}>
      <div className="nav__codes">
        <span className="nav__code"><i /> {MODULE_ID}</span>
        <span className="nav__code nav__code--dim">FIELD 0{gfx + 1} / {GFX[gfx]}</span>
      </div>

      <button className="nav__brand" href="#index" aria-label="PICKY ANOMALY — hold to decode">
        <span className="nav__brand-top">PICKY</span>
        <span className="nav__brand-sub">ANOMALY</span>
      </button>

      <nav className="nav__links">
        {SECTIONS.map((s) => (
          <a
            key={s.id}
            href={`#${s.id}`}
            className={`nav__link ${active === s.id ? 'nav__link--active' : ''}`}
          >
            {s.label.replace('THE ', '')}
          </a>
        ))}
        <button
          className={`nav__toggle ${sound ? 'nav__toggle--on' : ''}`}
          onClick={toggleSound}
          aria-pressed={sound}
          title="Ambient soundscape"
        >
          SND
        </button>
        <button
          className="nav__toggle"
          onClick={cycleGfx}
          title="Graphics preset (LOW / MEDIUM / HIGH)"
        >
          {GFX[gfx]}
        </button>
      </nav>
    </header>
  );
}
