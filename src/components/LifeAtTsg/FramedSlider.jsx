import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { frameById } from '../../data/life.js';
import './LifeAtTsg.css';

/*
 * Framed, auto-sliding photo cards ("Life at TSG" design).
 * Used on the home page and on every gallery page.
 *
 * props:
 *   id         unique id for the heading
 *   title      big heading (underlined)      subtitle  smaller line under it (e.g. campus)
 *   items      [{ key, photo, caption }]
 *   settings   { frame, autoplay, speed }  (from Admin › Life at TSG) — speed: slow | normal | fast
 *   onOpen(i)  when given, cards are buttons (e.g. open a lightbox); otherwise they link to `cardLink`
 *   cardLink   link for the cards when there is no onOpen (default /gallery)
 *   link       optional { to, label } shown under the dots
 *   size       'lg' (default) or 'md' for stacked sections
 *   tone       'white' (default) or 'soft' background
 */

function cardsPerView(width) {
  if (width >= 1100) return 4;
  if (width >= 820) return 3;
  if (width >= 560) return 2;
  return 1;
}

/** Torn-paper edge, drawn in the frame colour. */
function waveUri(color, flip) {
  const path = 'M0 12 V6 C14 2 26 9 42 5 S70 2 88 6 S118 9 134 4 S168 2 182 6 S196 6 200 6 V12 Z';
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 12" preserveAspectRatio="none"><path d="${path}" fill="${color}"${
    flip ? ' transform="matrix(1 0 0 -1 0 12)"' : ''
  }/></svg>`;
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
}

function usePerView(ref) {
  const [per, setPer] = useState(4);
  useEffect(() => {
    const el = ref.current;
    if (!el) return undefined;
    const update = () => setPer(cardsPerView(el.clientWidth));
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, [ref]);
  return per;
}

const SECONDS_PER_CARD = { slow: 6, normal: 3.6, fast: 2 };
const HOVER_FACTOR = 0.25; // pointing at the row slows it down (never fully stops)

export default function FramedSlider({ id, title, subtitle, items, settings = {}, onOpen, cardLink = '/gallery', link, size = 'lg', tone = 'white' }) {
  const viewportRef = useRef(null);
  const trackRef = useRef(null);
  const per = usePerView(viewportRef);
  const n = items.length;
  const moving = n > 1 && settings.autoplay !== false;

  // one "set" = the photos, repeated until it is at least one screen wide; the track holds the set plus enough extra to wrap seamlessly
  const base = [];
  if (n) while (base.length < Math.max(n, per + 1)) base.push(...items);
  if (base.length % 2) base.push(...items); // even length keeps the tall / short rhythm unbroken at the loop point
  const track = moving ? [...base, ...base.slice(0, per + 1)] : items;

  const [active, setActive] = useState(0);
  const state = useRef({ offset: 0, hover: false, drag: null, moved: false, target: null, last: 0 });

  useEffect(() => {
    state.current.offset = 0;
    state.current.target = null;
    setActive(0);
    if (trackRef.current) trackRef.current.style.transform = 'translate3d(0,0,0)';
  }, [n, per]);

  // continuous right → left movement
  useEffect(() => {
    if (!moving) return undefined;
    let raf = 0;
    const s = state.current;
    s.last = performance.now();
    const loop = (now) => {
      const dt = Math.min(64, now - s.last) / 1000;
      s.last = now;
      const vp = viewportRef.current;
      const tr = trackRef.current;
      if (vp && tr) {
        const cardW = vp.clientWidth / per;
        const setW = base.length * cardW;
        if (s.target != null) {
          // gliding to a chosen photo (dot click)
          const diff = s.target - s.offset;
          s.offset += diff * Math.min(1, dt * 7);
          if (Math.abs(diff) < 0.5) {
            s.offset = s.target;
            s.target = null;
          }
        } else if (!s.drag && !document.hidden) {
          const secs = SECONDS_PER_CARD[settings.speed] || SECONDS_PER_CARD.normal;
          s.offset += (cardW / secs) * dt * (s.hover ? HOVER_FACTOR : 1);
        }
        if (setW > 0) s.offset = ((s.offset % setW) + setW) % setW;
        tr.style.transform = `translate3d(${-s.offset}px,0,0)`;
        const a = Math.floor(s.offset / cardW + 0.5) % n;
        setActive((prev) => (prev === a ? prev : a));
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [moving, per, n, base.length, settings.speed]);

  if (!n) return null;

  const f = frameById(settings.frame);

  const goTo = (i) => {
    const vp = viewportRef.current;
    if (!vp) return;
    const cardW = vp.clientWidth / per;
    const setW = base.length * cardW;
    const s = state.current;
    // nearest copy of photo i ahead of the current position
    let t = i * cardW;
    while (t < s.offset - setW / 2) t += n * cardW;
    s.target = t;
  };

  const onPointerDown = (e) => {
    if (!moving) return;
    state.current.drag = { x: e.clientX, start: state.current.offset };
    state.current.moved = false;
  };
  const onPointerMove = (e) => {
    const s = state.current;
    if (!s.drag) return;
    const dx = e.clientX - s.drag.x;
    if (Math.abs(dx) > 6) s.moved = true;
    s.offset = s.drag.start - dx;
  };
  const endDrag = () => {
    state.current.drag = null;
  };
  const onClickCapture = (e) => {
    if (state.current.moved) {
      e.preventDefault();
      e.stopPropagation();
      state.current.moved = false;
    }
  };

  return (
    <section
      className={`life life--${size} life--${tone}`}
      aria-labelledby={id}
      style={{ '--frame': f.frame, '--shade': f.shade, '--wave-top': waveUri(f.frame, false), '--wave-bottom': waveUri(f.frame, true) }}
    >
      <div className="wrap life__head">
        <h2 id={id} className="life__title">
          {title}
          <svg className="life__underline" viewBox="0 0 600 14" preserveAspectRatio="none" aria-hidden="true">
            <path d="M3 9 C 90 4, 170 11, 260 7 S 430 3, 520 8 S 580 9, 597 6" />
          </svg>
        </h2>
        {subtitle && <p className="life__subtitle">{subtitle}</p>}
      </div>

      <div
        className={`life__viewport${moving ? '' : ' is-static'}`}
        ref={viewportRef}
        onMouseEnter={() => (state.current.hover = true)}
        onMouseLeave={() => {
          state.current.hover = false;
          endDrag();
        }}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
        onClickCapture={onClickCapture}
      >
        <ul className="life__track" ref={trackRef} style={{ '--per': per }}>
          {track.map((it, i) => {
            const real = i % n;
            const clone = i >= n;
            const body = (
              <>
                <span className="life-card__photo">
                  <img src={it.photo} alt={clone ? '' : it.caption || title} loading="lazy" decoding="async" draggable="false" />
                </span>
                {it.caption && <span className="life-card__caption">{it.caption}</span>}
              </>
            );
            return (
              <li key={`${it.key}-${i}`} className={`life__slide ${i % 2 === 0 ? 'is-tall' : 'is-short'}`} aria-hidden={clone || undefined}>
                {onOpen ? (
                  <button
                    type="button"
                    className="life-card"
                    tabIndex={clone ? -1 : undefined}
                    onClick={() => onOpen(real)}
                    aria-label={`Open photo${it.caption ? `: ${it.caption}` : ''}`}
                  >
                    {body}
                  </button>
                ) : (
                  <Link to={cardLink} className="life-card" tabIndex={clone ? -1 : undefined} draggable="false">
                    {body}
                  </Link>
                )}
              </li>
            );
          })}
        </ul>
      </div>

      {moving && (
        <div className="life__dots" role="tablist" aria-label={`Choose a photo — ${title}`}>
          {items.map((it, i) => (
            <button
              key={it.key}
              type="button"
              role="tab"
              aria-selected={i === active}
              aria-label={`Photo ${i + 1}${it.caption ? `: ${it.caption}` : ''}`}
              className={`life__dot${i === active ? ' is-on' : ''}`}
              onClick={() => goTo(i)}
            />
          ))}
        </div>
      )}

      {link?.label && (
        <p className="life__more">
          <Link to={link.to} className="text-link">
            {link.label} <span aria-hidden="true">→</span>
          </Link>
        </p>
      )}
    </section>
  );
}
