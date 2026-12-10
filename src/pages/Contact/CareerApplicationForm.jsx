import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const PHONE_RE = /^(?:\+?91[\s-]?|0)?[6-9]\d{9}$/;
const MAX_BYTES = 5 * 1048576;
const EMPTY = { name: '', email: '', phone: '', position: '', expYears: '', expMonths: '', cover: '', consent: false, website: '' };

const readAsBase64 = (file) =>
  new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(String(r.result).split(',')[1] || '');
    r.onerror = () => reject(new Error('Could not read the file'));
    r.readAsDataURL(file);
  });

function validate(v, file) {
  const e = {};
  if (v.name.trim().length < 2) e.name = 'Please enter your full name.';
  if (!EMAIL_RE.test(v.email.trim())) e.email = 'Enter a valid email address, e.g. name@example.com.';
  if (!PHONE_RE.test(v.phone.replace(/[\s-]/g, ''))) e.phone = 'Enter a valid 10-digit mobile number.';
  if (!v.position) e.position = 'Please choose the position you are applying for.';
  if (v.expYears === '') e.expYears = 'Choose years.';
  if (v.expMonths === '') e.expMonths = 'Choose months.';
  if (!file) e.resume = 'Please attach your CV (PDF, up to 5 MB).';
  else if (file.size > MAX_BYTES) e.resume = 'Your CV is larger than 5 MB. Please upload a smaller PDF.';
  else if (!/\.pdf$/i.test(file.name) && file.type !== 'application/pdf') e.resume = 'Only PDF files are accepted.';
  const len = v.cover.trim().length;
  if (len < 10) e.cover = 'Please write at least 10 characters.';
  else if (len > 3000) e.cover = 'Please keep this under 3,000 characters.';
  if (!v.consent) e.consent = 'Please agree so the school can contact you.';
  return e;
}

/**
 * Online job application (stored privately on the server, reviewed in Admin › Job applications).
 * `positions` = titles of open roles; `preselect` = role chosen via an “Apply” button.
 */
export default function CareerApplicationForm({ positions, preselect, email }) {
  const [values, setValues] = useState(EMPTY);
  const [file, setFile] = useState(null);
  const [errors, setErrors] = useState({});
  const [status, setStatus] = useState({ type: 'idle', message: '' });
  const fileRef = useRef(null);
  const options = [...positions, 'General application'];

  useEffect(() => {
    if (preselect) setValues((v) => ({ ...v, position: preselect }));
  }, [preselect]);

  const set = (field) => (e) => {
    const value = e.target.type === 'checkbox' ? e.target.checked : e.target.value;
    setValues((v) => ({ ...v, [field]: value }));
    if (errors[field]) setErrors((er) => ({ ...er, [field]: undefined }));
  };

  const field = (name) => ({
    id: `job-${name}`,
    name,
    'aria-invalid': errors[name] ? 'true' : undefined,
    'aria-describedby': errors[name] ? `job-${name}-error` : undefined,
  });
  const Err = ({ name }) =>
    errors[name] ? (
      <p className="field__error" id={`job-${name}-error`}>
        {errors[name]}
      </p>
    ) : null;

  const onSubmit = async (e) => {
    e.preventDefault();
    const found = validate(values, file);
    setErrors(found);
    const first = Object.keys(found)[0];
    if (first) {
      document.getElementById(`job-${first}`)?.focus();
      return;
    }
    setStatus({ type: 'sending', message: 'Uploading your application…' });
    try {
      const data = await readAsBase64(file);
      const res = await fetch('/api/careers/apply', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...values,
          expYears: Number(values.expYears),
          expMonths: Number(values.expMonths),
          resume: { name: file.name, data },
        }),
      });
      let out = {};
      try {
        out = await res.json();
      } catch {
        /* non-JSON — e.g. site hosted without the server */
      }
      if (!res.ok || !out.ok) {
        if (out.fields) setErrors(out.fields);
        throw new Error(out.error || (res.status === 404 ? 'Online applications are not available right now.' : 'Something went wrong.'));
      }
      setStatus({ type: 'success', message: `Thank you — your application has been received. Your reference number is ${out.reference}. Our HR team will contact shortlisted candidates.` });
      setValues(EMPTY);
      setFile(null);
      if (fileRef.current) fileRef.current.value = '';
    } catch (err) {
      setStatus({
        type: 'error',
        message: `${err.message} ${email ? `You can also email your CV to ${email}.` : ''}`.trim(),
      });
    }
  };

  if (status.type === 'success') {
    return (
      <div className="form-status form-status--success job-form__done" role="status">
        <p>{status.message}</p>
        <button type="button" className="btn btn--outline" onClick={() => setStatus({ type: 'idle', message: '' })}>
          Submit another application
        </button>
      </div>
    );
  }

  const coverLen = values.cover.trim().length;

  return (
    <form className="enquiry-form job-form" onSubmit={onSubmit} noValidate>
      {/* Honeypot — hidden from people, catches bots */}
      <div className="visually-hidden" aria-hidden="true">
        <label htmlFor="job-website">Leave this field empty</label>
        <input id="job-website" name="website" tabIndex={-1} autoComplete="off" value={values.website} onChange={set('website')} />
      </div>

      <div className="form-grid">
        <div className="field field--full">
          <label htmlFor="job-name">Full name <span aria-hidden="true">*</span></label>
          <input type="text" autoComplete="name" value={values.name} onChange={set('name')} {...field('name')} />
          <Err name="name" />
        </div>
        <div className="field">
          <label htmlFor="job-email">Email address <span aria-hidden="true">*</span></label>
          <input type="email" autoComplete="email" value={values.email} onChange={set('email')} {...field('email')} />
          <Err name="email" />
        </div>
        <div className="field">
          <label htmlFor="job-phone">Phone number <span aria-hidden="true">*</span></label>
          <input type="tel" inputMode="tel" autoComplete="tel" placeholder="10-digit mobile number" value={values.phone} onChange={set('phone')} {...field('phone')} />
          <Err name="phone" />
        </div>
        <div className="field field--full">
          <label htmlFor="job-position">Position applied for <span aria-hidden="true">*</span></label>
          <select value={values.position} onChange={set('position')} {...field('position')}>
            <option value="">Select a position</option>
            {options.map((o) => (
              <option key={o} value={o}>
                {o}
              </option>
            ))}
          </select>
          <Err name="position" />
        </div>
        <div className="field">
          <label htmlFor="job-expYears">Total experience — years <span aria-hidden="true">*</span></label>
          <select value={values.expYears} onChange={set('expYears')} {...field('expYears')}>
            <option value="">Years</option>
            {Array.from({ length: 61 }, (_, i) => (
              <option key={i} value={i}>
                {i} {i === 1 ? 'year' : 'years'}
              </option>
            ))}
          </select>
          <Err name="expYears" />
        </div>
        <div className="field">
          <label htmlFor="job-expMonths">Months <span aria-hidden="true">*</span></label>
          <select value={values.expMonths} onChange={set('expMonths')} {...field('expMonths')}>
            <option value="">Months</option>
            {Array.from({ length: 12 }, (_, i) => (
              <option key={i} value={i}>
                {i} {i === 1 ? 'month' : 'months'}
              </option>
            ))}
          </select>
          <Err name="expMonths" />
        </div>
        <div className="field field--full">
          <label htmlFor="job-resume">Upload CV / résumé <span aria-hidden="true">*</span></label>
          <input
            ref={fileRef}
            type="file"
            accept="application/pdf,.pdf"
            onChange={(e) => {
              setFile(e.target.files?.[0] || null);
              if (errors.resume) setErrors((er) => ({ ...er, resume: undefined }));
            }}
            {...field('resume')}
          />
          <p className="field__hint">PDF only, maximum 5 MB.{file ? ` Selected: ${file.name}` : ''}</p>
          <Err name="resume" />
        </div>
        <div className="field field--full">
          <label htmlFor="job-cover">Cover letter / additional comments <span aria-hidden="true">*</span></label>
          <textarea rows="6" maxLength={3000} value={values.cover} onChange={set('cover')} {...field('cover')} />
          <p className="field__hint">{coverLen} / 3,000 characters (minimum 10)</p>
          <Err name="cover" />
        </div>
        <div className="field field--full field--check">
          <input type="checkbox" checked={values.consent} onChange={set('consent')} {...field('consent')} />
          <label htmlFor="job-consent">
            I confirm the information is correct and agree that the school may store my application and contact me about
            vacancies, as described in the <Link to="/privacy-policy">privacy policy</Link>. <span aria-hidden="true">*</span>
          </label>
          <Err name="consent" />
        </div>
      </div>

      <p className="form-required">* Required fields</p>
      <button type="submit" className="btn btn--primary" disabled={status.type === 'sending'}>
        {status.type === 'sending' ? 'Submitting…' : 'Submit application'}
      </button>
      <div className={`form-status form-status--${status.type}`} role="status" aria-live="polite">
        {status.type !== 'idle' && <p>{status.message}</p>}
      </div>
    </form>
  );
}
