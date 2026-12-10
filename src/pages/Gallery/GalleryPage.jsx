import { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import PageBanner from '../../components/PageBanner/PageBanner.jsx';
import Gallery from '../../components/Gallery/Gallery.jsx';
import Lightbox from '../../components/Gallery/Lightbox.jsx';
import FramedSlider from '../../components/LifeAtTsg/FramedSlider.jsx';
import { isVideoUrl } from '../../components/LifeAtTsg/LifeAtTsg.jsx';
import CtaBand from '../../components/CtaBand/CtaBand.jsx';
import useSeo from '../../hooks/useSeo.js';
import { useContent, useImg } from '../../content/ContentContext.jsx';
import '../../components/LifeAtTsg/GalleryPage.css';

export default function GalleryPage() {
  const { gallery, life } = useContent();
  const img = useImg();
  const GALLERY_CATEGORIES = gallery.categories;
  const GALLERY_ITEMS = gallery.items;
  const [params, setParams] = useSearchParams();
  const requested = params.get('category');
  const category = GALLERY_CATEGORIES.some((c) => c.id === requested) ? requested : 'all';
  const label = GALLERY_CATEGORIES.find((c) => c.id === category)?.label;
  const [viewer, setViewer] = useState(null); // { items, start }

  useSeo({
    title: label ? `${label} — Gallery` : 'Gallery',
    description: 'Photographs of campus life, academics, sports, cultural events and boarding at Times Scholars Gurukul.',
  });

  // photos grouped by category, in gallery order
  const groups = useMemo(
    () =>
      GALLERY_CATEGORIES.map((c) => ({
        ...c,
        items: GALLERY_ITEMS.filter((g) => g.category === c.id && g.src && !isVideoUrl(g.src)).map((g) => ({
          key: g.id,
          photo: g.src,
          caption: g.caption || '',
          alt: g.alt || g.caption || '',
        })),
      })),
    [GALLERY_CATEGORIES, GALLERY_ITEMS],
  );

  const framed = life?.galleryDesign !== false;
  const hasPhotos = GALLERY_ITEMS.some((i) => i.src);
  const shownGroups = category === 'all' ? groups.filter((g) => g.items.length) : groups.filter((g) => g.id === category);

  const onChange = (id) => {
    if (id === 'all') setParams({}, { replace: true });
    else setParams({ category: id }, { replace: true });
  };

  return (
    <>
      <PageBanner
        eyebrow="Gallery"
        title="Moments from school life"
        lead="Campus, classrooms, sport, culture and the boarding community."
        image={img('gallery')}
        crumbs={label ? [{ label: 'Gallery', to: '/gallery' }, { label }] : [{ label: 'Gallery' }]}
      />

      {framed ? (
        <div className="gallery-life">
          <nav className="gallery-life__tabs" aria-label="Gallery categories">
            {[{ id: 'all', label: 'All' }, ...GALLERY_CATEGORIES].map((c) => (
              <Link
                key={c.id}
                to={c.id === 'all' ? '/gallery' : `/gallery?category=${c.id}`}
                replace
                className={`gallery-life__tab${category === c.id ? ' is-on' : ''}`}
                aria-current={category === c.id ? 'page' : undefined}
              >
                {c.label}
              </Link>
            ))}
          </nav>

          {!hasPhotos && <p className="note gallery-life__note">Approved TSG photographs will appear here once they are added in the admin panel.</p>}

          {shownGroups.map((g, gi) =>
            g.items.length ? (
              <FramedSlider
                key={g.id}
                id={`gallery-${g.id}`}
                title={g.label}
                subtitle={life?.subtitle}
                items={g.items}
                settings={life}
                size={category === 'all' ? 'md' : 'lg'}
                tone={gi % 2 ? 'soft' : 'white'}
                onOpen={(start) => setViewer({ items: g.items, start })}
              />
            ) : (
              <section key={g.id} className="life life--lg">
                <div className="wrap life__head">
                  <h2 className="life__title">{g.label}</h2>
                  {life?.subtitle && <p className="life__subtitle">{life.subtitle}</p>}
                </div>
                <p className="empty-state gallery-life__note">No photographs in this category yet.</p>
              </section>
            ),
          )}
        </div>
      ) : (
        <section className="section">
          <div className="wrap">
            {!hasPhotos && (
              <p className="note">Approved TSG photographs will appear here. Placeholders show the layout until the school supplies images.</p>
            )}
            <Gallery items={GALLERY_ITEMS} categories={GALLERY_CATEGORIES} category={category} onCategoryChange={onChange} />
          </div>
        </section>
      )}

      {viewer && <Lightbox items={viewer.items} start={viewer.start} onClose={() => setViewer(null)} />}
      <CtaBand />
    </>
  );
}
