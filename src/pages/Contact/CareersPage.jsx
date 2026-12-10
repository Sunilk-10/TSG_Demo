import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import PageBanner from '../../components/PageBanner/PageBanner.jsx';
import MediaFrame from '../../components/MediaFrame/MediaFrame.jsx';
import CareerApplicationForm from './CareerApplicationForm.jsx';
import useSeo from '../../hooks/useSeo.js';
import { useContent, useImg } from '../../content/ContentContext.jsx';
import { getLang } from '../../i18n/language.js';

// The Careers page is published in English only (it is never translated).
const ENGLISH_ONLY_NOTE = {
  hi: 'करियर पृष्ठ केवल अंग्रेज़ी में उपलब्ध है।',
  or: 'କ୍ୟାରିଅର ପୃଷ୍ଠା କେବଳ ଇଂରାଜୀରେ ଉପଲବ୍ଧ।',
};

export default function CareersPage() {
  const { careers, school } = useContent();
  const img = useImg();
  const hiring = careers.hiring !== false;
  const jobs = hiring ? (careers.jobs || []).filter((j) => j.show !== false && j.title) : [];
  const categories = useMemo(() => [...new Set(jobs.map((j) => j.category).filter(Boolean))], [jobs]);
  const [cat, setCat] = useState('all');
  const [preselect, setPreselect] = useState('');
  const shown = cat === 'all' ? jobs : jobs.filter((j) => j.category === cat);
  const totalPosts = jobs.reduce((n, j) => n + (parseInt(j.posts, 10) || 1), 0);
  const email = careers.applyEmail || school.email;
  const phone = careers.enquiryPhone || school.phones?.[0];
  const sideImage = careers.image || img('careers') || img('campus');
  const online = careers.acceptOnline !== false;

  useSeo({
    title: 'Careers',
    description: 'Teaching and staff vacancies at Times Scholars Gurukul, Bhubaneswar. Apply online with your CV.',
  });

  const applyFor = (title) => {
    setPreselect(title);
    // let the select update, then bring the form into view
    requestAnimationFrame(() => {
      document.getElementById('apply')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      setTimeout(() => document.getElementById('job-name')?.focus({ preventScroll: true }), 500);
    });
  };

  const lang = getLang();
  return (
    <>
      {ENGLISH_ONLY_NOTE[lang] && (
        <p className="english-only-note" translate="no">
          {ENGLISH_ONLY_NOTE[lang]} · This page is available in English only.
        </p>
      )}
      <div translate="no" className="notranslate" lang="en">
      <PageBanner
        eyebrow="Work with us"
        title={careers.title || 'Careers'}
        lead={careers.intro}
        image={img('careers')}
        crumbs={[{ label: 'Careers' }]}
      />

      {/* Career enquiries + image */}
      <section className="section section--tight">
        <div className="wrap split">
          <div className="split__copy">
            <p className="eyebrow">Career enquiries</p>
            <h2>Shape young minds with us</h2>
            <p className="lead">
              {hiring
                ? `We currently have ${jobs.length} roles open across ${categories.length} departments.`
                : careers.closedMessage}
            </p>
            <ul className="career-contact">
              {email && (
                <li>
                  <span>Email your CV</span>
                  <a href={`mailto:${email}`}>{email}</a>
                </li>
              )}
              {phone && (
                <li>
                  <span>Call HR</span>
                  <a href={`tel:+91${phone}`}>+91 {phone}</a>
                </li>
              )}
              {school.whatsapp && (
                <li>
                  <span>WhatsApp</span>
                  <a href={`https://wa.me/${school.whatsapp}`} target="_blank" rel="noopener noreferrer">
                    Chat with us ↗
                  </a>
                </li>
              )}
            </ul>
            <div className="hero__actions">
              {online && (
                <a href="#apply" className="btn btn--primary">
                  Apply online
                </a>
              )}
              {hiring && jobs.length > 0 && (
                <a href="#openings" className="btn btn--outline">
                  View openings
                </a>
              )}
            </div>
          </div>
          <MediaFrame src={sideImage} alt="Teachers and students at Times Scholars Gurukul" label="Life at TSG" ratio="4 / 3" className="split__media" />
        </div>
      </section>

      {/* Apply online */}
      {online && (
        <section className="section section--soft" id="apply">
          <div className="wrap">
            <div className="section-head">
              <div>
                <p className="eyebrow">Register / apply online</p>
                <h2>Send us your application</h2>
              </div>
            </div>
            {/* Two equal-height cards, aligned top and bottom */}
            <div className="apply-grid">
              <aside className="apply-info">
                <p className="apply-info__lead">Fill in your details and upload your CV. Applications go directly to our HR team.</p>
                {careers.howToApply?.length > 0 && (
                  <>
                    <h3 className="apply-info__title">How it works</h3>
                    <ol className="apply-steps">
                      {careers.howToApply.map((s) => (
                        <li key={s}>{s}</li>
                      ))}
                    </ol>
                  </>
                )}
                <div className="apply-info__foot">
                  {careers.salaryNote && <p className="apply-info__salary">{careers.salaryNote}</p>}
                  {(email || phone) && (
                    <dl className="apply-info__contact">
                      {email && (
                        <div>
                          <dt>Prefer email?</dt>
                          <dd>
                            <a href={`mailto:${email}`}>{email}</a>
                          </dd>
                        </div>
                      )}
                      {phone && (
                        <div>
                          <dt>Questions?</dt>
                          <dd>
                            <a href={`tel:+91${phone}`}>+91 {phone}</a>
                          </dd>
                        </div>
                      )}
                    </dl>
                  )}
                </div>
              </aside>
              <CareerApplicationForm positions={jobs.map((j) => j.title)} preselect={preselect} email={email} />
            </div>
          </div>
        </section>
      )}

      {/* Openings */}
      {hiring && jobs.length > 0 && (
        <section className="section" id="openings">
          <div className="wrap">
            <div className="section-head">
              <div>
                <p className="eyebrow">Current openings</p>
                <h2>
                  {jobs.length} roles · {totalPosts} positions
                </h2>
              </div>
            </div>
            {categories.length > 1 && (
              <div className="gallery__filters" role="group" aria-label="Filter jobs by department">
                {['all', ...categories].map((c) => (
                  <button key={c} type="button" className="chip" aria-pressed={cat === c} onClick={() => setCat(c)}>
                    {c === 'all' ? 'All roles' : c}
                  </button>
                ))}
              </div>
            )}
            <ul className="job-list">
              {shown.map((j) => (
                <li key={j.id || j.title} className="job">
                  <div className="job__main">
                    <p className="job__cat">{j.category}</p>
                    <h3>{j.title}</h3>
                    <dl className="job__meta">
                      {j.posts && (
                        <div>
                          <dt>Positions</dt>
                          <dd>{j.posts}</dd>
                        </div>
                      )}
                      {j.experience && (
                        <div>
                          <dt>Experience</dt>
                          <dd>{j.experience}</dd>
                        </div>
                      )}
                    </dl>
                    {j.qualification && (
                      <p>
                        <strong>Qualification:</strong> {j.qualification}
                      </p>
                    )}
                    {j.details && <p className="job__details">{j.details}</p>}
                  </div>
                  {online ? (
                    <button type="button" className="btn btn--outline job__apply" onClick={() => applyFor(j.title)}>
                      Apply for this position
                    </button>
                  ) : (
                    email && (
                      <a className="btn btn--outline job__apply" href={`mailto:${email}?subject=${encodeURIComponent(`Application for ${j.title} — TSG Gurukul`)}`}>
                        Apply by email
                      </a>
                    )
                  )}
                </li>
              ))}
            </ul>
          </div>
        </section>
      )}

      {/* Locations */}
      {careers.locations?.length > 0 && (
        <section className="section section--tight section--soft">
          <div className="wrap split split--top">
            <div className="split__copy">
              <p className="eyebrow">Where you could work</p>
              <h2>Posting locations</h2>
            </div>
            <div>
              <ul className="tick-list">
                {careers.locations.map((l) => (
                  <li key={l}>{l}</li>
                ))}
              </ul>
              <p>
                Questions? <Link to="/contact">Contact us</Link>.
              </p>
            </div>
          </div>
        </section>
      )}
      </div>
    </>
  );
}
