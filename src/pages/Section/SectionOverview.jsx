import PageBanner from '../../components/PageBanner/PageBanner.jsx';
import LinkCard from '../../components/Cards/LinkCard.jsx';
import CtaBand from '../../components/CtaBand/CtaBand.jsx';
import MediaFrame from '../../components/MediaFrame/MediaFrame.jsx';
import PagePhotos from '../../components/PagePhotos/PagePhotos.jsx';
import useSeo from '../../hooks/useSeo.js';
import { useImg, childPath } from '../../content/ContentContext.jsx';

export default function SectionOverview({ section }) {
  useSeo({ title: section.title, description: section.description });
  const img = useImg();
  const shownPages = section.children.filter((c) => c.show !== false);
  // the first photo in Admin › Pages › "Photos on this page" is used as the banner at the top
  const bannerPhoto = (section.photos || []).find((x) => x.photo && x.show !== false)?.photo || '';

  return (
    <>
      <PageBanner
        eyebrow={section.eyebrow}
        title={section.title}
        lead={section.tagline}
        image={bannerPhoto || img(section.image)}
        crumbs={[{ label: section.title }]}
      />

      <section className="section">
        <div className="wrap split split--intro">
          <div className="split__copy">
            <p className="eyebrow">Overview</p>
            <h2>{section.tagline}</h2>
            <p className="lead">{section.intro}</p>
            {section.note && <p className="note">{section.note}</p>}
          </div>
          <MediaFrame src={img(section.image)} label={section.title} ratio="4 / 3" className="split__media" />
        </div>
      </section>

      {/* Photos added in Admin › Pages › "Photos on this page" */}
      <PagePhotos id={`photos-${section.id}`} page={section} tone="white" />

      <section className="section section--soft">
        <div className="wrap">
          <div className="section-head">
            <div>
              <p className="eyebrow">Explore {section.title}</p>
              <h2>In this section</h2>
            </div>
          </div>
          <div className={`card-grid ${shownPages.length > 4 ? 'card-grid--3' : 'card-grid--' + shownPages.length}`}>
            {shownPages.map((c) => (
              <LinkCard
                key={c.slug}
                to={childPath(section, c)}
                title={c.title}
                text={c.summary}
                image={img(c.image)}
                meta={c.facts?.[0]?.[0] === 'Classes' ? `Classes ${c.facts[0][1]}` : undefined}
              />
            ))}
          </div>
        </div>
      </section>

      <CtaBand />
    </>
  );
}
