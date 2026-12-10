import { Link } from 'react-router-dom';
import PageBanner from '../../components/PageBanner/PageBanner.jsx';
import MediaFrame from '../../components/MediaFrame/MediaFrame.jsx';
import Pending from '../../components/Pending/Pending.jsx';
import CtaBand from '../../components/CtaBand/CtaBand.jsx';
import useSeo from '../../hooks/useSeo.js';
import { useContent, useImg, childPath } from '../../content/ContentContext.jsx';
import { findSport, sportSlug } from '../../data/sports.js';
import '../Sport/SportPage.css';

export default function SubPage({ section, page }) {
  useSeo({ title: `${page.title} — ${section.title}`, description: page.description || page.summary });

  const img = useImg();
  const { sports } = useContent();
  const blocks = page.blocks || [];
  const verified = blocks.filter((b) => !b.pending);
  const pending = blocks.filter((b) => b.pending);
  const siblings = section.children.filter((c) => c.slug !== page.slug);
  const isAcademic = section.id === 'academics';

  // On the Sports page every chip opens that sport's own page (Admin › Sports pages).
  // Sports switched on in Admin › Sports pages but missing from the highlights list are added at the end.
  const isSports = page.slug === 'sports';
  const chips = (page.highlights || []).map((h) => ({ label: h, sport: isSports ? findSport(sports, h) : null }));
  if (isSports) {
    const listed = new Set(chips.filter((c) => c.sport).map((c) => c.sport));
    (sports?.items || []).filter((s) => s.show !== false && !listed.has(s)).forEach((s) => chips.push({ label: s.name, sport: s }));
  }
  const sportUrl = (s) => `${childPath(section, page)}/${sportSlug(s.slug || s.name)}`;

  return (
    <>
      <PageBanner
        eyebrow={section.title}
        title={page.title}
        lead={page.summary}
        image={img(page.image)}
        crumbs={[{ label: section.title, to: section.path }, { label: page.title }]}
      />

      {/* Introduction */}
      <section className="section">
        <div className="wrap split split--intro">
          <div className="split__copy">
            <p className="eyebrow">{isAcademic ? 'Programme introduction' : 'Introduction'}</p>
            <h2>{page.summary}</h2>
            <p className="lead">{page.intro}</p>
            {chips.length > 0 && (
              <>
                <h3 className="mini-heading">{isAcademic ? 'Learning objectives' : isSports ? 'Explore our sports' : 'Highlights'}</h3>
                <ul className="pill-list">
                  {chips.map((c) => (
                    <li key={c.label} className={c.sport ? 'pill-list__link' : undefined}>
                      {c.sport ? (
                        <Link to={sportUrl(c.sport)} className="chip-link" title={`${c.sport.name} at TSG`}>
                          {c.label} <span aria-hidden="true">→</span>
                        </Link>
                      ) : (
                        c.label
                      )}
                    </li>
                  ))}
                </ul>
              </>
            )}
          </div>
          <MediaFrame src={img(page.image)} label={page.title} ratio="4 / 5" className="split__media" eager />
        </div>
      </section>

      {/* Key facts */}
      {page.facts?.length > 0 && (
        <section className="section section--tight section--soft">
          <div className="wrap">
            <dl className="facts">
              {page.facts.map(([k, v]) => (
                <div key={k} className="facts__item">
                  <dt>{k}</dt>
                  <dd>{v}</dd>
                </div>
              ))}
            </dl>
            {isAcademic && section.note && <p className="note">{section.note}</p>}
          </div>
        </section>
      )}

      {/* Verified content — alternating image & text */}
      {verified.length > 0 && (
        <section className="section">
          <div className="wrap">
            {verified.map((b, i) => (
              <article key={b.heading} className={`alt-row ${i % 2 ? 'alt-row--reverse' : ''}`}>
                <MediaFrame src={b.imageUrl || img(b.image)} label={`${page.title} — ${b.heading}`} ratio="3 / 2" />
                <div className="alt-row__copy">
                  <span className="alt-row__num">{String(i + 1).padStart(2, '0')}</span>
                  <h2>{b.heading}</h2>
                  <p>{b.text}</p>
                </div>
              </article>
            ))}
          </div>
        </section>
      )}

      {/* Information awaiting confirmation */}
      {pending.length > 0 && (
        <section className="section section--soft section--tight">
          <div className="wrap">
            <div className="section-head">
              <div>
                <p className="eyebrow">Coming soon</p>
                <h2>More information on the way</h2>
              </div>
            </div>
            <div className="pending-grid">
              {pending.map((b) => (
                <article key={b.heading} className="pending-card">
                  <Pending />
                  <h3>{b.heading}</h3>
                  <p>{b.text}</p>
                </article>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Related pages */}
      <section className="section section--tight">
        <div className="wrap">
          <div className="section-head">
            <div>
              <p className="eyebrow">Related pages</p>
              <h2>More in {section.title}</h2>
            </div>
            <Link to={section.path} className="text-link">
              {section.title} overview <span aria-hidden="true">→</span>
            </Link>
          </div>
          <ul className="related-list">
            {siblings.map((s) => (
              <li key={s.slug}>
                <Link to={childPath(section, s)}>
                  <strong>{s.title}</strong>
                  <span>{s.summary}</span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <CtaBand
        title={isAcademic ? `Interested in ${page.title}?` : 'Begin your journey with TSG'}
        primary={{ label: 'Admission enquiry', to: '/admissions#enquiry' }}
      />
    </>
  );
}
