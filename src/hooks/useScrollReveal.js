import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';

// Elements that fade and rise into view while scrolling.
const SELECTORS = [
  '.quick-links > a',
  '.section-head',
  '.split > *',
  '.link-card',
  '.stage-list > li',
  '.feature-list > li',
  '.feature-band__card',
  '.leader-feature__media',
  '.leader-feature__body',
  '.leader-grid > .leader-card',
  '.leader-more',
  '.gallery__item',
  '.alt-row',
  '.facts__item',
  '.pending-card',
  '.related-list > li',
  '.card-grid > .info-card',
  '.steps > li',
  '.cta-band__inner',
  '.cbt-card',
  '.table-wrap',
  '.faq',
  '.fee-stat',
  '.fee-table-wrap',
  '.fee-two-col > *',
  '.fee-terms > li',
  '.contact-quick__item',
  '.contact-list > li',
  '.contact-map',
  '.job-list > li',
  '.apply-grid > *',
].join(',');

const MAX_STAGGER = 5; // siblings after the 6th appear together
const STAGGER_MS = 90;

/**
 * Scroll-reveal for the public site. Adds `.reveal` to matching elements and `.is-visible`
 * as they enter the viewport. Classes are removed after the animation so hover effects keep
 * their own transitions. Does nothing for visitors who prefer reduced motion, and content is
 * never hidden if JavaScript or IntersectionObserver is unavailable.
 */
export default function useScrollReveal() {
  const { pathname } = useLocation();

  useEffect(() => {
    const root = document.getElementById('main');
    if (!root || !('IntersectionObserver' in window)) return undefined;
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return undefined;

    const finish = (el) => {
      el.classList.remove('reveal', 'is-visible');
      el.style.removeProperty('--reveal-delay');
      el.dataset.revealed = 'done';
    };

    const io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          const el = entry.target;
          io.unobserve(el);
          el.classList.add('is-visible');
          const done = (e) => {
            if (e.target !== el || e.propertyName !== 'opacity') return;
            el.removeEventListener('transitionend', done);
            finish(el);
          };
          el.addEventListener('transitionend', done);
          // Safety net in case transitionend never fires
          setTimeout(() => finish(el), 2000);
        }
      },
      { rootMargin: '0px 0px -8% 0px', threshold: 0 },
    );

    const prepare = () => {
      root.querySelectorAll(SELECTORS).forEach((el) => {
        // 'done' = already shown. 'pending' = tagged by an earlier run (e.g. React re-running effects) — observe again.
        if (el.dataset.revealed === 'done') return;
        if (el.dataset.revealed === 'pending') {
          io.observe(el);
          return;
        }
        // Already scrolled past (e.g. arriving via a #link) — show without animating
        if (el.getBoundingClientRect().bottom < 0) {
          el.dataset.revealed = 'done';
          return;
        }
        el.dataset.revealed = 'pending';
        const siblings = el.parentElement ? [...el.parentElement.children].filter((c) => c.matches(SELECTORS)) : [];
        const i = Math.max(0, siblings.indexOf(el));
        el.style.setProperty('--reveal-delay', `${Math.min(i, MAX_STAGGER) * STAGGER_MS}ms`);
        el.classList.add('reveal');
        io.observe(el);
      });
    };

    prepare();
    // Pick up content that renders later (live content load, gallery filters, campus tabs…)
    const mo = new MutationObserver(prepare);
    mo.observe(root, { childList: true, subtree: true });

    return () => {
      io.disconnect();
      mo.disconnect();
    };
  }, [pathname]);
}
