import PageBanner from '../../components/PageBanner/PageBanner.jsx';
import LinkCard from '../../components/Cards/LinkCard.jsx';
import CtaBand from '../../components/CtaBand/CtaBand.jsx';
import MediaFrame from '../../components/MediaFrame/MediaFrame.jsx';
import useSeo from '../../hooks/useSeo.js';
import { useImg, childPath } from '../../content/ContentContext.jsx';

export default function SectionOverview({ section }) {
  useSeo({ title: section.title, description: section.description });
  const img = useImg();

  return (
    <>
      <PageBanner
        eyebrow={section.eyebrow}
        title={section.title}
        lead={section.tagline}
        image={img(section.image)}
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

      <section className="section section--soft">
        <div className="wrap">
          <div className="section-head">
            <div>
              <p className="eyebrow">Explore {section.title}</p>
              <h2>In this section</h2>
            </div>
          </div>
          <div className={`card-grid ${section.children.length > 4 ? 'card-grid--3' : 'card-grid--' + section.children.length}`}>
            {section.children.map((c) => (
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
