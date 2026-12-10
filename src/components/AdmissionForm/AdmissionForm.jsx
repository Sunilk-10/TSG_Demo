import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useContent } from '../../content/ContentContext.jsx';

// Built-in endpoint on the TSG server (saves the enquiry and emails the admissions office).
// VITE_ENQUIRY_ENDPOINT can point somewhere else if ever needed.
const ENDPOINT = import.meta.env.VITE_ENQUIRY_ENDPOINT || '/api/admissions/enquiry';

const EMPTY = { parentName: '', studentName: '', classApplying: '', phone: '', email: '', message: '', consent: false, website: '' };

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
// Indian mobile: optional +91 / 0 prefix, then 10 digits starting 6–9
const PHONE_RE = /^(?:\+?91[\s-]?|0)?[6-9]\d{9}$/;

function validate(v) {
  const e = {};
  if (v.parentName.trim().length < 2) e.parentName = 'Please enter the parent or guardian’s name.';
  if (v.studentName.trim().length < 2) e.studentName = 'Please enter the student’s name.';
  if (!v.classApplying) e.classApplying = 'Please choose the class you are applying for.';
  if (!v.phone.trim()) e.phone = 'Please enter a contact number.';
  else if (!PHONE_RE.test(v.phone.replace(/[\s-]/g, ''))) e.phone = 'Enter a valid 10-digit Indian mobile number.';
  if (!v.email.trim()) e.email = 'Please enter an email address.';
  else if (!EMAIL_RE.test(v.email.trim())) e.email = 'Enter a valid email address, e.g. name@example.com.';
  if (v.message.length > 1000) e.message = 'Please keep your message under 1,000 characters.';
  if (!v.consent) e.consent = 'Please agree to the privacy statement so the school can contact you.';
  return e;
}

export default function AdmissionForm() {
  const { school: SCHOOL, admissions } = useContent();
  const CLASS_OPTIONS = admissions.classOptions || [];
  const [values, setValues] = useState(EMPTY);
  const [errors, setErrors] = useState({});
  const [status, setStatus] = useState({ type: 'idle', message: '' });

  const set = (field) => (e) => {
    const value = e.target.type === 'checkbox' ? e.target.checked : e.target.value;
    setValues((v) => ({ ...v, [field]: value }));
    if (errors[field]) setErrors((er) => ({ ...er, [field]: undefined }));
  };

  const onSubmit = async (e) => {
    e.preventDefault();
    const found = validate(values);
    setErrors(found);
    const firstError = Object.keys(found)[0];
    if (firstError) {
      document.getElementById(`enq-${firstError}`)?.focus();
      setStatus({ type: 'idle', message: '' });
      return;
    }

    setStatus({ type: 'sending', message: 'Sending your enquiry…' });
    try {
      const res = await fetch(ENDPOINT, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...values, phone: values.phone.replace(/[\s-]/g, '') }),
      });
      let out = {};
      try {
        out = await res.json();
      } catch {
        /* non-JSON — e.g. site hosted without the TSG server */
      }
      if (!res.ok || !out.ok) {
        if (out.fields) setErrors(out.fields);
        throw new Error(out.error || 'We could not send your enquiry right now.');
      }
      setStatus({
        type: 'success',
        message: `Thank you — your enquiry has been received${out.reference && out.reference !== 'received' ? ` (reference ${out.reference})` : ''}. The admissions office will contact you shortly.`,
      });
      setValues(EMPTY);
    } catch (err) {
      setStatus({
        type: 'error',
        message: `${err.message} Please try again, or call the admissions office directly.`,
      });
    }
  };

  const field = (name) => ({
    id: `enq-${name}`,
    name,
    'aria-invalid': errors[name] ? 'true' : undefined,
    'aria-describedby': errors[name] ? `enq-${name}-error` : undefined,
  });

  const Err = ({ name }) =>
    errors[name] ? (
      <p className="field__error" id={`enq-${name}-error`}>
        {errors[name]}
      </p>
    ) : null;

  return (
    <form className="enquiry-form" onSubmit={onSubmit} noValidate>
      {/* Honeypot — hidden from people, catches bots */}
      <div className="visually-hidden" aria-hidden="true">
        <label htmlFor="enq-website">Leave this field empty</label>
        <input id="enq-website" name="website" tabIndex={-1} autoComplete="off" value={values.website} onChange={set('website')} />
      </div>

      <div className="form-grid">
        <div className="field">
          <label htmlFor="enq-parentName">Parent / guardian name <span aria-hidden="true">*</span></label>
          <input type="text" autoComplete="name" required value={values.parentName} onChange={set('parentName')} {...field('parentName')} />
          <Err name="parentName" />
        </div>
        <div className="field">
          <label htmlFor="enq-studentName">Student name <span aria-hidden="true">*</span></label>
          <input type="text" required value={values.studentName} onChange={set('studentName')} {...field('studentName')} />
          <Err name="studentName" />
        </div>
        <div className="field">
          <label htmlFor="enq-classApplying">Class applying for <span aria-hidden="true">*</span></label>
          <select required value={values.classApplying} onChange={set('classApplying')} {...field('classApplying')}>
            <option value="">Select a class</option>
            {CLASS_OPTIONS.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
          <Err name="classApplying" />
        </div>
        <div className="field">
          <label htmlFor="enq-phone">Contact number <span aria-hidden="true">*</span></label>
          <input type="tel" inputMode="tel" autoComplete="tel" placeholder="10-digit mobile number" required value={values.phone} onChange={set('phone')} {...field('phone')} />
          <Err name="phone" />
        </div>
        <div className="field field--full">
          <label htmlFor="enq-email">Email address <span aria-hidden="true">*</span></label>
          <input type="email" autoComplete="email" required value={values.email} onChange={set('email')} {...field('email')} />
          <Err name="email" />
        </div>
        <div className="field field--full">
          <label htmlFor="enq-message">Message or enquiry</label>
          <textarea rows="4" value={values.message} onChange={set('message')} {...field('message')} />
          <Err name="message" />
        </div>
        <div className="field field--full field--check">
          <input type="checkbox" checked={values.consent} onChange={set('consent')} {...field('consent')} />
          <label htmlFor="enq-consent">
            I agree that {SCHOOL.displayName} may use these details to respond to my enquiry, as described in the{' '}
            <Link to="/privacy-policy">privacy policy</Link>. <span aria-hidden="true">*</span>
          </label>
          <Err name="consent" />
        </div>
      </div>

      <p className="form-required">* Required fields</p>

      <button type="submit" className="btn btn--primary" disabled={status.type === 'sending'}>
        {status.type === 'sending' ? 'Sending…' : 'Submit enquiry'}
      </button>

      <div className={`form-status form-status--${status.type}`} role="status" aria-live="polite">
        {status.message && <p>{status.message}</p>}
        {status.type === 'error' && (
          <p className="form-status__links">
            <a href={`tel:+91${SCHOOL.phones[0]}`}>Call +91 {SCHOOL.phones[0]}</a>
            <a href={SCHOOL.registrationUrl} target="_blank" rel="noopener noreferrer">
              Register online ↗
            </a>
          </p>
        )}
      </div>
    </form>
  );
}
