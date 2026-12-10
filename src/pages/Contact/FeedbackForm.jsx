import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useContent } from '../../content/ContentContext.jsx';

// Built-in endpoint on the TSG server: saves the message privately and emails the
// feedback or grievance inbox set in Admin › Contact page.
const ENDPOINT = '/api/contact/feedback';

const RELATIONS = ['Parent / guardian', 'Student', 'Alumni', 'Visitor / other'];
const TYPES = [
  { value: 'feedback', label: 'Feedback', hint: 'Suggestions, appreciation or ideas' },
  { value: 'grievance', label: 'Grievance', hint: 'A concern or complaint — handled confidentially' },
];

const EMPTY = {
  type: 'feedback',
  relation: 'Parent / guardian',
  name: '',
  email: '',
  phone: '',
  studentName: '',
  studentClass: '',
  subject: '',
  message: '',
  consent: false,
  website: '',
};

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const PHONE_RE = /^(?:\+?91[\s-]?|0)?[6-9]\d{9}$/;
const MAX_MESSAGE = 3000;

function validate(v) {
  const e = {};
  const phone = v.phone.replace(/[\s-]/g, '');
  if (v.name.trim().length < 2) e.name = 'Please enter your name.';
  if (!v.email.trim()) e.email = 'Please enter an email address so the school can reply.';
  else if (!EMAIL_RE.test(v.email.trim())) e.email = 'Enter a valid email address, e.g. name@example.com.';
  if (v.type === 'grievance' && !phone) e.phone = 'Please add a phone number so the school can follow up on your grievance.';
  else if (phone && !PHONE_RE.test(phone)) e.phone = 'Enter a valid 10-digit Indian mobile number.';
  if (v.subject.trim().length < 3) e.subject = 'Please add a short subject.';
  if (v.message.trim().length < 10) e.message = 'Please write a few more words so the school understands your message.';
  else if (v.message.length > MAX_MESSAGE) e.message = `Please keep your message under ${MAX_MESSAGE.toLocaleString('en-IN')} characters.`;
  if (!v.consent) e.consent = 'Please agree to the privacy statement so the school can reply to you.';
  return e;
}

export default function FeedbackForm() {
  const { school } = useContent();
  const [values, setValues] = useState(EMPTY);
  const [errors, setErrors] = useState({});
  const [status, setStatus] = useState({ type: 'idle', message: '' });
  const isGrievance = values.type === 'grievance';

  const set = (field) => (e) => {
    const value = e.target.type === 'checkbox' ? e.target.checked : e.target.value;
    setValues((v) => ({ ...v, [field]: value }));
    if (errors[field]) setErrors((er) => ({ ...er, [field]: undefined }));
    if (field === 'type' && errors.phone) setErrors((er) => ({ ...er, phone: undefined }));
  };

  const onSubmit = async (e) => {
    e.preventDefault();
    const found = validate(values);
    setErrors(found);
    const first = Object.keys(found)[0];
    if (first) {
      document.getElementById(`fb-${first}`)?.focus();
      setStatus({ type: 'idle', message: '' });
      return;
    }

    setStatus({ type: 'sending', message: 'Sending your message…' });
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
        throw new Error(out.error || 'We could not send your message right now.');
      }
      const ref = out.reference && out.reference !== 'received' ? ` Your reference number is ${out.reference}.` : '';
      const sentTo = values.email.trim();
      const copy = out.confirmation
        ? ` A confirmation email is on its way to ${sentTo} — if it isn’t in your inbox within a few minutes, please check your Spam or Promotions folder.`
        : '';
      setStatus({
        type: 'success',
        message: isGrievance
          ? `Thank you — your grievance has been sent to the school management and will be handled confidentially.${ref}${copy}`
          : `Thank you for your feedback — it has been sent to the school.${ref}${copy}`,
      });
      setValues((v) => ({ ...EMPTY, relation: v.relation }));
    } catch (err) {
      setStatus({ type: 'error', message: `${err.message} Please try again, or email the school directly.` });
    }
  };

  const field = (name) => ({
    id: `fb-${name}`,
    name,
    'aria-invalid': errors[name] ? 'true' : undefined,
    'aria-describedby': errors[name] ? `fb-${name}-error` : undefined,
  });

  const Err = ({ name }) =>
    errors[name] ? (
      <p className="field__error" id={`fb-${name}-error`}>
        {errors[name]}
      </p>
    ) : null;

  return (
    <form className="enquiry-form feedback-form" onSubmit={onSubmit} noValidate>
      <div className="visually-hidden" aria-hidden="true">
        <label htmlFor="fb-website">Leave this field empty</label>
        <input id="fb-website" name="website" tabIndex={-1} autoComplete="off" value={values.website} onChange={set('website')} />
      </div>

      <fieldset className="feedback-type">
        <legend>What would you like to send?</legend>
        <div className="feedback-type__options">
          {TYPES.map((t) => (
            <label key={t.value} className={`feedback-type__option${values.type === t.value ? ' is-active' : ''}${t.value === 'grievance' ? ' feedback-type__option--grievance' : ''}`}>
              <input type="radio" name="type" value={t.value} checked={values.type === t.value} onChange={set('type')} />
              <span className="feedback-type__label">{t.label}</span>
              <span className="feedback-type__hint">{t.hint}</span>
            </label>
          ))}
        </div>
      </fieldset>

      <div className="form-grid">
        <div className="field">
          <label htmlFor="fb-name">Your name <span aria-hidden="true">*</span></label>
          <input type="text" autoComplete="name" required value={values.name} onChange={set('name')} {...field('name')} />
          <Err name="name" />
        </div>
        <div className="field">
          <label htmlFor="fb-relation">I am a</label>
          <select value={values.relation} onChange={set('relation')} {...field('relation')}>
            {RELATIONS.map((r) => (
              <option key={r} value={r}>
                {r}
              </option>
            ))}
          </select>
        </div>
        <div className="field">
          <label htmlFor="fb-email">Email address <span aria-hidden="true">*</span></label>
          <input type="email" autoComplete="email" required value={values.email} onChange={set('email')} {...field('email')} />
          <Err name="email" />
        </div>
        <div className="field">
          <label htmlFor="fb-phone">
            Phone number {isGrievance ? <span aria-hidden="true">*</span> : <span className="field__optional">(optional)</span>}
          </label>
          <input type="tel" inputMode="tel" autoComplete="tel" placeholder="10-digit mobile number" value={values.phone} onChange={set('phone')} {...field('phone')} />
          <Err name="phone" />
        </div>
        <div className="field">
          <label htmlFor="fb-studentName">
            Student name <span className="field__optional">(optional)</span>
          </label>
          <input type="text" value={values.studentName} onChange={set('studentName')} {...field('studentName')} />
        </div>
        <div className="field">
          <label htmlFor="fb-studentClass">
            Class &amp; section <span className="field__optional">(optional)</span>
          </label>
          <input type="text" placeholder="e.g. Class 7 B" value={values.studentClass} onChange={set('studentClass')} {...field('studentClass')} />
        </div>
        <div className="field field--full">
          <label htmlFor="fb-subject">Subject <span aria-hidden="true">*</span></label>
          <input type="text" maxLength={150} required value={values.subject} onChange={set('subject')} {...field('subject')} />
          <Err name="subject" />
        </div>
        <div className="field field--full">
          <label htmlFor="fb-message">{isGrievance ? 'Describe your concern' : 'Your feedback'} <span aria-hidden="true">*</span></label>
          <textarea rows="6" maxLength={MAX_MESSAGE} required value={values.message} onChange={set('message')} {...field('message')} />
          <p className="field__count" aria-hidden="true">
            {values.message.length.toLocaleString('en-IN')} / {MAX_MESSAGE.toLocaleString('en-IN')}
          </p>
          <Err name="message" />
        </div>
        <div className="field field--full field--check">
          <input type="checkbox" checked={values.consent} onChange={set('consent')} {...field('consent')} />
          <label htmlFor="fb-consent">
            I agree that {school.displayName} may use these details to respond to my message, as described in the{' '}
            <Link to="/privacy-policy">privacy policy</Link>. <span aria-hidden="true">*</span>
          </label>
          <Err name="consent" />
        </div>
      </div>

      <p className="form-required">* Required fields</p>

      <button type="submit" className="btn btn--primary" disabled={status.type === 'sending'}>
        {status.type === 'sending' ? 'Sending…' : isGrievance ? 'Submit grievance' : 'Send feedback'}
      </button>

      <div className={`form-status form-status--${status.type}`} role="status" aria-live="polite">
        {status.message && <p>{status.message}</p>}
      </div>
    </form>
  );
}
