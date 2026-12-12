import { Link } from 'react-router-dom';
import HeroVideo from '../../components/HeroVideo/HeroVideo.jsx';
import MediaFrame from '../../components/MediaFrame/MediaFrame.jsx';
import LinkCard from '../../components/Cards/LinkCard.jsx';
import LifeAtTsg from '../../components/LifeAtTsg/LifeAtTsg.jsx';
import CtaBand from '../../components/CtaBand/CtaBand.jsx';
import Leadership from '../../components/Leadership/Leadership.jsx';
import Pride from '../../components/Pride/Pride.jsx';
import CbtPopup from '../../components/CbtPopup/CbtPopup.jsx';
import ClubsBand from '../../components/Clubs/ClubsBand.jsx';
import useSeo from '../../hooks/useSeo.js';
import { useContent, useImg, childPath } from '../../content/ContentContext.jsx';

function SectionHead({ eyebrow, title, text, link }) {
  return (
    <div className="section-head">
      <div>
        <p className="eyebrow">{eyebrow}</p>
        <h2>{title}</h2>
        {text && <p className="section-head__text">{text}</p>}
      </div>
      {link && (
        <Link to={link.to} className="text-link">
          {link.label} <span aria-hidden="true">→</span>
        </Link>
      )}
    </div>
  );
}

export default function Home() {
  useSeo({
    title: '',
    description:
      'Times Scholars Gurukul (TSG) is a CBSE residential and day-boarding school in Khandagiri, Bhubaneswar, combining Gurukul values with modern learning.',
  });

  const { sections, home } = useContent();
  const img = useImg();
  const findSection = (id) => sections.find((s) => s.id === id);
  const SECTIONS = sections;
  const why = findSection('why-tsg');
  const academics = findSection('academics');
  const co = findSection('co-academics');
  const facilities = findSection('facilities');
  const hostel = findSection('hostel-cuisine');

  return (
    <>
      {/* Admission-test pop-up — only while the CBT is OPEN (Admin › Online Entrance Test) */}
      <CbtPopup />
      <HeroVideo />

      {/* Quick links */}
      <nav className="quick-links" aria-label="Quick links">
        <Link to="/admissions">
          <small>Begin here</small>Admissions <span aria-hidden="true">→</span>
        </Link>
        <Link to="/academics">
          <small>CBSE curriculum</small>Academics <span aria-hidden="true">→</span>
        </Link>
        <Link to="/hostel-cuisine">
          <small>Residential life</small>Boarding <span aria-hidden="true">→</span>
        </Link>
      </nav>

      {/* Welcome */}
      <section className="section">
        <div className="wrap split">
          <MediaFrame src={img('welcome')} label="TSG campus" ratio="4 / 5" className="split__media" />
          <div className="split__copy">
            <p className="eyebrow">{home.welcomeEyebrow}</p>
            <h2>{home.welcomeTitle}</h2>
            {home.welcomeLead && <p className="lead">{home.welcomeLead}</p>}
            {home.welcomeText && <p>{home.welcomeText}</p>}
            {home.stats?.length > 0 && (
              <ul className="stat-row" aria-label="At a glance">
                {home.stats.map((st, i) => (
                  <li key={i}>
                    <strong>{st.value}</strong>
                    <span>{st.label}</span>
                  </li>
                ))}
              </ul>
            )}
            <Link to="/why-tsg/why-us" className="btn btn--primary">
              Why TSG <span aria-hidden="true">→</span>
            </Link>
          </div>
        </div>
      </section>

      {/* The Pride of TSG — board-result toppers (Admin › Pride) */}
      <Pride />

      {/* Chairman & leadership messages */}
      <Leadership />

      {/* Why choose TSG */}
      <section className="section section--soft">
        <div className="wrap">
          <SectionHead eyebrow="Why choose TSG" title={why.tagline} text={why.intro} link={{ to: why.path, label: 'Discover TSG' }} />
          <div className="card-grid card-grid--3">
            {why.children.filter((c) => c.show !== false).map((c) => (
              <LinkCard key={c.slug} to={childPath(why, c)} title={c.title} text={c.summary} image={img(c.image)} />
            ))}
          </div>
        </div>
      </section>

      {/* Academics */}
      <section className="section">
        <div className="wrap">
          <SectionHead
            eyebrow="Academic programmes"
            title={academics.tagline}
            text={academics.intro}
            link={{ to: academics.path, label: 'All programmes' }}
          />
          <ol className="stage-list">
            {academics.children.filter((c) => c.show !== false).map((c, i) => (
              <li key={c.slug}>
                <Link to={childPath(academics, c)} className="stage">
                  <span className="stage__num">{String(i + 1).padStart(2, '0')}</span>
                  <span className="stage__body">
                    <strong>{c.title}</strong>
                    <span>{c.facts?.[0]?.[1]}</span>
                  </span>
                  <span className="stage__text">{c.summary}</span>
                  <span className="stage__arrow" aria-hidden="true">→</span>
                </Link>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* Co-academics — full-width band */}
      <section className="section section--soft">
        <div className="wrap">
          <SectionHead eyebrow="Co-academic activities" title={co.tagline} text={co.intro} link={{ to: co.path, label: 'Explore activities' }} />
          <div className="card-grid card-grid--5">
            {co.children.filter((c) => c.show !== false).map((c) => (
              <LinkCard key={c.slug} to={childPath(co, c)} title={c.title} text={c.summary} image={img(c.image)} />
            ))}
          </div>
        </div>
      </section>

      {/* TSG Student Clubs (Admin › Pages › TSG Student Clubs) */}
      <ClubsBand />

      {/* Facilities */}
      <section className="section">
        <div className="wrap split split--reverse">
          <MediaFrame src={img('facilities')} label="School facilities" ratio="5 / 4" className="split__media" />
          <div className="split__copy">
            <p className="eyebrow">School facilities</p>
            <h2>{facilities.tagline}</h2>
            <p>{facilities.intro}</p>
            <ul className="feature-list">
              {facilities.children.filter((c) => c.show !== false).map((c) => (
                <li key={c.slug}>
                  <Link to={childPath(facilities, c)}>
                    <strong>{c.title}</strong>
                    <span>{c.summary}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {/* Hostel & Cuisine — image-led */}
      <section className="feature-band">
        <MediaFrame src={img('hostel')} label="Hostel & dining" ratio="auto" className="feature-band__media" />
        <div className="wrap feature-band__inner">
          <div className="feature-band__card">
            <p className="eyebrow">Hostel &amp; Cuisine</p>
            <h2>{hostel.tagline}</h2>
            <p>{hostel.intro}</p>
            <ul className="tick-list">
              {hostel.children.filter((c) => c.show !== false).map((c) => (
                <li key={c.slug}>
                  <Link to={childPath(hostel, c)}>{c.title}</Link> — {c.summary}
                </li>
              ))}
            </ul>
            <Link to={hostel.path} className="btn btn--primary">
              Residential life <span aria-hidden="true">→</span>
            </Link>
          </div>
        </div>
      </section>

      {/* Life at TSG — sliding framed photos (Admin › Life at TSG) */}
      <LifeAtTsg />

      <CtaBand />

      {/* Keep all sections discoverable for crawlers */}
      <nav className="visually-hidden" aria-label="All sections">
        {SECTIONS.map((s) => (
          <Link key={s.id} to={s.path}>
            {s.title}
          </Link>
        ))}
      </nav>
    </>
  );
}
