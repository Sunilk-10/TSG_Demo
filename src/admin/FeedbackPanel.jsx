import { useEffect, useState } from 'react';
import { api } from './api.js';

const STATUSES = [
  ['new', 'New'],
  ['in-progress', 'In progress'],
  ['resolved', 'Resolved'],
  ['closed', 'Closed'],
];
const TYPES = [
  ['feedback', 'Feedback'],
  ['grievance', 'Grievance'],
];
const label = (s) => STATUSES.find(([k]) => k === s)?.[1] || s;
const typeLabel = (t) => TYPES.find(([k]) => k === t)?.[1] || t;
const when = (iso) => new Date(iso).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' });
const MAIL_LABEL = {
  sent: 'Sent',
  failed: 'Failed',
  'not-configured': 'Not sent — email not set up',
  'no-recipients': 'Not sent — no address set for this type',
  off: 'Turned off',
};
const pill = (s) => (s === 'resolved' ? 'hired' : s === 'closed' ? 'rejected' : s === 'new' ? 'new' : 'shortlisted');

export default function FeedbackPanel({ onCountChange, openTab }) {
  const [items, setItems] = useState(null);
  const [error, setError] = useState('');
  const [status, setStatus] = useState('all');
  const [type, setType] = useState('all');
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(null);

  const report = (list) => onCountChange?.(list.filter((e) => e.status === 'new').length);
  const load = async () => {
    try {
      const list = await api.feedback();
      setItems(list);
      report(list);
    } catch (e) {
      setError(e.message);
    }
  };
  useEffect(() => {
    load();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const shown = (items || []).filter(
    (e) =>
      (status === 'all' || e.status === status) &&
      (type === 'all' || e.type === type) &&
      (!query || `${e.name} ${e.email} ${e.phone} ${e.subject} ${e.studentName}`.toLowerCase().includes(query.toLowerCase())),
  );

  const replace = (updated) =>
    setItems((list) => {
      const next = list.map((x) => (x.id === updated.id ? updated : x));
      report(next);
      return next;
    });
  const patch = async (e, change) => {
    try {
      replace(await api.updateFeedback(e.id, change));
    } catch (err) {
      setError(err.message);
    }
  };
  const remove = async (e) => {
    if (!window.confirm(`Delete this ${typeLabel(e.type).toLowerCase()} from ${e.name} permanently? This cannot be undone.`)) return;
    await api.deleteFeedback(e.id);
    setItems((list) => {
      const next = list.filter((x) => x.id !== e.id);
      report(next);
      return next;
    });
    setOpen(null);
  };
  const exportCsv = () => {
    const rows = [['Received', 'Type', 'Name', 'Relation', 'Email', 'Phone', 'Student', 'Class', 'Subject', 'Message', 'Status', 'Notes', 'Reference']];
    for (const e of shown)
      rows.push([when(e.createdAt), typeLabel(e.type), e.name, e.relation || '', e.email, e.phone || '', e.studentName || '', e.studentClass || '', e.subject, e.message, label(e.status), e.notes || '', e.id.slice(-6).toUpperCase()]);
    const csv = rows.map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(',')).join('\r\n');
    const url = URL.createObjectURL(new Blob([`﻿${csv}`], { type: 'text/csv' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = `tsg-feedback-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
  };

  if (error) return <p className="a-alert a-alert--warn">{error}</p>;
  if (!items) return <p className="a-hint">Loading messages…</p>;

  const openGrievances = items.filter((e) => e.type === 'grievance' && (e.status === 'new' || e.status === 'in-progress')).length;

  return (
    <div className="a-stack">
      {openGrievances > 0 && (
        <p className="a-alert a-alert--warn">
          <strong>
            {openGrievances} open grievance{openGrievances > 1 ? 's' : ''}
          </strong>{' '}
          — mark each one Resolved once the parent has been contacted.
        </p>
      )}
      <div className="a-cards">
        {STATUSES.map(([k, l]) => (
          <button key={k} type="button" className={`a-stat a-stat--btn ${status === k ? 'is-on' : ''}`} onClick={() => setStatus(status === k ? 'all' : k)}>
            <strong>{items.filter((e) => e.status === k).length}</strong>
            <span>{l}</span>
          </button>
        ))}
      </div>

      <section className="a-box">
        <div className="a-row">
          <h2>
            Messages ({shown.length}
            {shown.length !== items.length ? ` of ${items.length}` : ''})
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
          <input type="search" placeholder="Search name, email, phone, subject or student…" value={query} onChange={(e) => setQuery(e.target.value)} aria-label="Search messages" />
          <select value={type} onChange={(e) => setType(e.target.value)} aria-label="Filter by type">
            <option value="all">Feedback and grievances</option>
            {TYPES.map(([k, l]) => (
              <option key={k} value={k}>
                {l} only
              </option>
            ))}
          </select>
          <select value={status} onChange={(e) => setStatus(e.target.value)} aria-label="Filter by status">
            <option value="all">All statuses</option>
            {STATUSES.map(([k, l]) => (
              <option key={k} value={k}>
                {l}
              </option>
            ))}
          </select>
        </div>

        {items.length === 0 ? (
          <p className="a-hint">No messages yet. They appear here as soon as someone submits the Feedback &amp; grievances form on the Contact page.</p>
        ) : shown.length === 0 ? (
          <p className="a-hint">No messages match these filters.</p>
        ) : (
          <ul className="a-apps">
            {shown.map((e) => (
              <li key={e.id} className={`a-app ${open === e.id ? 'is-open' : ''}`}>
                <button type="button" className="a-app__row a-app__row--fb" onClick={() => setOpen(open === e.id ? null : e.id)} aria-expanded={open === e.id}>
                  <span className={`a-pill a-pill--${pill(e.status)}`}>{label(e.status)}</span>
                  <strong>{e.subject}</strong>
                  <span className={`a-type a-type--${e.type}`}>{typeLabel(e.type)}</span>
                  <span>{e.name}</span>
                  <span className="a-app__date">{when(e.createdAt)}</span>
                </button>
                {open === e.id && (
                  <div className="a-app__body">
                    <dl className="a-app__facts">
                      <div>
                        <dt>From</dt>
                        <dd>
                          {e.name}
                          {e.relation ? ` (${e.relation})` : ''}
                        </dd>
                      </div>
                      <div>
                        <dt>Email</dt>
                        <dd>
                          <a href={`mailto:${e.email}?subject=${encodeURIComponent(`Re: ${e.subject} — TSG Gurukul (ref ${e.id.slice(-6).toUpperCase()})`)}`}>{e.email}</a>
                        </dd>
                      </div>
                      <div>
                        <dt>Phone</dt>
                        <dd>{e.phone ? <a href={`tel:${e.phone}`}>{e.phone}</a> : '—'}</dd>
                      </div>
                      {(e.studentName || e.studentClass) && (
                        <div>
                          <dt>Student</dt>
                          <dd>{[e.studentName, e.studentClass].filter(Boolean).join(' — ')}</dd>
                        </div>
                      )}
                      <div>
                        <dt>Reference</dt>
                        <dd>{e.id.slice(-6).toUpperCase()}</dd>
                      </div>
                    </dl>
                    <div className="a-mailstatus">
                      <span>
                        <strong>Email to school:</strong>{' '}
                        <span className={`a-mail a-mail--${e.mail?.staff || 'pending'}`}>{MAIL_LABEL[e.mail?.staff] || 'Pending…'}</span>
                        {e.mail?.staff === 'sent' && e.mail?.staffTo ? ` (${e.mail.staffTo.join(', ')})` : ''}
                      </span>
                      <span>
                        <strong>Confirmation to sender:</strong>{' '}
                        <span className={`a-mail a-mail--${e.mail?.parent || 'pending'}`}>{MAIL_LABEL[e.mail?.parent] || 'Pending…'}</span>
                      </span>
                      {(e.mail?.staffError || e.mail?.parentError) && <small className="a-error">{e.mail.staffError || e.mail.parentError}</small>}
                      <button
                        type="button"
                        className="a-link"
                        onClick={async () => {
                          try {
                            replace(await api.resendFeedback(e.id));
                          } catch (err) {
                            setError(err.message);
                          }
                        }}
                      >
                        {e.mail?.staff === 'sent' ? 'Send to school again' : 'Retry email to school'}
                      </button>
                    </div>
                    <p className="a-label">Message</p>
                    <p className="a-app__cover">{e.message}</p>
                    <div className="a-grid">
                      <div className="a-field">
                        <label htmlFor={`fst-${e.id}`}>Status</label>
                        <select id={`fst-${e.id}`} value={e.status} onChange={(ev) => patch(e, { status: ev.target.value })}>
                          {STATUSES.map(([k, l]) => (
                            <option key={k} value={k}>
                              {l}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div className="a-field">
                        <label htmlFor={`fnt-${e.id}`}>Internal notes (not visible to the sender)</label>
                        <textarea id={`fnt-${e.id}`} rows={2} defaultValue={e.notes} onBlur={(ev) => ev.target.value !== e.notes && patch(e, { notes: ev.target.value })} />
                      </div>
                    </div>
                    <div className="a-row" style={{ marginTop: '1rem', marginBottom: 0 }}>
                      <a className="a-btn" href={`mailto:${e.email}?subject=${encodeURIComponent(`Re: ${e.subject} — TSG Gurukul (ref ${e.id.slice(-6).toUpperCase()})`)}`}>
                        Reply by email
                      </a>
                      <span className="a-row__actions">
                        <button type="button" className="a-btn a-btn--ghost a-danger-text" onClick={() => remove(e)}>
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
        Messages are stored privately on the server (<code>server/feedback/</code>) and are never publicly accessible. Recipients and email settings are under{' '}
        <button type="button" className="a-link" onClick={() => openTab?.('contact')}>
          Contact page
        </button>
        .
      </p>
    </div>
  );
}
