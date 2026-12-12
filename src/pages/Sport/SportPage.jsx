import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import PageBanner from '../../components/PageBanner/PageBanner.jsx';
import CtaBand from '../../components/CtaBand/CtaBand.jsx';
import Lightbox from '../../components/Gallery/Lightbox.jsx';
import FramedSlider from '../../components/LifeAtTsg/FramedSlider.jsx';
import { isVideoUrl } from '../../components/LifeAtTsg/LifeAtTsg.jsx';
import NotFound from '../NotFound/NotFound.jsx';
import useSeo from '../../hooks/useSeo.js';
import { useContent, useImg, childPath } from '../../content/ContentContext.jsx';
import { sportSlug } from '../../data/sports.js';
import { SITE_URL } from '../../data/site.js';
import './SportPage.css';

/** Adds/updates one JSON-LD block for this page (breadcrumbs + page info for search engines). */
function useJsonLd(id, data) {
  const json = JSON.stringify(data);
  useEffect(() => {
    let el = document.getElementById(id);
    if (!el) {
      el = document.createElement('script');
      el.type = 'application/ld+json';
      el.id = id;
      document.head.appendChild(el);
    }
    el.textContent = json;
    return () => el.remove();
  }, [id, json]);
}

function useOgImage(src) {
  useEffect(() => {
    if (!src) return undefined;
    const abs = /^https?:/i.test(src) ? src : `${SITE_URL}${src.startsWith('/') ? '' : '/'}${src}`;
    let el = document.head.querySelector('meta[property="og:image"]');
    const prev = el?.getAttribute('content');
    if (!el) {
      el = document.createElement('meta');
      el.setAttribute('property', 'og:image');
      document.head.appendChild(el);
    }
    el.setAttribute('content', abs);
    return () => {
      if (prev) el.setAttribute('content', prev);
    };
  }, [src]);
}

/** One sport: /co-academics/sports/<slug>  (Admin › Sports pages) */
export default function SportPage({ section, page }) {
  const { sportSlug: slug } = useParams();
  const { sports, gallery, life } = useContent();
  const img = useImg();
  const [viewer, setViewer] = useState(null);

  const list = (sports?.items || []).filter((s) => s.show !== false);
  const sport = list.find((s) => sportSlug(s.slug || s.name) === slug);
  const base = childPath(section, page);

  // photos: the sport's own photos, otherwise gallery photos whose caption / alt text mentions the sport
  const photos = useMemo(() => {
    if (!sport) return [];
    const own = (sport.photos || []).filter((p) => p.photo && p.show !== false);
    if (own.length) return own.map((p, i) => ({ key: p.id || `p${i}`, photo: p.photo, caption: p.caption || '', alt: p.caption || sport.name }));
    const word = sport.name.toLowerCase();
    return (gallery?.items || [])
      .filter((g) => g.src && !isVideoUrl(g.src) && `${g.caption || ''} ${g.alt || ''}`.toLowerCase().includes(word))
      .map((g) => ({ key: g.id, photo: g.src, caption: g.caption || '', alt: g.alt || g.caption || sport.name }));
  }, [sport, gallery]);

  const title = sport ? sport.metaTitle || `${sport.name} — Sports at TSG` : 'Sport not found';
  const description = sport ? sport.metaDescription || sport.tagline || sport.intro : '';
  useSeo({ title, description });
  useOgImage(photos[0]?.photo || (sport ? img(page.image) : ''));

  const url = sport ? `${SITE_URL}${base}/${slug}` : '';
  useJsonLd('ld-sport', sport
    ? {
        '@context': 'https://schema.org',
        '@graph': [
          {
            '@type': 'BreadcrumbList',
            itemListElement: [
              { '@type': 'ListItem', position: 1, name: 'Home', item: `${SITE_URL}/` },
              { '@type': 'ListItem', position: 2, name: section.title, item: `${SITE_URL}${section.path}` },
              { '@type': 'ListItem', position: 3, name: page.title, item: `${SITE_URL}${base}` },
              { '@type': 'ListItem', position: 4, name: sport.name, item: url },
            ],
          },
          {
            '@type': 'WebPage',
            name: `${sport.name} at Times Scholars Gurukul`,
            url,
            description,
            ...(photos[0] ? { primaryImageOfPage: /^https?:/i.test(photos[0].photo) ? photos[0].photo : `${SITE_URL}${photos[0].photo}` } : {}),
            about: { '@type': 'Thing', name: sport.name },
            isPartOf: { '@type': 'WebSite', name: 'Times Scholars Gurukul', url: SITE_URL },
            provider: { '@type': 'School', name: 'Times Scholars Gurukul', url: SITE_URL },
          },
        ],
      }
    : {});

  if (!sport) return <NotFound />;

  const others = list.filter((s) => s !== sport);
  const blocks = (sport.blocks || []).filter((b) => b.heading || b.text);

  return (
    <>
      <PageBanner
        eyebrow={page.title}
        title={sport.name}
        lead={sport.tagline}
        image={photos[0]?.photo || img(page.image)}
        crumbs={[
          { label: section.title, to: section.path },
          { label: page.title, to: base },
          { label: sport.name },
        ]}
      />

      <section className="section sport">
        <div className="wrap sport__grid">
          <div className="sport__main">
            <p className="eyebrow">{sport.name} at TSG</p>
            {sport.intro && <p className="sport__lead">{sport.intro}</p>}

            {(sport.highlights || []).length > 0 && (
              <>
                <h2 className="sport__label">What students gain</h2>
                <ul className="sport__chips">
                  {sport.highlights.map((h) => (
                    <li key={h}>{h}</li>
                  ))}
                </ul>
              </>
            )}
          </div>

          <aside className="sport__aside" aria-label="Other sports">
            <h2 className="sport__label">Explore other sports</h2>
            <ul className="sport__others">
              {others.map((s) => (
                <li key={s.slug || s.name}>
                  <Link to={`${base}/${sportSlug(s.slug || s.name)}`}>
                    {s.name} <span aria-hidden="true">→</span>
                  </Link>
                </li>
              ))}
              <li>
                <Link to={base} className="sport__all">
                  All sports at TSG
                </Link>
              </li>
            </ul>
          </aside>
        </div>

        {blocks.length > 0 && (
          <div className="wrap">
            <div className="sport__blocks">
              {blocks.map((b, i) => (
                <article key={i} className={`sport__block${b.pending ? ' is-pending' : ''}`}>
                  <span className="sport__num" aria-hidden="true">
                    {String(i + 1).padStart(2, '0')}
                  </span>
                  <h3>{b.heading}</h3>
                  <p>{b.text}</p>
                  {b.pending && <span className="sport__tbc">Details to be confirmed</span>}
                </article>
              ))}
            </div>
          </div>
        )}
      </section>

      {photos.length > 0 && (
        <FramedSlider
          id="sport-photos"
          title={sport.photosTitle || `${sport.name} at TSG`}
          subtitle={life?.subtitle}
          items={photos}
          settings={life}
          tone="soft"
          onOpen={(start) => setViewer({ items: photos, start })}
        />
      )}

      {viewer && <Lightbox items={viewer.items} start={viewer.start} onClose={() => setViewer(null)} />}
      <CtaBand />
    </>
  );
}
