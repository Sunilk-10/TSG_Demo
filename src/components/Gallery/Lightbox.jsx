import { useCallback, useEffect, useRef, useState } from 'react';

/**
 * Full-screen photo viewer (same look as the original gallery lightbox).
 * items: [{ photo, caption, alt }], start: index to open at, onClose()
 */
export default function Lightbox({ items, start = 0, onClose }) {
  const [i, setI] = useState(start);
  const closeRef = useRef(null);
  const n = items.length;
  const step = useCallback((d) => setI((x) => (x + d + n) % n), [n]);
  const closeFn = useRef(onClose);
  closeFn.current = onClose;

  useEffect(() => {
    const lastFocus = document.activeElement;
    closeRef.current?.focus();
    document.body.classList.add('nav-locked');
    const onKey = (e) => {
      if (e.key === 'Escape') closeFn.current();
      else if (e.key === 'ArrowRight') step(1);
      else if (e.key === 'ArrowLeft') step(-1);
      else if (e.key === 'Tab') {
        const nodes = [...document.querySelectorAll('.lightbox button')];
        const first = nodes[0];
        const last = nodes[nodes.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.classList.remove('nav-locked');
      lastFocus?.focus?.();
    };
  }, [step]);

  const cur = items[i];
  if (!cur) return null;
  return (
    <div className="lightbox" role="dialog" aria-modal="true" aria-label={cur.caption || 'Photo'} onClick={onClose}>
      <div className="lightbox__inner" onClick={(e) => e.stopPropagation()}>
        <button ref={closeRef} type="button" className="lightbox__close" onClick={onClose} aria-label="Close preview">
          ×
        </button>
        {n > 1 && (
          <button type="button" className="lightbox__nav lightbox__nav--prev" onClick={() => step(-1)} aria-label="Previous photograph">
            ‹
          </button>
        )}
        <figure>
          <img src={cur.photo} alt={cur.alt || cur.caption || ''} />
          <figcaption>
            {cur.caption}
            <span>
              {i + 1} / {n}
            </span>
          </figcaption>
        </figure>
        {n > 1 && (
          <button type="button" className="lightbox__nav lightbox__nav--next" onClick={() => step(1)} aria-label="Next photograph">
            ›
          </button>
        )}
      </div>
    </div>
  );
}
