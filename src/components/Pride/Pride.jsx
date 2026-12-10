import { useEffect, useState } from 'react';
import { useContent } from '../../content/ContentContext.jsx';
import { themeById } from '../../data/pride.js';
import './Pride.css';

// Each card leans a little, like photos pinned on a board.
const TILTS = [-3, -7, 6, -5, 8, -6, 4, -8, 7, -4, 5, -7, 3, 6, -5];
const SECONDS_PER_CARD = { slow: 5.5, normal: 3.8, fast: 2.4 };
const MIN_CARDS_PER_LOOP = 8; // repeat short lists so the belt never shows a gap

function Silhouette() {
  return (
    <svg className="pride-card__silhouette" viewBox="0 0 200 220" aria-hidden="true">
      <circle cx="100" cy="72" r="42" />
      <path d="M18 220c0-52 37-88 82-88s82 36 82 88z" />
    </svg>
  );
}

// Does this photo have a transparent background (a cut-out)? Checked once per image.
const cutoutCache = new Map();
function detectCutout(src) {
  if (cutoutCache.has(src)) return cutoutCache.get(src);
  const p = new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      try {
        const w = 40;
        const h = Math.max(1, Math.round((img.naturalHeight / img.naturalWidth) * w));
        const c = document.createElement('canvas');
        c.width = w;
        c.height = h;
        const ctx = c.getContext('2d', { willReadFrequently: true });
        ctx.drawImage(img, 0, 0, w, h);
        const d = ctx.getImageData(0, 0, w, h).data;
        // sample the top corners and the side edges: a cut-out is see-through there
        const pts = [[0, 0], [w - 1, 0], [1, 1], [w - 2, 1], [0, Math.floor(h / 3)], [w - 1, Math.floor(h / 3)], [Math.floor(w / 2), 0]];
        const clear = pts.filter(([x, y]) => d[(y * w + x) * 4 + 3] < 40).length;
        resolve(clear >= 4);
      } catch {
        resolve(false);
      }
    };
    img.onerror = () => resolve(false);
    img.src = src;
  });
  cutoutCache.set(src, p);
  return p;
}

/** 'cutout' = transparent PNG standing on the card, 'framed' = normal photo in a gold arch. */
function usePhotoStyle(src, setting) {
  const [auto, setAuto] = useState('framed');
  useEffect(() => {
    if (!src || (setting && setting !== 'auto')) return undefined;
    let alive = true;
    detectCutout(src).then((isCut) => alive && setAuto(isCut ? 'cutout' : 'framed'));
    return () => {
      alive = false;
    };
  }, [src, setting]);
  if (!src) return 'empty';
  return setting === 'cutout' || setting === 'framed' ? setting : auto;
}

function Card({ item, index, hidden }) {
  const t = themeById(item.theme);
  const score = (item.score || '').trim();
  const scoreSize = score.length <= 3 ? 'is-xl' : score.length <= 5 ? 'is-lg' : score.length <= 8 ? 'is-md' : 'is-sm';
  const style = usePhotoStyle(item.photo, item.photoStyle);
  return (
    <li
      className={`pride-card pride-card--${style}`}
      aria-hidden={hidden || undefined}
      style={{
        '--bg1': t.bg1,
        '--bg2': t.bg2,
        '--ink': t.ink,
        '--score': t.score,
        '--tilt': `${TILTS[index % TILTS.length]}deg`,
      }}
    >
      <div className="pride-card__inner">
        <span className="pride-card__name">{item.name}</span>
        {score && <span className={`pride-card__score ${scoreSize}`}>{score}</span>}
        <div className="pride-card__photo">
          {item.photo ? <img src={item.photo} alt={hidden ? '' : item.name} loading="lazy" decoding="async" draggable="false" /> : <Silhouette />}
        </div>
      </div>
    </li>
  );
}

export default function Pride() {
  const { pride } = useContent();
  if (!pride || pride.show === false) return null;
  const items = (pride.items || []).filter((it) => it.show !== false && (it.name || it.photo));
  if (!items.length) return null;

  // One loop = the visible cards, repeated until there are enough to fill wide screens.
  const loop = [];
  while (loop.length < Math.max(MIN_CARDS_PER_LOOP, items.length)) loop.push(...items);
  const duration = loop.length * (SECONDS_PER_CARD[pride.speed] || SECONDS_PER_CARD.normal);
  const badge = [pride.resultLabel, pride.year].filter(Boolean).join(' ');

  return (
    <section className="pride" aria-labelledby="pride-title">
      <div className="pride__glow" aria-hidden="true" />
      <div className="wrap pride__head">
        <h2 id="pride-title" className="pride__title">
          {pride.titleTop && <span className="pride__title-top">{pride.titleTop}</span>}
          <span className="pride__title-main">{pride.title}</span>
        </h2>
        {badge && <p className="pride__badge">{badge}</p>}
        {pride.subtitle && <p className="pride__subtitle">{pride.subtitle}</p>}
      </div>

      <div className="pride__belt">
        <ul className="pride__track" style={{ '--duration': `${duration}s` }} aria-label={badge || 'Our achievers'}>
          {loop.map((it, i) => (
            <Card key={`a-${i}`} item={it} index={i} hidden={i >= items.length} />
          ))}
          {/* second copy makes the loop seamless */}
          {loop.map((it, i) => (
            <Card key={`b-${i}`} item={it} index={i} hidden />
          ))}
        </ul>
      </div>
    </section>
  );
}
