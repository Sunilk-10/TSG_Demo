import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import MediaFrame from '../MediaFrame/MediaFrame.jsx';

/**
 * Filterable gallery with a keyboard-accessible full-screen lightbox.
 * Props: items [{id, category, src, alt, caption}], categories [{id,label}], category, onCategoryChange, limit, showFilters
 */
export default function Gallery({ items, categories, category = 'all', onCategoryChange, limit, showFilters = true }) {
  const [active, setActive] = useState(null); // index within `visible`
  const closeRef = useRef(null);
  const lastFocus = useRef(null);

  const visible = useMemo(() => {
    const filtered = category === 'all' ? items : items.filter((i) => i.category === category);
    return limit ? filtered.slice(0, limit) : filtered;
  }, [items, category, limit]);

  const open = (i, e) => {
    lastFocus.current = e?.currentTarget || null;
    setActive(i);
  };
  const close = useCallback(() => {
    setActive(null);
    lastFocus.current?.focus();
  }, []);
  const step = useCallback((d) => setActive((i) => (i + d + visible.length) % visible.length), [visible.length]);

  useEffect(() => {
    if (active === null) return undefined;
    closeRef.current?.focus();
    document.body.classList.add('nav-locked');
    const onKey = (e) => {
      if (e.key === 'Escape') close();
      else if (e.key === 'ArrowRight') step(1);
      else if (e.key === 'ArrowLeft') step(-1);
      else if (e.key === 'Tab') {
        // simple focus trap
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
    };
  }, [active, close, step]);

  const current = active !== null ? visible[active] : null;
  const catLabel = (id) => categories.find((c) => c.id === id)?.label || '';

  return (
    <div className="gallery">
      {showFilters && (
        <div className="gallery__filters" role="group" aria-label="Filter photographs by category">
          {[{ id: 'all', label: 'All' }, ...categories].map((c) => (
            <button
              key={c.id}
              type="button"
              className="chip"
              aria-pressed={category === c.id}
              onClick={() => onCategoryChange?.(c.id)}
            >
              {c.label}
            </button>
          ))}
        </div>
      )}

      {visible.length === 0 ? (
        <p className="empty-state">No photographs in this category yet.</p>
      ) : (
        <ul className="gallery__grid">
          {visible.map((item, i) => (
            <li key={item.id} className={`gallery__item ${i % 5 === 0 ? 'gallery__item--wide' : ''}`}>
              <button type="button" className="gallery__open" onClick={(e) => open(i, e)} aria-label={`Open ${item.caption}`}>
                <MediaFrame src={item.src} alt={item.alt} label={item.caption} ratio="auto" className="gallery__frame" />
                <span className="gallery__caption">
                  <small>{catLabel(item.category)}</small>
                  {item.caption}
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}

      {current && (
        <div className="lightbox" role="dialog" aria-modal="true" aria-label={current.caption} onClick={close}>
          <div className="lightbox__inner" onClick={(e) => e.stopPropagation()}>
            <button ref={closeRef} type="button" className="lightbox__close" onClick={close} aria-label="Close preview">
              ×
            </button>
            <button type="button" className="lightbox__nav lightbox__nav--prev" onClick={() => step(-1)} aria-label="Previous photograph">
              ‹
            </button>
            <figure>
              {current.src ? (
                <img src={current.src} alt={current.alt} />
              ) : (
                <MediaFrame label={current.caption} ratio="3 / 2" className="lightbox__placeholder" />
              )}
              <figcaption>
                {current.caption}
                <span>
                  {active + 1} / {visible.length}
                </span>
              </figcaption>
            </figure>
            <button type="button" className="lightbox__nav lightbox__nav--next" onClick={() => step(1)} aria-label="Next photograph">
              ›
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
