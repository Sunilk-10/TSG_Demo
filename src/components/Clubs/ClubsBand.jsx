import { Link } from 'react-router-dom';
import { useContent, useImg, childPath } from '../../content/ContentContext.jsx';
import { ClubCard, useReveal } from '../../pages/Clubs/ClubsOverview.jsx';
import '../../pages/Clubs/Clubs.css';

/**
 * Home page band for TSG Student Clubs.
 * Switched on/off and worded in Admin › Pages › TSG Student Clubs › Overview.
 */
export default function ClubsBand() {
  const { sections } = useContent();
  const img = useImg();
  const section = sections.find((s) => s.id === 'clubs');
  const clubs = (section?.children || []).filter((c) => c.show !== false);
  const ref = useReveal([clubs.length]);
  if (!section || section.showOnHome === false || !clubs.length) return null;
  const featured = clubs.slice(0, 4);

  return (
    <section className="section clubs-band" ref={ref}>
      <div className="wrap">
        <div className="section-head">
          <div>
            <p className="eyebrow">{section.homeEyebrow || section.title}</p>
            <h2>{section.homeTitle || section.tagline}</h2>
            {section.homeText && <p className="section-head__text">{section.homeText}</p>}
          </div>
          <Link to={section.path} className="text-link">
            See all {clubs.length} clubs <span aria-hidden="true">→</span>
          </Link>
        </div>
        <div className="clubs-band__grid">
          {featured.map((c, i) => (
            <ClubCard key={c.slug} section={section} club={c} img={img} index={i} compact />
          ))}
        </div>
        {clubs.length > featured.length && (
          <ul className="clubs-band__tags" aria-label="More clubs">
            {clubs.slice(featured.length).map((c) => (
              <li key={c.slug}>
                <Link to={childPath(section, c)} style={{ '--club': c.color }}>
                  <span aria-hidden="true">{c.icon}</span> {c.title}
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}
