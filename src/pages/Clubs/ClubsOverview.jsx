import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import PageBanner from '../../components/PageBanner/PageBanner.jsx';
import PagePhotos from '../../components/PagePhotos/PagePhotos.jsx';
import CtaBand from '../../components/CtaBand/CtaBand.jsx';
import useSeo from '../../hooks/useSeo.js';
import { useImg, childPath } from '../../content/ContentContext.jsx';
import './Clubs.css';

const firstPhoto = (p) => (p?.photos || []).find((x) => x.photo && x.show !== false)?.photo || '';

/** Fade-and-rise cards as they scroll into view (respects reduced motion). */
export function useReveal(deps = []) {
  const ref = useRef(null);
  useEffect(() => {
    const root = ref.current;
    if (!root) return undefined;
    const els = [...root.querySelectorAll('[data-reveal]')];
    if (!('IntersectionObserver' in window) || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      els.forEach((el) => el.classList.add('is-in'));
      return undefined;
    }
    const io = new IntersectionObserver(
      (entries) =>
        entries.forEach((e) => {
          if (e.isIntersecting) {
            e.target.classList.add('is-in');
            io.unobserve(e.target);
          }
        }),
      { threshold: 0.12, rootMargin: '0px 0px -40px 0px' },
    );
    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
  return ref;
}

/** One club card — used on the clubs page and on the home page. */
export function ClubCard({ section, club, img, index = 0, compact = false }) {
  const photo = firstPhoto(club) || img(club.image);
  return (
    <Link
      to={childPath(section, club)}
      className={`club-card ${compact ? 'club-card--compact' : ''} ${photo ? 'has-photo' : ''}`}
      style={{ '--club': club.color || '#244b39', '--i': index }}
      data-reveal
    >
      <span className="club-card__media" aria-hidden="true">
        {photo ? <img src={photo} alt="" loading="lazy" /> : <span className="club-card__pattern" />}
      </span>
      <span className="club-card__icon" aria-hidden="true">
        {club.icon || '★'}
      </span>
      <span className="club-card__body">
        {club.group && <span className="club-card__group">{club.group}</span>}
        <strong className="club-card__title">{club.title}</strong>
        {!compact && <span className="club-card__text">{club.summary}</span>}
        <span className="club-card__more">
          Explore <span aria-hidden="true">→</span>
        </span>
      </span>
    </Link>
  );
}

export default function ClubsOverview({ section }) {
  useSeo({ title: section.title, description: section.description });
  const img = useImg();
  const clubs = (section.children || []).filter((c) => c.show !== false);
  const groups = useMemo(() => [...new Set(clubs.map((c) => c.group).filter(Boolean))], [clubs]);
  const [group, setGroup] = useState('all');
  const shown = group === 'all' ? clubs : clubs.filter((c) => c.group === group);
  const gridRef = useReveal([group, shown.length]);
  const introRef = useReveal([]);

  return (
    <>
      <PageBanner
        eyebrow={section.eyebrow}
        title={section.title}
        lead={section.tagline}
        image={firstPhoto(section) || img(section.image)}
        crumbs={[{ label: section.title }]}
      />

      {/* Introduction with live counts */}
      <section className="section clubs-intro" ref={introRef}>
        <div className="wrap clubs-intro__grid">
          <div data-reveal>
            <p className="eyebrow">{section.eyebrow || 'Student clubs'}</p>
            <h2>{section.tagline}</h2>
            <p className="lead">{section.intro}</p>
            {section.note && <p className="note">{section.note}</p>}
          </div>
          <ul className="clubs-stats" data-reveal>
            <li>
              <strong>{clubs.length}</strong>
              <span>Clubs</span>
            </li>
            <li>
              <strong>{groups.length}</strong>
              <span>Club groups</span>
            </li>
            <li>
              <strong>1</strong>
              <span>Passion to find</span>
            </li>
          </ul>
        </div>
      </section>

      {/* All clubs, filterable by group */}
      <section className="section section--soft clubs-list" id="clubs">
        <div className="wrap">
          <div className="section-head">
            <div>
              <p className="eyebrow">Explore the clubs</p>
              <h2>Choose your club</h2>
            </div>
          </div>
          {groups.length > 1 && (
            <div className="clubs-filter" role="tablist" aria-label="Club groups">
              {['all', ...groups].map((g) => (
                <button key={g} type="button" role="tab" aria-selected={group === g} className={group === g ? 'is-on' : ''} onClick={() => setGroup(g)}>
                  {g === 'all' ? `All clubs (${clubs.length})` : g}
                </button>
              ))}
            </div>
          )}
          <div className="clubs-grid" ref={gridRef} key={group}>
            {shown.map((c, i) => (
              <ClubCard key={c.slug} section={section} club={c} img={img} index={i} />
            ))}
          </div>
        </div>
      </section>

      {/* Photos added in Admin › Pages › TSG Student Clubs › Photos on this page */}
      <PagePhotos id="photos-clubs" page={section} fallbackTitle="Club life at TSG" tone="white" />

      <CtaBand
        title={section.ctaTitle || 'Have an idea for a new club?'}
        text={section.ctaText}
        primary={{ label: 'Contact the school', to: '/contact' }}
      />
    </>
  );
}
