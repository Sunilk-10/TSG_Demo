import { useState } from 'react';
import { Link } from 'react-router-dom';
import PageBanner from '../../components/PageBanner/PageBanner.jsx';
import AdmissionForm from '../../components/AdmissionForm/AdmissionForm.jsx';
import Pending from '../../components/Pending/Pending.jsx';
import useSeo from '../../hooks/useSeo.js';
import { useContent, useImg } from '../../content/ContentContext.jsx';

const SUBNAV = [
  ['process', 'Process'],
  ['eligibility', 'Eligibility'],
  ['criteria', 'Criteria'],
  ['documents', 'Documents'],
  ['apply', 'Apply'],
  ['/admissions/fees', 'Fees'],
  ['faq', 'FAQs'],
  ['enquiry', 'Enquiry'],
];

function Faq({ FAQS }) {
  const [open, setOpen] = useState(0);
  return (
    <div className="faq">
      {FAQS.map((f, i) => {
        const isOpen = open === i;
        return (
          <div key={f.q} className={`faq__item ${isOpen ? 'is-open' : ''}`}>
            <h3>
              <button
                type="button"
                aria-expanded={isOpen}
                aria-controls={`faq-${i}`}
                id={`faq-btn-${i}`}
                onClick={() => setOpen(isOpen ? -1 : i)}
              >
                {f.q}
                <span aria-hidden="true">{isOpen ? '−' : '+'}</span>
              </button>
            </h3>
            <div id={`faq-${i}`} role="region" aria-labelledby={`faq-btn-${i}`} hidden={!isOpen}>
              <p>{f.a}</p>
            </div>
          </div>
        );
      })}
    </div>
  );
}

export default function Admissions() {
  const { school: SCHOOL, admissions } = useContent();
  const img = useImg();
  const { steps: ADMISSION_STEPS, ages: AGE_ELIGIBILITY, criteria: CRITERIA, documents: DOCUMENTS, faqs: FAQS } = admissions;
  useSeo({
    title: 'Admissions',
    description: `Admissions ${SCHOOL.admissionSession} at Times Scholars Gurukul — process, age eligibility, entrance test, required documents and enquiry form.`,
  });

  return (
    <>
      <PageBanner
        eyebrow={`Admissions ${SCHOOL.admissionSession}`}
        title="Begin your journey with TSG"
        lead="Admissions are open for Classes VI, VII, VIII, IX and XI (Science, Commerce and Humanities)."
        image={img('admissions')}
        crumbs={[{ label: 'Admissions' }]}
      />

      <nav className="subnav" aria-label="Admissions sections">
        <div className="wrap">
          <ul>
            {SUBNAV.map(([id, label]) => (
              <li key={id}>{id.startsWith('/') ? <Link to={id}>{label}</Link> : <a href={`#${id}`}>{label}</a>}</li>
            ))}
          </ul>
        </div>
      </nav>

      {/* Process */}
      <section className="section" id="process">
        <div className="wrap">
          <div className="section-head">
            <div>
              <p className="eyebrow">Admission process</p>
              <h2>Six simple steps</h2>
            </div>
          </div>
          <ol className="steps">
            {ADMISSION_STEPS.map((s, i) => (
              <li key={s.title}>
                <span className="steps__num">{i + 1}</span>
                <h3>{s.title}</h3>
                <p>{s.text}</p>
              </li>
            ))}
          </ol>
          <p className="note">An offer from TSG Gurukul Bhubaneswar does not guarantee admission to any other NET school.</p>
        </div>
      </section>

      {/* Eligibility */}
      <section className="section section--soft" id="eligibility">
        <div className="wrap split split--top">
          <div className="split__copy">
            <p className="eyebrow">Eligibility</p>
            <h2>Age on entry</h2>
            <p>Minimum age as on 1 September of the admission year.</p>
            <p className="note">
              Admissions for {SCHOOL.admissionSession} are currently open for Classes VI, VII, VIII, IX and XI only. The
              full table is shown for reference.
            </p>
          </div>
          <div className="table-wrap">
            <table className="data-table">
              <caption className="visually-hidden">Minimum age on entry by class</caption>
              <thead>
                <tr>
                  <th scope="col">Class</th>
                  <th scope="col">Age (years)</th>
                </tr>
              </thead>
              <tbody>
                {AGE_ELIGIBILITY.map(([c, a]) => (
                  <tr key={c}>
                    <th scope="row">{c}</th>
                    <td>{a}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* Criteria */}
      <section className="section" id="criteria">
        <div className="wrap">
          <div className="section-head">
            <div>
              <p className="eyebrow">Admission criteria</p>
              <h2>What we look for</h2>
            </div>
          </div>
          <div className="card-grid card-grid--3">
            {CRITERIA.map((c) => (
              <article key={c.title} className="info-card">
                <h3>{c.title}</h3>
                <p>{c.text}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* Documents */}
      <section className="section section--soft" id="documents">
        <div className="wrap split split--top">
          <div className="split__copy">
            <p className="eyebrow">Required documents</p>
            <h2>Keep these ready</h2>
            <p>Upload scanned copies during online registration and bring originals when asked.</p>
          </div>
          <ul className="tick-list tick-list--boxed">
            {DOCUMENTS.map((d) => (
              <li key={d}>{d}</li>
            ))}
          </ul>
        </div>
      </section>

      {/* Apply */}
      <section className="section" id="apply">
        <div className="wrap">
          <div className="section-head">
            <div>
              <p className="eyebrow">Application procedure</p>
              <h2>Ready to apply?</h2>
            </div>
          </div>
          {SCHOOL.cbtPortalUrl && SCHOOL.cbtEnabled === false && (
            <article className="cbt-card cbt-card--closed" id="cbt" role="status">
              <div>
                <p className="eyebrow">Online Entrance Test (CBT)</p>
                <span className="cbt-card__badge">Currently closed</span>
                <p className="cbt-card__message">{SCHOOL.cbtClosedMessage}</p>
              </div>
              {SCHOOL.phones?.[0] && (
                <div className="cbt-card__action">
                  <a href={`tel:+91${SCHOOL.phones[0]}`} className="btn btn--light">
                    Call admissions
                  </a>
                  <small>+91 {SCHOOL.phones[0]}</small>
                </div>
              )}
            </article>
          )}
          {SCHOOL.cbtPortalUrl && SCHOOL.cbtEnabled !== false && (
            <article className="cbt-card" id="cbt">
              <div>
                <p className="eyebrow">Online Entrance Test (CBT)</p>
                <h3>Register, sit the entrance test and download your admit card online</h3>
                <ul className="cbt-card__list">
                  <li>Online registration and application</li>
                  <li>Candidate login and password recovery</li>
                  <li>Admit card download</li>
                  <li>Mock tests for Science, Commerce and Humanities</li>
                  <li>Important dates and notices</li>
                </ul>
              </div>
              <div className="cbt-card__action">
                <a href={SCHOOL.cbtPortalUrl} className="btn btn--light" target="_blank" rel="noopener noreferrer">
                  Go to the CBT portal ↗
                </a>
                <small>Opens tsggurukul.cbtexam.in in a new tab</small>
              </div>
            </article>
          )}
          <div className="card-grid card-grid--3">
            <article className="info-card">
              <h3>Online registration</h3>
              <p>Register and pay the registration fee on the school’s official portal.</p>
              <a href={SCHOOL.registrationUrl} className="btn btn--primary" target="_blank" rel="noopener noreferrer">
                Register online ↗
              </a>
            </article>
            <article className="info-card">
              <h3>Fee details</h3>
              <p>One-time fees, class-wise monthly, quarterly and yearly fees, and payment options for every campus.</p>
              <Link to="/admissions/fees" className="btn btn--outline">
                View fee details →
              </Link>
            </article>
            <article className="info-card">
              <h3>Prospectus</h3>
              {SCHOOL.prospectusUrl ? (
                <>
                  <p>Download the latest school prospectus.</p>
                  <a href={SCHOOL.prospectusUrl} className="btn btn--outline" download>
                    Download prospectus
                  </a>
                </>
              ) : (
                <>
                  <p>A downloadable prospectus will be available soon.</p>
                  <Pending />
                </>
              )}
            </article>
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section className="section section--soft" id="faq">
        <div className="wrap split split--top">
          <div className="split__copy">
            <p className="eyebrow">Frequently asked questions</p>
            <h2>Questions from parents</h2>
            <p>
              Can’t find your answer? Call <a href={`tel:+91${SCHOOL.phones[0]}`}>+91 {SCHOOL.phones[0]}</a> or write to{' '}
              <a href={`mailto:${SCHOOL.email}`}>{SCHOOL.email}</a>.
            </p>
          </div>
          <Faq FAQS={FAQS} />
        </div>
      </section>

      {/* Enquiry */}
      <section className="section" id="enquiry">
        <div className="wrap split split--top">
          <div className="split__copy">
            <p className="eyebrow">Admission enquiries</p>
            <h2>Send us an enquiry</h2>
            <p>Share a few details and the admissions team will get in touch.</p>
            <address className="contact-block">
              <strong>Admissions office</strong>
              {SCHOOL.address.line1}, {SCHOOL.address.line2}
              <br />
              {SCHOOL.address.state} {SCHOOL.address.pin}
              <br />
              {SCHOOL.phones.map((p) => (
                <a key={p} href={`tel:+91${p}`}>
                  +91 {p}
                </a>
              ))}
              <a href={`https://wa.me/${SCHOOL.whatsapp}`} target="_blank" rel="noopener noreferrer">
                WhatsApp us ↗
              </a>
            </address>
          </div>
          <AdmissionForm />
        </div>
      </section>
    </>
  );
}
