import { useCallback, useEffect, useRef, useState } from 'react';
import { api } from './api.js';
import './PhotoEditor.css';

/*
 * Photo adjustment window for the admin panel.
 *   Crop to a shape (free / square / 4:3 / 3:2 / 16:9 / portrait), zoom, drag to position,
 *   rotate, flip, and fine-tune brightness / contrast / colour / warmth.
 * The result is a new image file, given to onSave(file).
 */

// The page banner at the top of every page is full width and about 4× wider than tall on computers
// The website banner (theme-modern.css) is exactly 3.6× wider than tall on computers: 1440×400, 1920×533.
// Keep this number the same as the 3.6 in .page-banner { min-height: … calc(100vw / 3.6) … }.
export const BANNER_RATIO = 3.6;
const PHONE_BANNER_RATIO = 390 / 360; // what a phone shows of the banner (the middle part)
const BANNER_MIN_WIDTH = 1400; // narrower than this looks soft on a large screen

const RATIOS = [
  ['original', 'Original'],
  ['banner', 'Page banner'],
  ['1', 'Square 1:1'],
  ['1.3333', 'Landscape 4:3'],
  ['1.5', 'Photo 3:2'],
  ['1.7778', 'Wide 16:9'],
  ['0.8', 'Portrait 4:5'],
  ['0.75', 'Portrait 3:4'],
];
const DEFAULTS = { ratio: 'original', zoom: 1, x: 0, y: 0, rot: 0, flip: false, bright: 100, contrast: 100, sat: 100, warm: 0 };
const MAX_OUT = 2400; // longest side of the saved photo, in pixels
const PREVIEW_MAX_W = 640;
const PREVIEW_MAX_H = 420;

function previewSize(aspect) {
  let w = PREVIEW_MAX_W;
  let h = w / aspect;
  if (h > PREVIEW_MAX_H) {
    h = PREVIEW_MAX_H;
    w = h * aspect;
  }
  return { w: Math.round(w), h: Math.round(h) };
}

/** Draw the image into a w×h frame with the current settings. */
function paint(ctx, img, s, w, h) {
  const turned = s.rot % 180 !== 0;
  const iw = turned ? img.naturalHeight : img.naturalWidth;
  const ih = turned ? img.naturalWidth : img.naturalHeight;
  const scale = Math.max(w / iw, h / ih) * s.zoom; // "cover" × zoom
  const extraX = Math.max(0, (iw * scale - w) / 2);
  const extraY = Math.max(0, (ih * scale - h) / 2);
  ctx.save();
  ctx.clearRect(0, 0, w, h);
  ctx.fillStyle = '#fff';
  ctx.fillRect(0, 0, w, h);
  ctx.filter = `brightness(${s.bright}%) contrast(${s.contrast}%) saturate(${s.sat}%)${s.warm > 0 ? ` sepia(${s.warm}%)` : ''}${s.warm < 0 ? ` hue-rotate(${s.warm * 0.6}deg)` : ''}`;
  ctx.translate(w / 2 + s.x * extraX, h / 2 + s.y * extraY);
  ctx.rotate((s.rot * Math.PI) / 180);
  if (s.flip) ctx.scale(-1, 1);
  const dw = img.naturalWidth * scale;
  const dh = img.naturalHeight * scale;
  ctx.drawImage(img, -dw / 2, -dh / 2, dw, dh);
  ctx.restore();
  return scale;
}

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

/** Width in pixels of the saved photo (source pixels inside the frame). */
function bannerWidth(img, s, box) {
  const turned = s.rot % 180 !== 0;
  const iw = turned ? img.naturalHeight : img.naturalWidth;
  const ih = turned ? img.naturalWidth : img.naturalHeight;
  const scale = Math.max(box.w / iw, box.h / ih) * s.zoom;
  return Math.round(box.w / scale);
}

export default function PhotoEditor({ src, name = 'photo', title = 'Adjust photo', saveLabel = 'Save adjusted photo', note, initialRatio, onSave, onClose }) {
  const canvasRef = useRef(null);
  const imgRef = useRef(null);
  const drag = useRef(null);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [s, setS] = useState(initialRatio ? { ...DEFAULTS, ratio: initialRatio } : DEFAULTS);
  const fitBanner = () => setS((o) => ({ ...o, ratio: 'banner', zoom: 1, x: 0, y: 0 }));
  const set = (patch) => setS((o) => ({ ...o, ...patch }));

  // load the photo (fresh copy, so the canvas can be saved)
  useEffect(() => {
    const img = new Image();
    img.onload = () => {
      imgRef.current = img;
      setReady(true);
    };
    img.onerror = () => setError('This photo could not be opened for editing.');
    img.src = src + (src.includes('?') ? '&' : '?') + 'edit=' + Date.now();
  }, [src]);

  const aspectOf = useCallback(
    (st) => {
      const img = imgRef.current;
      if (st.ratio === 'banner') return BANNER_RATIO;
      if (st.ratio !== 'original') return Number(st.ratio);
      if (!img) return 4 / 3;
      return st.rot % 180 ? img.naturalHeight / img.naturalWidth : img.naturalWidth / img.naturalHeight;
    },
    [],
  );

  const aspect = aspectOf(s);
  const box = previewSize(aspect);

  // redraw the preview
  useEffect(() => {
    if (!ready) return;
    const c = canvasRef.current;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    c.width = box.w * dpr;
    c.height = box.h * dpr;
    const ctx = c.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    paint(ctx, imgRef.current, s, box.w, box.h);
  }, [ready, s, box.w, box.h]);

  // Esc closes
  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && !busy && onClose();
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [busy, onClose]);

  /* drag to move the photo inside the frame */
  const onDown = (e) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    drag.current = { x: e.clientX, y: e.clientY, sx: s.x, sy: s.y };
  };
  const onMove = (e) => {
    const d = drag.current;
    const img = imgRef.current;
    if (!d || !img) return;
    const turned = s.rot % 180 !== 0;
    const iw = turned ? img.naturalHeight : img.naturalWidth;
    const ih = turned ? img.naturalWidth : img.naturalHeight;
    const scale = Math.max(box.w / iw, box.h / ih) * s.zoom;
    const extraX = Math.max(0.0001, (iw * scale - box.w) / 2);
    const extraY = Math.max(0.0001, (ih * scale - box.h) / 2);
    const shown = e.currentTarget.getBoundingClientRect().width / box.w || 1; // preview may be shrunk on small screens
    set({ x: clamp(d.sx + (e.clientX - d.x) / shown / extraX, -1, 1), y: clamp(d.sy + (e.clientY - d.y) / shown / extraY, -1, 1) });
  };
  const onUp = () => {
    drag.current = null;
  };
  const onWheel = (e) => {
    e.preventDefault();
    set({ zoom: clamp(+(s.zoom - e.deltaY * 0.0015).toFixed(3), 1, 4) });
  };
  // attach wheel as non-passive so the page does not scroll while zooming
  useEffect(() => {
    const c = canvasRef.current;
    if (!c) return undefined;
    const h = (e) => onWheel(e);
    c.addEventListener('wheel', h, { passive: false });
    return () => c.removeEventListener('wheel', h);
  });

  const nudge = (dx, dy) => set({ x: clamp(s.x + dx, -1, 1), y: clamp(s.y + dy, -1, 1) });

  const save = async () => {
    const img = imgRef.current;
    if (!img) return;
    setBusy(true);
    setError('');
    try {
      // keep the photo's own sharpness: one source pixel ≈ one saved pixel, capped at MAX_OUT
      const turned = s.rot % 180 !== 0;
      const iw = turned ? img.naturalHeight : img.naturalWidth;
      const ih = turned ? img.naturalWidth : img.naturalHeight;
      const coverScale = Math.max(box.w / iw, box.h / ih) * s.zoom;
      let outW = box.w / coverScale;
      let outH = box.h / coverScale;
      const k = Math.min(1, MAX_OUT / Math.max(outW, outH));
      outW = Math.max(1, Math.round(outW * k));
      outH = Math.max(1, Math.round(outH * k));
      const out = document.createElement('canvas');
      out.width = outW;
      out.height = outH;
      paint(out.getContext('2d'), img, s, outW, outH);
      const isPng = /\.png($|\?)/i.test(src);
      const type = isPng ? 'image/png' : 'image/jpeg';
      const blob = await new Promise((ok) => out.toBlob(ok, type, 0.9));
      if (!blob) throw new Error('Could not create the adjusted photo.');
      const base = String(name).replace(/\.[a-z0-9]+$/i, '').replace(/-adjusted$/i, '') || 'photo';
      const file = new File([blob], `${base}-adjusted.${isPng ? 'png' : 'jpg'}`, { type });
      await onSave(file);
    } catch (e) {
      setError(e.message || 'Could not save the photo.');
      setBusy(false);
    }
  };

  const changed = JSON.stringify(s) !== JSON.stringify(DEFAULTS);

  return (
    <div className="a-modal pe" role="dialog" aria-modal="true" aria-label={title} onClick={(e) => e.target === e.currentTarget && !busy && onClose()}>
      <div className="a-modal__panel pe__panel">
        <div className="a-modal__head">
          <h2>✂ {title}</h2>
          <button type="button" className="a-btn a-btn--ghost" onClick={onClose} disabled={busy}>
            Close
          </button>
        </div>

        <div className="pe__body">
          <div className="pe__stage">
            {error && <p className="a-alert a-alert--warn">{error}</p>}
            {!ready && !error && <p className="a-hint">Opening the photo…</p>}
            <div className="pe__frame" style={{ width: box.w, maxWidth: '100%', aspectRatio: `${box.w} / ${box.h}`, visibility: ready ? 'visible' : 'hidden' }}>
              <canvas
                ref={canvasRef}
                style={{ width: '100%', height: '100%' }}
                onPointerDown={onDown}
                onPointerMove={onMove}
                onPointerUp={onUp}
                onPointerCancel={onUp}
                aria-label="Photo preview — drag to move, scroll to zoom"
              />
              <span className="pe__grid" aria-hidden="true" />
              {s.ratio === 'banner' && (
                <>
                  <span className="pe__banner-shade" aria-hidden="true" />
                  <span className="pe__banner-text" aria-hidden="true">
                    <i />
                    <b />
                    <i />
                  </span>
                  <span className="pe__phone" style={{ width: `${(PHONE_BANNER_RATIO / BANNER_RATIO) * 100}%` }} aria-hidden="true">
                    <em>phone view</em>
                  </span>
                </>
              )}
            </div>
            {s.ratio === 'banner' && ready && (
              <p className="a-hint pe__tip">
                Shown exactly as the banner on a computer screen. The dashed box is the part a <strong>phone</strong> shows — keep faces inside it. The title text
                sits at the lower left.
              </p>
            )}
            {s.ratio === 'banner' && ready && imgRef.current && bannerWidth(imgRef.current, s, box) < BANNER_MIN_WIDTH && (
              <p className="a-alert a-alert--warn pe__lowres">
                This photo is small for a banner (about {bannerWidth(imgRef.current, s, box)} px wide after cropping; 1,600 px or more is best). It may look soft on
                big screens — a larger original photo will look sharper.
              </p>
            )}
            <p className="a-hint pe__tip">Drag the photo to position it · scroll or use the slider to zoom · what you see in the frame is what is saved.</p>
          </div>

          <div className="pe__tools">
            <button type="button" className={`pe__fit ${s.ratio === 'banner' ? 'is-on' : ''}`} onClick={fitBanner}>
              <span aria-hidden="true">🖼</span>
              <span>
                <strong>Fit to page banner</strong>
                <small>Crops to the exact shape of the big banner at the top of the page</small>
              </span>
            </button>
            <div className="pe__group">
              <span className="pe__label">Shape</span>
              <div className="pe__chips">
                {RATIOS.map(([v, l]) => (
                  <button key={v} type="button" className={`pe__chip ${s.ratio === v ? 'is-on' : ''}`} onClick={() => set({ ratio: v, x: 0, y: 0 })}>
                    {l}
                  </button>
                ))}
              </div>
            </div>

            <label className="pe__slider">
              <span>
                Zoom <em>{Math.round(s.zoom * 100)}%</em>
              </span>
              <input type="range" min="1" max="4" step="0.01" value={s.zoom} onChange={(e) => set({ zoom: +e.target.value })} />
            </label>

            <div className="pe__group">
              <span className="pe__label">Position &amp; turn</span>
              <div className="pe__row">
                <button type="button" className="pe__icon" onClick={() => nudge(-0.1, 0)} title="Move left">
                  ←
                </button>
                <button type="button" className="pe__icon" onClick={() => nudge(0, -0.1)} title="Move up">
                  ↑
                </button>
                <button type="button" className="pe__icon" onClick={() => nudge(0, 0.1)} title="Move down">
                  ↓
                </button>
                <button type="button" className="pe__icon" onClick={() => nudge(0.1, 0)} title="Move right">
                  →
                </button>
                <button type="button" className="pe__icon" onClick={() => set({ x: 0, y: 0 })} title="Centre">
                  ⊙
                </button>
              </div>
              <div className="pe__row">
                <button type="button" className="pe__btn" onClick={() => set({ rot: (s.rot + 270) % 360, x: 0, y: 0 })}>
                  ⟲ Rotate left
                </button>
                <button type="button" className="pe__btn" onClick={() => set({ rot: (s.rot + 90) % 360, x: 0, y: 0 })}>
                  ⟳ Rotate right
                </button>
                <button type="button" className={`pe__btn ${s.flip ? 'is-on' : ''}`} onClick={() => set({ flip: !s.flip })}>
                  ⇋ Mirror
                </button>
              </div>
            </div>

            <div className="pe__group">
              <span className="pe__label">Light &amp; colour</span>
              {[
                ['bright', 'Brightness', 50, 150],
                ['contrast', 'Contrast', 50, 150],
                ['sat', 'Colour', 0, 200],
              ].map(([k, l, a, b]) => (
                <label key={k} className="pe__slider">
                  <span>
                    {l} <em>{s[k] - 100 > 0 ? '+' : ''}{s[k] - 100}</em>
                  </span>
                  <input type="range" min={a} max={b} value={s[k]} onChange={(e) => set({ [k]: +e.target.value })} onDoubleClick={() => set({ [k]: 100 })} />
                </label>
              ))}
              <label className="pe__slider">
                <span>
                  Warmth <em>{s.warm > 0 ? '+' : ''}{s.warm}</em>
                </span>
                <input type="range" min="-40" max="40" value={s.warm} onChange={(e) => set({ warm: +e.target.value })} onDoubleClick={() => set({ warm: 0 })} />
              </label>
            </div>

            <button type="button" className="a-link pe__reset" onClick={() => setS(DEFAULTS)} disabled={!changed || busy}>
              ↺ Reset all adjustments
            </button>
          </div>
        </div>

        <div className="a-modal__foot">
          <span className="a-hint pe__note">{note}</span>
          <span className="pe__actions">
            <button type="button" className="a-btn a-btn--ghost" onClick={onClose} disabled={busy}>
              Cancel
            </button>
            <button type="button" className="a-btn" onClick={save} disabled={!ready || busy || !changed}>
              {busy ? 'Saving…' : `✓ ${saveLabel}`}
            </button>
          </span>
        </div>
      </div>
    </div>
  );
}

/**
 * Adjust a photo and save the result as a NEW file in the media library
 * (the original stays untouched). onDone(newMediaItem) receives the uploaded file.
 */
export function AdjustAsCopy({ src, name, media, onMediaChange, onDone, onClose, initialRatio }) {
  return (
    <PhotoEditor
      src={src}
      initialRatio={initialRatio}
      name={name || src.split('/').pop()}
      saveLabel="Use adjusted photo"
      note="The adjusted photo is saved as a new file in the media library; the original is kept. Remember to click “Save changes”."
      onClose={onClose}
      onSave={async (file) => {
        const item = await api.upload(file);
        onMediaChange?.([item, ...(media || [])]);
        onDone(item);
      }}
    />
  );
}
