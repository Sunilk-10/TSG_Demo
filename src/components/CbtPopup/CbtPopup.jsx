import { useEffect, useRef, useState } from 'react';
import { useContent } from '../../content/ContentContext.jsx';
import { CBT_POPUP_DEFAULTS } from '../../data/cbtPopup.js';
import './CbtPopup.css';

/*
 * Admission-test pop-up on the home page (Admin › "Online Entrance Test (CBT)" › Home page pop-up).
 * Shown only while the CBT is OPEN and a portal URL is set — switching the CBT to CLOSED removes it.
 * Clicking a banner opens the CBT registration portal (the "Online Entrance Test" link) in a new tab.
 */

const SEEN_KEY = 'tsg-cbt-popup-seen';

/** Wait until the opening animation (splash) has finished. */
function afterSplash(cb) {
  const html = document.documentElement;
  const busy = () => html.classList.contains('tsg-splash-lock') || html.classList.contains('splash-pending');
  if (!busy()) {
    cb();
    return () => {};
  }
  const mo = new MutationObserver(() => {
    if (!busy()) {
      mo.disconnect();
      cb();
    }
  });
  mo.observe(html, { attributes: true, attributeFilter: ['class'] });
  return () => mo.disconnect();
}

export default function CbtPopup() {
  const { school, cbtPopup } = useContent();
  const p = { ...CBT_POPUP_DEFAULTS, ...(cbtPopup || {}) };
  const url = school?.cbtPortalUrl;
  const active = p.enabled !== false && school?.cbtEnabled !== false && Boolean(url) && Boolean(p.landscape || p.portrait);
  // a new pair of images counts as a new pop-up, so visitors see it even if they closed the old one
  const version = `${p.landscape}|${p.portrait}`;

  const [open, setOpen] = useState(false);
  const closeRef = useRef(null);

  useEffect(() => {
    if (!active) return undefined;
    try {
      if (p.frequency !== 'always' && sessionStorage.getItem(SEEN_KEY) === version) return undefined;
    } catch {
      /* storage blocked */
    }
    let t = 0;
    const stop = afterSplash(() => {
      t = setTimeout(() => setOpen(true), Math.max(0, Number(p.delay) || 0) * 1000);
    });
    return () => {
      stop();
      clearTimeout(t);
    };
  }, [active, version, p.frequency, p.delay]);

  const close = () => {
    setOpen(false);
    try {
      sessionStorage.setItem(SEEN_KEY, version);
    } catch {
      /* storage blocked */
    }
  };

  useEffect(() => {
    if (!open) return undefined;
    const prev = document.activeElement;
    closeRef.current?.focus();
    document.documentElement.classList.add('cbt-popup-open');
    const onKey = (e) => {
      if (e.key === 'Escape') close();
    };
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('keydown', onKey);
      document.documentElement.classList.remove('cbt-popup-open');
      prev?.focus?.();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  if (!active || !open) return null;

  const banners = [
    p.portrait && { key: 'portrait', src: p.portrait },
    p.landscape && { key: 'landscape', src: p.landscape },
  ].filter(Boolean);

  const scale = Math.min(100, Math.max(30, Number(p.size) || CBT_POPUP_DEFAULTS.size)) / 100;
  return (
    <div className="cbt-popup" style={{ '--cbt-scale': scale }} role="dialog" aria-modal="true" aria-label="TSG Admission cum Scholarship Test" onClick={close}>
      <div className={`cbt-popup__inner${banners.length > 1 ? ' has-two' : ''}`} onClick={(e) => e.stopPropagation()}>
        {banners.map((b, i) => (
          <a
            key={b.key}
            href={url}
            target="_blank"
            rel="noopener noreferrer"
            className={`cbt-popup__banner cbt-popup__banner--${b.key}`}
            onClick={close}
            aria-label="Register for the TSG Admission cum Scholarship Test — opens the online entrance test portal in a new tab"
            tabIndex={i === 0 ? 0 : -1}
          >
            <img src={b.src} alt={i === 0 ? p.alt : ''} decoding="async" />
          </a>
        ))}
        <button ref={closeRef} type="button" className="cbt-popup__close" onClick={close} aria-label="Close">
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M6 6l12 12M18 6L6 18" />
          </svg>
        </button>
      </div>
    </div>
  );
}
