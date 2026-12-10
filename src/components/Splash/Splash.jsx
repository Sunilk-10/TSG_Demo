import { useCallback, useEffect, useRef, useState } from 'react';
import './Splash.css';

/*
 * Animated TSG logo splash shown when the website first opens.
 * The site renders underneath while this plays, then the splash fades away.
 *
 * Timeline: logo pieces assemble (0.3s → 4.9s) → confetti burst → fade out.
 * Tap the logo for an extra cheer, Skip / Esc to dismiss early.
 */

const BASE = `${import.meta.env.BASE_URL}splash/`;

// Layer positions are percentages of the 1850 × 1960 logo box (from the original animation).
const LAYERS = [
  { src: 'layer-1.png', kind: 'drop', left: 36.679, top: 27.579, width: 27.767, delay: 0.3 },
  { src: 'layer-2.png', kind: 'left', left: 0, top: 19.93, width: 43.527, delay: 1.5 },
  { src: 'layer-3.png', kind: 'right', left: 36.679, top: 0.131, width: 63.321, delay: 1.7 },
  { src: 'layer-4.png', kind: 'pop', left: 41.698, top: 0, width: 17.589, delay: 2.7 },
  { src: 'layer-5.png', kind: 'pop', left: 30.253, top: 12.544, width: 48.405, delay: 3.0 },
  { src: 'layer-6.png', kind: 'pop', left: 0, top: 0, width: 100, delay: 3.3 },
  { src: 'layer-7.png', kind: 'rise', left: 2.205, top: 51.049, width: 95.779, delay: 3.0 },
  { src: 'layer-8.png', kind: 'fade', left: 19.09, top: 89.904, width: 61.538, delay: 3.9 },
];

const COLORS = ['#ec1870', '#84cf2b', '#f58d13', '#507ad2', '#ffd23f'];
const BURST_AT = 4900; // ms after the animation starts
const EXIT_AT = 6200; // ms after the animation starts — begin fading out
const FADE_MS = 650;
const REDUCED_EXIT_AT = 1400;
const PRELOAD_TIMEOUT = 2500; // never wait longer than this for the images

/**
 * Show on every full page load / refresh (any page), except the admin panel.
 * Moving between pages inside the site does not replay it — only a real load does.
 */
export function shouldShowSplash() {
  if (typeof window === 'undefined') return false;
  return !window.location.pathname.startsWith('/admin');
}

function preload(srcs) {
  const all = Promise.all(
    srcs.map(
      (src) =>
        new Promise((resolve) => {
          const img = new Image();
          img.onload = img.onerror = resolve;
          img.src = src;
        }),
    ),
  );
  const timeout = new Promise((resolve) => setTimeout(resolve, PRELOAD_TIMEOUT));
  return Promise.race([all, timeout]);
}

export default function Splash({ onDone }) {
  const [playing, setPlaying] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const logoRef = useRef(null);
  const canvasRef = useRef(null);
  const particles = useRef([]);
  const rafId = useRef(0);
  const timers = useRef([]);
  const doneRef = useRef(false);

  const reducedMotion =
    typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

  /* ---------- confetti ---------- */
  const tick = useCallback(() => {
    const c = canvasRef.current;
    if (!c) return;
    const ctx = c.getContext('2d');
    ctx.clearRect(0, 0, c.width, c.height);
    particles.current = particles.current.filter((p) => p.life > 0);
    for (const p of particles.current) {
      p.x += p.vx;
      p.y += p.vy;
      p.vy += 0.32;
      p.vx *= 0.985;
      p.rot += 0.15;
      p.life -= 0.012;
      ctx.globalAlpha = Math.max(p.life, 0);
      ctx.fillStyle = p.c;
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      if (p.sq) ctx.fillRect(-p.r, -p.r / 2, p.r * 2, p.r);
      else {
        ctx.beginPath();
        ctx.arc(0, 0, p.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
    if (particles.current.length) rafId.current = requestAnimationFrame(tick);
    else {
      rafId.current = 0;
      ctx.clearRect(0, 0, c.width, c.height);
    }
  }, []);

  const burst = useCallback(
    (n) => {
      const logo = logoRef.current;
      if (!logo || reducedMotion) return;
      const r = logo.getBoundingClientRect();
      const cx = r.left + r.width / 2;
      const cy = r.top + r.height * 0.4;
      for (let i = 0; i < n; i++) {
        const a = Math.random() * Math.PI * 2;
        const s = 4 + Math.random() * 9;
        particles.current.push({
          x: cx,
          y: cy,
          vx: Math.cos(a) * s,
          vy: Math.sin(a) * s - 5,
          r: 3 + Math.random() * 5,
          c: COLORS[i % COLORS.length],
          rot: Math.random() * 6,
          life: 1,
          sq: i % 3 === 0,
        });
      }
      if (!rafId.current) rafId.current = requestAnimationFrame(tick);
    },
    [tick, reducedMotion],
  );

  /* ---------- exit ---------- */
  const finish = useCallback(() => {
    if (doneRef.current) return;
    doneRef.current = true;
    setLeaving(true);
    timers.current.push(setTimeout(() => onDone?.(), FADE_MS));
  }, [onDone]);

  /* ---------- start: preload images, then play ---------- */
  useEffect(() => {
    let cancelled = false;
    document.documentElement.classList.add('tsg-splash-lock');
    document.documentElement.classList.remove('splash-pending');

    preload(LAYERS.map((l) => BASE + l.src)).then(() => {
      if (cancelled) return;
      setPlaying(true);
      if (reducedMotion) {
        timers.current.push(setTimeout(finish, REDUCED_EXIT_AT));
      } else {
        timers.current.push(setTimeout(() => burst(90), BURST_AT));
        timers.current.push(setTimeout(finish, EXIT_AT));
      }
    });

    return () => {
      cancelled = true;
      timers.current.forEach(clearTimeout);
      timers.current = [];
      cancelAnimationFrame(rafId.current);
      rafId.current = 0;
      document.documentElement.classList.remove('tsg-splash-lock');
    };
  }, [burst, finish, reducedMotion]);

  /* ---------- canvas size, tilt, keyboard ---------- */
  useEffect(() => {
    const c = canvasRef.current;
    const size = () => {
      if (!c) return;
      c.width = window.innerWidth;
      c.height = window.innerHeight;
    };
    const move = (px, py) => {
      const logo = logoRef.current;
      if (!logo) return;
      logo.style.setProperty('--px', px.toFixed(2));
      logo.style.setProperty('--py', py.toFixed(2));
    };
    const onPointer = (e) => move((e.clientX / window.innerWidth) * 2 - 1, (e.clientY / window.innerHeight) * 2 - 1);
    const onTilt = (e) => {
      if (e.gamma == null) return;
      move(Math.max(-1, Math.min(1, e.gamma / 30)), Math.max(-1, Math.min(1, (e.beta - 45) / 30)));
    };
    const onKey = (e) => {
      if (e.key === 'Escape' || e.key === 'Enter' || e.key === ' ') finish();
    };
    size();
    window.addEventListener('resize', size);
    window.addEventListener('pointermove', onPointer);
    window.addEventListener('deviceorientation', onTilt);
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('resize', size);
      window.removeEventListener('pointermove', onPointer);
      window.removeEventListener('deviceorientation', onTilt);
      window.removeEventListener('keydown', onKey);
    };
  }, [finish]);

  /* ---------- tap the kids to cheer ---------- */
  const cheer = () => {
    burst(50);
    const pieces = logoRef.current?.querySelectorAll('.tsg-splash__layer') ?? [];
    pieces.forEach((el, i) => {
      if (el.classList.contains('is-fade') || el.classList.contains('is-rise')) return;
      el.animate?.(
        [
          { transform: 'none' },
          { transform: `translateY(-14%) scale(1.06,.97) rotate(${i % 2 ? 6 : -6}deg)` },
          { transform: 'none' },
        ],
        { duration: 650, delay: i * 70, easing: 'ease-out' },
      );
    });
  };

  return (
    <div
      className={`tsg-splash${leaving ? ' is-leaving' : ''}`}
      role="dialog"
      aria-modal="true"
      aria-label="Times Scholars Gurukul"
      aria-busy={!leaving}
    >
      <div className="tsg-splash__blob tsg-splash__blob--1" />
      <div className="tsg-splash__blob tsg-splash__blob--2" />
      <div className="tsg-splash__blob tsg-splash__blob--3" />
      <div className="tsg-splash__blob tsg-splash__blob--4" />

      <div
        ref={logoRef}
        className={`tsg-splash__logo${playing ? ' is-playing' : ''}`}
        onClick={cheer}
        role="img"
        aria-label="Times Scholars Gurukul logo"
      >
        {LAYERS.map((l) => (
          <img
            key={l.src}
            className={`tsg-splash__layer is-${l.kind}`}
            style={{ left: `${l.left}%`, top: `${l.top}%`, width: `${l.width}%`, '--d': `${l.delay}s` }}
            src={BASE + l.src}
            alt=""
            draggable="false"
            decoding="async"
          />
        ))}
      </div>

      <canvas ref={canvasRef} className="tsg-splash__confetti" aria-hidden="true" />

      <button type="button" className="tsg-splash__skip" onClick={finish}>
        Skip
      </button>
    </div>
  );
}
