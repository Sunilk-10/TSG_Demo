import { useCallback, useEffect, useRef, useState } from 'react';
import MediaFrame from '../MediaFrame/MediaFrame.jsx';
import { useContent } from '../../content/ContentContext.jsx';
import useMediaQuery, { usePrefersReducedMotion } from '../../hooks/useMediaQuery.js';
import './Leadership.css';

const paragraphs = (text) =>
  String(text || '')
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter(Boolean);

const SLIDESHOW_ABOVE = 3; // more than this many people → the cards become an infinite slideshow
const AUTOPLAY_MS = 5000;
const SLIDE_MS = 600;

function Sign({ l }) {
  return (
    <p className="leader-sign">
      <strong>{l.name}</strong>
      <span>{l.designation}</span>
    </p>
  );
}

/** Plays the card's entrance animation once it scrolls into view. */
function useInView() {
  const ref = useRef(null);
  const [inView, setInView] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return undefined;
    if (!('IntersectionObserver' in window) || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setInView(true);
      return undefined;
    }
    const io = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) {
          setInView(true);
          io.disconnect();
        }
      },
      { threshold: 0.2 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return [ref, inView];
}

function LeaderCard({ l, onReadMore, clamp = false, wide = false, index = 0, ...rest }) {
  const paras = paragraphs(l.message);
  const [ref, inView] = useInView();
  return (
    <article
      ref={ref}
      className={`leader-card lc ${wide ? 'lc--wide' : ''} ${inView ? 'is-in' : ''}`}
      style={{ '--lc-i': index }}
      {...rest}
    >
      <span className="lc__quote" aria-hidden="true">
        “
      </span>
      <div className="lc__head">
        <div className="lc__photo">
          <span className="lc__ring" aria-hidden="true" />
          <MediaFrame src={l.photo} alt={`${l.name}, ${l.designation}`} label={l.name} ratio="1 / 1" className="leader-card__photo" />
        </div>
        <p className="lc__sign">
          <strong>{l.name}</strong>
          <span>{l.designation}</span>
          <i className="lc__line" aria-hidden="true" />
        </p>
      </div>
      <div className={`leader-message leader-message--small lc__msg ${clamp ? 'leader-message--clamp' : ''}`}>
        {paras.map((p, i) => (
          <p key={i}>{p}</p>
        ))}
      </div>
      {clamp && onReadMore && (
        <button type="button" className="text-link leader-card__more" onClick={() => onReadMore(l)} tabIndex={rest['aria-hidden'] ? -1 : 0}>
          Read full message
        </button>
      )}
    </article>
  );
}

/** Infinite, auto-advancing slideshow (loops seamlessly using cloned slides). */
function LeaderSlideshow({ items, onReadMore }) {
  const isDesktop = useMediaQuery('(min-width: 1025px)');
  const isTablet = useMediaQuery('(min-width: 701px)');
  const reduced = usePrefersReducedMotion();
  const perView = isDesktop ? 3 : isTablet ? 2 : 1;
  const n = items.length;
  const slides = [...items.slice(-perView), ...items, ...items.slice(0, perView)]; // clones on both ends
  const [pos, setPos] = useState(perView); // index into `slides`; real items start at perView
  const [animate, setAnimate] = useState(true);
  const [paused, setPaused] = useState(false);
  const touch = useRef(null);
  const busy = useRef(false);

  // Reset when the layout (perView) or the number of people changes
  useEffect(() => {
    setAnimate(false);
    setPos(perView);
  }, [perView, n]);

  const go = useCallback(
    (delta) => {
      if (busy.current) return;
      busy.current = true;
      setAnimate(true);
      setPos((p) => p + delta);
      setTimeout(() => {
        busy.current = false;
      }, SLIDE_MS);
    },
    [],
  );

  // After sliding onto a clone, jump (without animation) to the matching real slide
  const onTransitionEnd = () => {
    if (pos >= n + perView) {
      setAnimate(false);
      setPos(pos - n);
    } else if (pos < perView) {
      setAnimate(false);
      setPos(pos + n);
    }
  };
  useEffect(() => {
    if (animate) return undefined;
    const id = requestAnimationFrame(() => requestAnimationFrame(() => setAnimate(true)));
    return () => cancelAnimationFrame(id);
  }, [animate]);

  // Autoplay (off for reduced-motion users, paused on hover/focus or when the tab is hidden)
  useEffect(() => {
    if (reduced || paused) return undefined;
    const t = setInterval(() => {
      if (!document.hidden) go(1);
    }, AUTOPLAY_MS);
    return () => clearInterval(t);
  }, [reduced, paused, go]);

  const active = (((pos - perView) % n) + n) % n;

  return (
    <div
      className="leader-slider"
      role="region"
      aria-roledescription="carousel"
      aria-label="Messages from our leadership"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={(e) => !e.currentTarget.contains(e.relatedTarget) && setPaused(false)}
      onKeyDown={(e) => {
        if (e.key === 'ArrowRight') go(1);
        if (e.key === 'ArrowLeft') go(-1);
      }}
      onTouchStart={(e) => {
        touch.current = e.touches[0].clientX;
        setPaused(true);
      }}
      onTouchEnd={(e) => {
        const dx = e.changedTouches[0].clientX - (touch.current ?? 0);
        if (Math.abs(dx) > 40) go(dx < 0 ? 1 : -1);
        touch.current = null;
        setPaused(false);
      }}
    >
      <div className="leader-slider__viewport">
        <div
          className="leader-slider__track"
          style={{
            '--per-view': perView,
            transform: `translateX(calc(${-pos} * (100% + var(--slide-gap)) / var(--per-view)))`,
            transition: animate ? `transform ${SLIDE_MS}ms cubic-bezier(0.22, 0.61, 0.36, 1)` : 'none',
          }}
          onTransitionEnd={onTransitionEnd}
          aria-live={paused ? 'polite' : 'off'}
        >
          {slides.map((l, i) => {
            const visible = i >= pos && i < pos + perView;
            return (
              <div
                key={`${l.id || l.name}-${i}`}
                className="leader-slider__slide"
                role="group"
                aria-roledescription="slide"
                aria-label={`${(((i - perView) % n) + n) % n + 1} of ${n}`}
                aria-hidden={!visible}
              >
                <LeaderCard l={l} clamp onReadMore={onReadMore} aria-hidden={!visible || undefined} />
              </div>
            );
          })}
        </div>
      </div>

      <div className="leader-slider__controls">
        <button type="button" className="leader-slider__btn" onClick={() => go(-1)} aria-label="Previous message">
          ‹
        </button>
        <div className="leader-slider__dots" role="tablist" aria-label="Choose a message">
          {items.map((l, i) => (
            <button
              key={l.id || l.name}
              type="button"
              role="tab"
              aria-selected={i === active}
              aria-label={`${l.name}`}
              className="leader-slider__dot"
              onClick={() => {
                setAnimate(true);
                setPos(i + perView);
              }}
            />
          ))}
        </div>
        <button type="button" className="leader-slider__btn" onClick={() => go(1)} aria-label="Next message">
          ›
        </button>
      </div>
    </div>
  );
}

const FLIP_EVERY_MS = 6000; // how long each leader's card stays before flipping to the next
const FLIP_MS = 450; // half a flip (card turns away, then the next one turns in)

/**
 * One card that flips (3-D, like turning a card over) to the next leader every few seconds, endlessly.
 * Pauses while the mouse is over it; arrows and name buttons jump to a person.
 */
function LeaderFlip({ items }) {
  const reduced = usePrefersReducedMotion();
  const [idx, setIdx] = useState(0);
  const [leaving, setLeaving] = useState(-1);
  const [flipped, setFlipped] = useState(false); // no flip-in animation on first show
  const [paused, setPaused] = useState(false);
  const n = items.length;
  const timer = useRef(null);

  const show = useCallback(
    (next) => {
      setIdx((cur) => {
        const target = ((next(cur) % n) + n) % n;
        if (target === cur) return cur;
        setLeaving(cur);
        setFlipped(true);
        clearTimeout(timer.current);
        timer.current = setTimeout(() => setLeaving(-1), FLIP_MS);
        return target;
      });
    },
    [n],
  );
  useEffect(() => () => clearTimeout(timer.current), []);

  // flip on its own, continuously (not for visitors who prefer less motion, not while paused or hidden)
  useEffect(() => {
    if (reduced || paused || n < 2) return undefined;
    const t = setInterval(() => {
      if (!document.hidden) show((c) => c + 1);
    }, FLIP_EVERY_MS);
    return () => clearInterval(t);
  }, [reduced, paused, n, show, idx]);

  return (
    <div
      className={`lflip ${reduced ? 'lflip--still' : ''}`}
      role="region"
      aria-roledescription="carousel"
      aria-label="Messages from our leadership"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={(e) => !e.currentTarget.contains(e.relatedTarget) && setPaused(false)}
      onKeyDown={(e) => {
        if (e.key === 'ArrowRight') show((c) => c + 1);
        if (e.key === 'ArrowLeft') show((c) => c - 1);
      }}
    >
      <div className="lflip__stage">
        {items.map((l, i) => (
          <div
            key={l.id || l.name}
            className={`lflip__face ${i === idx ? 'is-active' : ''} ${i === idx && flipped ? 'is-flip-in' : ''} ${i === leaving ? 'is-leaving' : ''}`}
            aria-hidden={i !== idx}
            style={{ '--flip-ms': `${FLIP_MS}ms` }}
          >
            <LeaderCard l={l} wide />
          </div>
        ))}
      </div>

      <div className="lflip__bar">
        <button type="button" className="leader-slider__btn" onClick={() => show((c) => c - 1)} aria-label="Previous message">
          ‹
        </button>
        <div className="lflip__names" role="tablist" aria-label="Choose a message">
          {items.map((l, i) => (
            <button
              key={l.id || l.name}
              type="button"
              role="tab"
              aria-selected={i === idx}
              className={`lflip__name ${i === idx ? 'is-on' : ''}`}
              onClick={() => show(() => i)}
            >
              {l.designation || l.name}
              {i === idx && !reduced && (
                <span
                  key={`p-${idx}`}
                  className="lflip__progress"
                  style={{ animationDuration: `${FLIP_EVERY_MS}ms`, animationPlayState: paused ? 'paused' : 'running' }}
                  aria-hidden="true"
                />
              )}
            </button>
          ))}
        </div>
        <button type="button" className="leader-slider__btn" onClick={() => show((c) => c + 1)} aria-label="Next message">
          ›
        </button>
      </div>
    </div>
  );
}

/** Full-message dialog used by the slideshow’s “Read full message”. */
function MessageDialog({ leader, onClose }) {
  const closeRef = useRef(null);
  useEffect(() => {
    closeRef.current?.focus();
    const onKey = (e) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', onKey);
    document.body.classList.add('nav-locked');
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.classList.remove('nav-locked');
    };
  }, [onClose]);
  return (
    <div className="leader-dialog" role="dialog" aria-modal="true" aria-label={`Message from ${leader.name}`} onClick={onClose}>
      <div className="leader-dialog__panel" onClick={(e) => e.stopPropagation()}>
        <button ref={closeRef} type="button" className="leader-dialog__close" onClick={onClose} aria-label="Close">
          ×
        </button>
        <div className="leader-card__head">
          <MediaFrame src={leader.photo} alt="" label={leader.name} ratio="1 / 1" className="leader-card__photo" />
          <Sign l={leader} />
        </div>
        <div className="leader-message leader-message--small">
          {paragraphs(leader.message).map((p, i) => (
            <p key={i}>{p}</p>
          ))}
        </div>
      </div>
    </div>
  );
}

/** Home-page section: messages from the chairman and other leaders (Admin › Leadership messages). */
export default function Leadership() {
  const { leaders } = useContent();
  const [reading, setReading] = useState(null);
  const items = (leaders?.items || []).filter((l) => l.show !== false && l.name && String(l.message || '').trim());
  if (!items.length) return null;
  const [featured, ...others] = items;

  return (
    <section className="section leadership" aria-labelledby="leadership-title">
      <div className="wrap">
        <div className="section-head">
          <div>
            <p className="eyebrow">{leaders.eyebrow}</p>
            <h2 id="leadership-title">{leaders.title}</h2>
          </div>
        </div>

        <article className="leader-feature">
          <div className="leader-feature__media">
            <MediaFrame src={featured.photo} alt={`${featured.name}, ${featured.designation}`} label={featured.name} ratio="4 / 5" />
          </div>
          <div className="leader-feature__body">
            <span className="leader-quote-mark" aria-hidden="true">“</span>
            <div className="leader-message">
              {paragraphs(featured.message).map((p, i) => (
                <p key={i}>{p}</p>
              ))}
            </div>
            <Sign l={featured} />
          </div>
        </article>

        {/* The first person (Chairman) stays fixed above. One more person → one card;
            two or more → a single card that keeps flipping from one leader to the next. */}
        {others.length === 1 && (
          <div className="leader-grid leader-grid--1">
            <LeaderCard l={others[0]} wide />
          </div>
        )}
        {others.length > 1 && (
          <div className="leader-grid leader-grid--1">
            <LeaderFlip items={others} />
          </div>
        )}
      </div>
      {reading && <MessageDialog leader={reading} onClose={() => setReading(null)} />}
    </section>
  );
}

// The older sliding slideshow is kept for reference but no longer used on the page.
void LeaderSlideshow;
void SLIDESHOW_ABOVE;
