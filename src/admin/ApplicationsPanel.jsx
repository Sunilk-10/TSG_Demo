import { useEffect, useMemo, useState } from 'react';
import { api, formatBytes, getToken } from './api.js';

const STATUSES = [
  ['new', 'New'],
  ['reviewed', 'Reviewed'],
  ['shortlisted', 'Shortlisted'],
  ['rejected', 'Not suitable'],
  ['hired', 'Hired'],
];
const label = (s) => STATUSES.find(([k]) => k === s)?.[1] || s;
const MAIL_LABEL = {
  sent: 'Sent',
  failed: 'Failed',
  'not-configured': 'Not sent — email not set up',
  'no-recipients': 'Not sent — no HR address set',
  off: 'Turned off',
};
const when = (iso) => new Date(iso).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' });

async function downloadCv(app) {
  const res = await fetch(`/api/admin/applications/${app.id}/resume`, { headers: { Authorization: `Bearer ${getToken()}` } });
  if (!res.ok) throw new Error('Could not download the CV');
  const blob = await res.blob();
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${app.name} - CV.pdf`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}

export default function ApplicationsPanel({ onCountChange }) {
  const [apps, setApps] = useState(null);
  const [error, setError] = useState('');
  const [status, setStatus] = useState('all');
  const [position, setPosition] = useState('all');
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(null);

  const load = async () => {
    try {
      const list = await api.applications();
      setApps(list);
      onCountChange?.(list.filter((a) => a.status === 'new').length);
    } catch (e) {
      setError(e.message);
    }
  };
  useEffect(() => {
    load();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const positions = useMemo(() => [...new Set((apps || []).map((a) => a.position))].sort(), [apps]);
  const shown = (apps || []).filter(
    (a) =>
      (status === 'all' || a.status === status) &&
      (position === 'all' || a.position === position) &&
      (!query || `${a.name} ${a.email} ${a.phone}`.toLowerCase().includes(query.toLowerCase())),
  );

  const patch = async (app, change) => {
    const updated = await api.updateApplication(app.id, change);
    const next = apps.map((a) => (a.id === app.id ? updated : a));
    setApps(next);
    onCountChange?.(next.filter((a) => a.status === 'new').length);
  };
  const remove = async (app) => {
    if (!window.confirm(`Delete the application from ${app.name} and their CV permanently? This cannot be undone.`)) return;
    await api.deleteApplication(app.id);
    const next = apps.filter((a) => a.id !== app.id);
    setApps(next);
    setOpen(null);
    onCountChange?.(next.filter((a) => a.status === 'new').length);
  };
  const exportCsv = () => {
    const rows = [['Received', 'Name', 'Email', 'Phone', 'Position', 'Experience', 'Status', 'Notes']];
    for (const a of shown) rows.push([when(a.createdAt), a.name, a.email, a.phone, a.position, `${a.experience?.years || 0}y ${a.experience?.months || 0}m`, label(a.status), a.notes || '']);
    const csv = rows.map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(',')).join('\r\n');
    const url = URL.createObjectURL(new Blob([`﻿${csv}`], { type: 'text/csv' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = `tsg-job-applications-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
  };

  if (error) return <p className="a-alert a-alert--warn">{error}</p>;
  if (!apps) return <p className="a-hint">Loading applications…</p>;

  return (
    <div className="a-stack">
      <div className="a-cards">
        {STATUSES.map(([k, l]) => (
          <button key={k} type="button" className={`a-stat a-stat--btn ${status === k ? 'is-on' : ''}`} onClick={() => setStatus(status === k ? 'all' : k)}>
            <strong>{apps.filter((a) => a.status === k).length}</strong>
            <span>{l}</span>
          </button>
        ))}
      </div>

      <section className="a-box">
        <div className="a-row">
          <h2>
            Applications ({shown.length}
            {shown.length !== apps.length ? ` of ${apps.length}` : ''})
          </h2>
          <span className="a-row__actions">
            <button type="button" className="a-btn a-btn--ghost" onClick={load}>
              Refresh
            </button>
            <button type="button" className="a-btn a-btn--ghost" onClick={exportCsv} disabled={!shown.length}>
              Export to Excel (CSV)
            </button>
          </span>
        </div>
        <div className="a-filters">
          <input type="search" placeholder="Search name, email or phone…" value={query} onChange={(e) => setQuery(e.target.value)} aria-label="Search applications" />
          <select value={status} onChange={(e) => setStatus(e.target.value)} aria-label="Filter by status">
            <option value="all">All statuses</option>
            {STATUSES.map(([k, l]) => (
              <option key={k} value={k}>
                {l}
              </option>
            ))}
          </select>
          <select value={position} onChange={(e) => setPosition(e.target.value)} aria-label="Filter by position">
            <option value="all">All positions</option>
            {positions.map((p) => (
              <option key={p} value={p}>
                {p}
              </option>
            ))}
          </select>
        </div>

        {apps.length === 0 ? (
          <p className="a-hint">No applications yet. They appear here as soon as someone applies on the Careers page.</p>
        ) : shown.length === 0 ? (
          <p className="a-hint">No applications match these filters.</p>
        ) : (
          <ul className="a-apps">
            {shown.map((a) => (
              <li key={a.id} className={`a-app ${open === a.id ? 'is-open' : ''}`}>
                <button type="button" className="a-app__row" onClick={() => setOpen(open === a.id ? null : a.id)} aria-expanded={open === a.id}>
                  <span className={`a-pill a-pill--${a.status}`}>{label(a.status)}</span>
                  <strong>{a.name}</strong>
                  <span>{a.position}</span>
                  <span>
                    {a.experience?.years || 0}y {a.experience?.months || 0}m
                  </span>
                  <span className="a-app__date">{when(a.createdAt)}</span>
                </button>
                {open === a.id && (
                  <div className="a-app__body">
                    <dl className="a-app__facts">
                      <div>
                        <dt>Email</dt>
                        <dd>
                          <a href={`mailto:${a.email}?subject=${encodeURIComponent(`Your application for ${a.position} — TSG Gurukul`)}`}>{a.email}</a>
                        </dd>
                      </div>
                      <div>
                        <dt>Phone</dt>
                        <dd>
                          <a href={`tel:${a.phone}`}>{a.phone}</a>
                        </dd>
                      </div>
                      <div>
                        <dt>Reference</dt>
                        <dd>{a.id.slice(-6).toUpperCase()}</dd>
                      </div>
                    </dl>
                    <div className="a-mailstatus">
                      <span>
                        <strong>Email to HR:</strong>{' '}
                        <span className={`a-mail a-mail--${a.mail?.hr || 'pending'}`}>{MAIL_LABEL[a.mail?.hr] || 'Pending…'}</span>
                        {a.mail?.hr === 'sent' && a.mail?.hrTo ? ` (${a.mail.hrTo.join(', ')})` : ''}
                      </span>
                      <span>
                        <strong>Confirmation to applicant:</strong>{' '}
                        <span className={`a-mail a-mail--${a.mail?.applicant || 'pending'}`}>{MAIL_LABEL[a.mail?.applicant] || 'Pending…'}</span>
                      </span>
                      {(a.mail?.hrError || a.mail?.applicantError) && <small className="a-error">{a.mail.hrError || a.mail.applicantError}</small>}
                      <button
                        type="button"
                        className="a-link"
                        onClick={async () => {
                          try {
                            const updated = await api.resendApplication(a.id);
                            setApps((list) => list.map((x) => (x.id === a.id ? updated : x)));
                          } catch (e) {
                            setError(e.message);
                          }
                        }}
                      >
                        {a.mail?.hr === 'sent' ? 'Send to HR again' : 'Retry email to HR'}
                      </button>
                    </div>
                    <p className="a-label">Cover letter / comments</p>
                    <p className="a-app__cover">{a.cover}</p>
                    <div className="a-grid">
                      <div className="a-field">
                        <label htmlFor={`st-${a.id}`}>Status</label>
                        <select id={`st-${a.id}`} value={a.status} onChange={(e) => patch(a, { status: e.target.value })}>
                          {STATUSES.map(([k, l]) => (
                            <option key={k} value={k}>
                              {l}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div className="a-field">
                        <label htmlFor={`nt-${a.id}`}>Internal notes (not visible to the applicant)</label>
                        <textarea id={`nt-${a.id}`} rows={2} defaultValue={a.notes} onBlur={(e) => e.target.value !== a.notes && patch(a, { notes: e.target.value })} />
                      </div>
                    </div>
                    <div className="a-row" style={{ marginTop: '1rem', marginBottom: 0 }}>
                      <button
                        type="button"
                        className="a-btn"
                        onClick={() => downloadCv(a).then(() => a.status === 'new' && patch(a, { status: 'reviewed' })).catch((e) => setError(e.message))}
                      >
                        Download CV ({formatBytes(a.resumeSize || 0)})
                      </button>
                      <span className="a-row__actions">
                        <button type="button" className="a-btn a-btn--ghost a-danger-text" onClick={() => remove(a)}>
                          Delete
                        </button>
                      </span>
                    </div>
                  </div>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>
      <p className="a-hint">
        Applications and CVs are stored privately on the server (<code>server/applications/</code>) and are never publicly accessible. Delete
        applications you no longer need.
      </p>
    </div>
  );
}
