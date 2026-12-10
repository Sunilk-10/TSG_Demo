import { Link } from 'react-router-dom';
import PageBanner from '../../components/PageBanner/PageBanner.jsx';
import useSeo from '../../hooks/useSeo.js';
import { useContent, useImg, fullAddress } from '../../content/ContentContext.jsx';
import { mapDirectionsUrl, mapEmbedUrl } from '../../data/contact.js';
import FeedbackForm from './FeedbackForm.jsx';

const Mail = ({ email }) => (email ? <a href={`mailto:${email}`}>{email}</a> : null);

export default function ContactPage() {
  const { contact, school } = useContent();
  const img = useImg();
  const embed = mapEmbedUrl(contact.map);
  const directions = mapDirectionsUrl(contact.map);
  const phones = school.phones || [];
  const showFeedbackForm = contact.feedbackForm?.enabled !== false;

  useSeo({
    title: 'Contact Us',
    description: `Contact Times Scholars Gurukul, Bhubaneswar — phone, email, WhatsApp, admissions, careers, feedback and directions to the campus.`,
  });

  return (
    <>
      <PageBanner eyebrow="Get in touch" title={contact.title || 'Contact Us'} lead={contact.intro} image={img('contact')} crumbs={[{ label: 'Contact Us' }]} />

      {/* Quick contact strip */}
      <section className="section section--tight">
        <div className="wrap contact-quick">
          <div className="contact-quick__item">
            <span className="contact-quick__label">Call us</span>
            {phones.map((p) => (
              <a key={p} href={`tel:+91${p}`}>
                +91 {p}
              </a>
            ))}
          </div>
          <div className="contact-quick__item">
            <span className="contact-quick__label">Email</span>
            <Mail email={school.email} />
            {school.whatsapp && (
              <a href={`https://wa.me/${school.whatsapp}`} target="_blank" rel="noopener noreferrer">
                WhatsApp us ↗
              </a>
            )}
          </div>
          <div className="contact-quick__item">
            <span className="contact-quick__label">Visit</span>
            <address>
              {school.displayName}
              <br />
              {fullAddress(school)}
            </address>
            {contact.officeHours && <small>Office hours: {contact.officeHours}</small>}
          </div>
        </div>
      </section>

      {/* Departments */}
      {contact.departments?.length > 0 && (
        <section className="section section--tight section--soft">
          <div className="wrap">
            <div className="section-head">
              <div>
                <p className="eyebrow">Reach the right team</p>
                <h2>Departments</h2>
              </div>
            </div>
            <div className="card-grid card-grid--3">
              {contact.departments.map((d) => (
                <article key={d.label} className="info-card contact-dept">
                  <h3>{d.label}</h3>
                  {d.text && <p>{d.text}</p>}
                  <Mail email={d.email} />
                  {d.label === 'Admissions' && contact.admissionPhones?.length > 0 && (
                    <p className="contact-dept__phones">
                      {contact.admissionPhones.map((p) => (
                        <a key={p} href={`tel:+91${p}`}>
                          +91 {p}
                        </a>
                      ))}
                    </p>
                  )}
                  {d.label === 'Admissions' && (
                    <Link to="/admissions#enquiry" className="text-link">
                      Admission enquiry form →
                    </Link>
                  )}
                  {d.label === 'Careers' && (
                    <Link to="/careers" className="text-link">
                      View open positions →
                    </Link>
                  )}
                </article>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Feedback & grievances */}
      {(contact.feedback?.length > 0 || showFeedbackForm) && (
        <section className="section section--tight" id="feedback">
          <div className={`wrap ${showFeedbackForm ? 'feedback-grid' : 'split split--top'}`}>
            <div className="split__copy feedback-grid__copy">
              <p className="eyebrow">We are listening</p>
              <h2>Feedback &amp; grievances</h2>
              <p>
                Your suggestions help us improve. Concerns and complaints are handled confidentially by the school management.
                {showFeedbackForm && ' Use the form to write to the school directly — you will receive a copy with a reference number.'}
              </p>
              {contact.feedback?.length > 0 && (
                <ul className="contact-list">
                  {contact.feedback.map((f) => (
                    <li key={f.label}>
                      <strong>{f.label}</strong>
                      {f.text && <span>{f.text}</span>}
                      <Mail email={f.email} />
                    </li>
                  ))}
                </ul>
              )}
            </div>
            {showFeedbackForm && <FeedbackForm />}
          </div>
        </section>
      )}

      {/* Map */}
      {embed && (
        <section className="section section--tight section--soft" id="map">
          <div className="wrap">
            <div className="section-head">
              <div>
                <p className="eyebrow">Location</p>
                <h2>Find us</h2>
                <p className="section-head__text">{fullAddress(school)}</p>
              </div>
              {directions && (
                <a href={directions} className="btn btn--primary" target="_blank" rel="noopener noreferrer">
                  Get directions ↗
                </a>
              )}
            </div>
            <div className="contact-map">
              <iframe title={`Map: ${contact.map?.label || school.displayName}`} src={embed} loading="lazy" referrerPolicy="no-referrer-when-downgrade" allowFullScreen />
            </div>
          </div>
        </section>
      )}

      {/* Follow */}
      {school.social?.length > 0 && (
        <section className="section section--tight">
          <div className="wrap contact-follow">
            <h2>Follow TSG</h2>
            <ul className="pill-list">
              {school.social.map((s) => (
                <li key={s.url}>
                  <a href={s.url} target="_blank" rel="noopener noreferrer">
                    {s.label} ↗
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </section>
      )}
    </>
  );
}
