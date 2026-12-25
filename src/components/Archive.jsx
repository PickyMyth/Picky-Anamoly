import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { getAllFiles, addFiles, deleteFile, clearFiles } from '../utils/storage.js';
import { subscribe } from '../utils/runtime.js';

const ARCHIVED = [
  { id: 'XN-003', name: 'OBSIDIAN FIELD', cls: 'ANOMALY', status: 'SEALED', note: 'Folded 2024 — reactivation forbidden.' },
  { id: 'XN-007', name: 'SILENT VECTOR', cls: 'SIGNAL', status: 'DORMANT', note: 'Signal decayed below detection floor.' },
  { id: 'XN-009', name: 'NULL PROTOCOL', cls: 'THEORY', status: 'ABANDONED', note: 'Premise disproved by its own test.' },
  { id: 'XN-011', name: 'RED HORIZON', cls: 'ANOMALY', status: 'SEALED', note: 'Contained after 41 irregular hours.' },
];

function classFor(file) {
  const t = (file.type || '').toLowerCase();
  if (t.startsWith('image/')) return 'VISUAL';
  if (t.startsWith('video/') || t.startsWith('audio/')) return 'A/V';
  if (t.includes('zip') || t.includes('compressed')) return 'SEALED';
  if (t.includes('pdf') || t.includes('text') || t.includes('json')) return 'LOGGED';
  return 'SOURCE';
}

function fmtSize(n) {
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`;
  return `${(n / 1024 / 1024).toFixed(1)} MB`;
}

function fmtDate(ts) {
  const d = new Date(ts);
  return `${d.getFullYear()}.${String(d.getMonth() + 1).padStart(2, '0')}.${String(d.getDate()).padStart(2, '0')}`;
}

/**
 * THE ARCHIVE — chamber of unfinished and abandoned projects.
 * Cold storage table of sealed specimens + the local Specimen Vault
 * (files stay on-device via IndexedDB; nothing is uploaded anywhere).
 */
export function Archive({ visible }) {
  const rootRef = useRef();
  const dropRef = useRef();
  const inputRef = useRef();
  const [files, setFiles] = useState([]);
  const [over, setOver] = useState(false);
  const [inView, setInView] = useState(false);

  // Reveal animations only when the chamber scrolls into view.
  useEffect(() => {
    if (!visible) return () => {};
    const el = rootRef.current;
    const io = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting && !inView) {
          setInView(true);
          const ctx = gsap.context(() => {
            gsap.fromTo(
              '.archive__row',
              { opacity: 0, y: 14 },
              { opacity: 1, y: 0, duration: 0.6, ease: 'power2.out', stagger: 0.07 },
            );
          }, el);
          io.disconnect();
          return () => ctx.revert();
        }
      },
      { threshold: 0.25 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [visible, inView]);

  useEffect(() => {
    getAllFiles().then(setFiles).catch(() => {});
  }, []);

  const ingest = async (list) => {
    if (!list || !list.length) return;
    try {
      const recs = await addFiles([...list]);
      setFiles((p) => [...p, ...recs]);
    } catch {
      /* storage full/blocked — stay silent */
    }
  };

  const onDrop = (e) => {
    e.preventDefault();
    setOver(false);
    ingest(e.dataTransfer.files);
  };

  const download = (rec) => {
    const url = URL.createObjectURL(rec.blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = rec.name;
    a.click();
    URL.revokeObjectURL(url);
  };

  const remove = async (id) => {
    await deleteFile(id);
    setFiles((p) => p.filter((f) => f.id !== id));
  };

  const purge = async () => {
    if (!window.confirm('PURGE VAULT? All local specimens will be destroyed.')) return;
    await clearFiles();
    setFiles([]);
  };

  return (
    <section id="archive" className="archive chamber" ref={rootRef}>
      <div className="chamber__inner archive__inner">
        <p className="archive__kicker">CHAMBER II // COLD STORAGE</p>
        <h2 className="archive__title">
          THE <em>ARCHIVE</em>
        </h2>
        <p className="archive__note">
          Unfinished and abandoned work, preserved in stasis. Some specimens were sealed on
          purpose. Others sealed themselves.
        </p>

        <div className="archive__table">
          <div className="archive__row archive__head">
            <span>ID</span>
            <span>DESIGNATION</span>
            <span>CLASS</span>
            <span>STATUS</span>
            <span>DOSSIER</span>
          </div>

          {ARCHIVED.map((e) => (
            <div key={e.id} className="archive__row" title={e.note}>
              <span className="archive__id">{e.id}</span>
              <span className="archive__name">{e.name}</span>
              <span className="archive__class">{e.cls}</span>
              <span className={`archive__status archive__status--${e.status.toLowerCase()}`}>
                {e.status}
              </span>
              <span className="archive__year">SEALED</span>
            </div>
          ))}
        </div>

        <div className="archive__vault-head">
          <h3 className="archive__vault-title">SPECIMEN VAULT — LOCAL DEPOSIT</h3>
          <p className="archive__vault-sub">
            Files never leave this device. They are catalogued in your browser only.
          </p>
        </div>

        <div
          ref={dropRef}
          className={`archive__drop ${over ? 'archive__drop--over' : ''}`}
          role="button"
          tabIndex={0}
          aria-label="Upload files to your local vault"
          onClick={() => inputRef.current && inputRef.current.click()}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              inputRef.current && inputRef.current.click();
            }
          }}
          onDragOver={(e) => {
            e.preventDefault();
            setOver(true);
          }}
          onDragLeave={() => setOver(false)}
          onDrop={onDrop}
        >
          <span className="archive__drop-plus">+</span>
          <span className="archive__drop-main">DEPOSIT SPECIMENS</span>
          <span className="archive__drop-sub">DRAG &amp; DROP OR CLICK TO BROWSE — STORED LOCALLY</span>
          <input
            ref={inputRef}
            type="file"
            multiple
            hidden
            onChange={(e) => {
              ingest(e.target.files);
              e.target.value = '';
            }}
          />
        </div>

        <div className="archive__table archive__table--vault">
          <div className="archive__row archive__head">
            <span>ID</span>
            <span>SPECIMEN</span>
            <span>CLASS</span>
            <span>DEPOSITED</span>
            <span>OPS</span>
          </div>

          {files.length === 0 && (
            <div className="archive__row">
              <span className="archive__empty" style={{ gridColumn: '1 / -1' }}>
                VAULT EMPTY — AWAITING FIRST DEPOSIT
              </span>
            </div>
          )}

          {files.map((f) => (
            <div key={f.id} className="archive__row">
              <span className="archive__id">{f.id}</span>
              <span className="archive__name">
                {f.name}
                <span className="archive__date">
                  {fmtSize(f.size)} · {classFor(f)}
                </span>
              </span>
              <span className="archive__class">{classFor(f)}</span>
              <span className="archive__year">{fmtDate(f.added)}</span>
              <span className="archive__ops">
                <button className="archive__op" title="Download" onClick={() => download(f)}>↓</button>
                <button className="archive__op archive__op--danger" title="Destroy" onClick={() => remove(f.id)}>×</button>
              </span>
            </div>
          ))}
        </div>

        {files.length > 0 && (
          <div className="archive__vault-actions">
            <button className="archive__cta archive__cta--danger" onClick={purge}>
              PURGE VAULT
            </button>
          </div>
        )}
      </div>
    </section>
  );
}
