import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { api } from './api.js';
import './EnquiriesPanel.css';
import ReminderSettings from './ReminderSettings.jsx'; // REMINDERS (daily follow-up email) — remove with the line below to drop the feature

/*
 * Admin › Admission enquiries — built for the admissions counsellor:
 *  • change status in one click (from the list or with the step buttons), with "Saved" + Undo
 *  • an enquiry never disappears from view right after you change it
 *  • search by parent / student name or phone across ALL statuses, with suggestions while typing
 *  • follow-up dates with "due today" / "overdue" badges, status history, WhatsApp & call buttons
 *  • new enquiries appear automatically (checks every 30 seconds)
 */

const STATUSES = [
  ['new', 'New', 'Not contacted yet'],
  ['contacted', 'Contacted', 'Spoke to the parent'],
  ['follow-up', 'Follow-up', 'Needs another call'],
  ['visited', 'Campus visit', 'Visited the school'],
  ['admitted', 'Admitted', 'Took admission'],
  ['closed', 'Closed', 'Not proceeding'],
];
const label = (s) => STATUSES.find(([k]) => k === s)?.[1] || s;
const NEXT = { new: 'contacted', contacted: 'follow-up', 'follow-up': 'visited', visited: 'admitted' };
const REFRESH_MS = 30000;

const when = (iso) => (iso ? new Date(iso).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' }) : '');
const ago = (iso) => {
  if (!iso) return '';
  const m = Math.round((Date.now() - new Date(iso).getTime()) / 60000);
  if (m < 1) return 'just now';
  if (m < 60) return `${m} min ago`;
  const h = Math.round(m / 60);
  if (h < 24) return `${h} h ago`;
  const d = Math.round(h / 24);
  return d < 30 ? `${d} day${d > 1 ? 's' : ''} ago` : new Date(iso).toLocaleDateString('en-IN', { dateStyle: 'medium' });
};
const today = () => new Date().toLocaleDateString('en-CA'); // YYYY-MM-DD in local time
const followState = (e) => {
  if (!e.followUp || e.status === 'admitted' || e.status === 'closed') return '';
  const t = today();
  return e.followUp < t ? 'overdue' : e.followUp === t ? 'today' : 'later';
};
const prettyDate = (d) => (d ? new Date(`${d}T00:00:00`).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : '');
const digits = (p) => String(p || '').replace(/\D/g, '');
const waLink = (e) => {
  const d = digits(e.phone);
  const num = d.length === 10 ? `91${d}` : d;
  const text = `Namaste ${e.parentName}, this is the admissions office of Times Scholars Gurukul, Bhubaneswar, regarding your enquiry for ${e.studentName} (${e.classApplying}).`;
  return `https://wa.me/${num}?text=${encodeURIComponent(text)}`;
};
const MAIL_LABEL = {
  sent: 'Sent',
  failed: 'Failed',
  'not-configured': 'Not sent — email not set up',
  'no-recipients': 'Not sent — no admissions address set',
  off: 'Turned off',
};
const pillClass = (s) => `enq-pill enq-pill--${s}`;

function Notes({ e, onSave }) {
  const [text, setText] = useState(e.notes || '');
  const [state, setState] = useState(''); // '', 'saving', 'saved', 'error'
  useEffect(() => setText(e.notes || ''), [e.id, e.notes]);
  const dirty = text !== (e.notes || '');
  const save = async () => {
    setState('saving');
    const ok = await onSave(text);
    setState(ok ? 'saved' : 'error');
    if (ok) setTimeout(() => setState(''), 2500);
  };
  return (
    <div className="a-field enq-notes">
      <label htmlFor={`ent-${e.id}`}>Notes from your calls (only staff can see these)</label>
      <textarea
        id={`ent-${e.id}`}
        rows={3}
        value={text}
        placeholder="e.g. Father asked about hostel fees; call back after 5 pm."
        onChange={(ev) => {
          setText(ev.target.value);
          setState('');
        }}
        onKeyDown={(ev) => {
          if ((ev.ctrlKey || ev.metaKey) && ev.key === 'Enter' && dirty) save();
        }}
      />
      <div className="enq-notes__bar">
        <button type="button" className="a-btn" onClick={save} disabled={!dirty || state === 'saving'}>
          {state === 'saving' ? 'Saving…' : 'Save notes'}
        </button>
        {state === 'saved' && <span className="enq-ok">✓ Notes saved</span>}
        {state === 'error' && <span className="a-error">Could not save — please try again.</span>}
        {dirty && state === '' && <span className="enq-muted">Unsaved changes</span>}
      </div>
    </div>
  );
}

export default function EnquiriesPanel({ onCountChange, openTab }) {
  const [items, setItems] = useState(null);
  const [error, setError] = useState('');
  const [status, setStatus] = useState('all');
  const [cls, setCls] = useState('all');
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(null);
  const [toast, setToast] = useState(null); // { text, kind, undo }
  const [pinned, setPinned] = useState(() => new Set()); // changed while filtered — keep visible
  const [lastLoad, setLastLoad] = useState(null);
  const [fresh, setFresh] = useState(0); // new enquiries found by auto-refresh
  const toastTimer = useRef(0);
  const known = useRef(null);

  const report = useCallback((list) => onCountChange?.(list.filter((e) => e.status === 'new').length), [onCountChange]);

  const load = useCallback(
    async (auto = false) => {
      try {
        const list = await api.enquiries();
        if (auto && known.current) {
          const added = list.filter((e) => !known.current.has(e.id)).length;
          if (added) setFresh((n) => n + added);
        }
        known.current = new Set(list.map((e) => e.id));
        setItems(list);
        report(list);
        setLastLoad(new Date());
        setError('');
      } catch (e) {
        if (!auto) setError(e.status === 401 ? 'Your admin session has expired — please sign in again.' : e.message);
      }
    },
    [report],
  );

  useEffect(() => {
    load();
    const t = setInterval(() => !document.hidden && load(true), REFRESH_MS);
    return () => clearInterval(t);
  }, [load]);

  const showToast = (t) => {
    clearTimeout(toastTimer.current);
    setToast(t);
    toastTimer.current = setTimeout(() => setToast(null), t.undo ? 7000 : 4000);
  };

  // changing filters releases the "keep visible" pins
  useEffect(() => setPinned(new Set()), [status, cls]);

  const replace = (updated) =>
    setItems((list) => {
      const next = list.map((x) => (x.id === updated.id ? updated : x));
      report(next);
      return next;
    });

  const changeStatus = async (e, next, { quiet = false } = {}) => {
    if (!next || next === e.status) return;
    const prev = e.status;
    setPinned((p) => new Set(p).add(e.id));
    replace({ ...e, status: next }); // show it straight away
    try {
      const saved = await api.updateEnquiry(e.id, { status: next });
      replace(saved);
      if (!quiet)
        showToast({
          kind: 'ok',
          text: `Saved: ${e.studentName} → ${label(next)}`,
          undo: () => changeStatus(saved, prev, { quiet: true }).then(() => showToast({ kind: 'ok', text: `Undone — ${e.studentName} is back to ${label(prev)}` })),
        });
    } catch (err) {
      replace(e); // put it back
      showToast({ kind: 'error', text: err.status === 401 ? 'Not saved — your admin session expired. Please sign in again.' : `Not saved: ${err.message}` });
    }
  };

  const savePatch = async (e, change, okText) => {
    try {
      replace(await api.updateEnquiry(e.id, change));
      if (okText) showToast({ kind: 'ok', text: okText });
      return true;
    } catch (err) {
      showToast({ kind: 'error', text: `Not saved: ${err.message}` });
      return false;
    }
  };

  const remove = async (e) => {
    if (!window.confirm(`Delete the enquiry from ${e.parentName} for ${e.studentName} permanently?\n\nThis cannot be undone. To keep a record, set the status to “Closed” instead.`)) return;
    try {
      await api.deleteEnquiry(e.id);
      setItems((list) => {
        const next = list.filter((x) => x.id !== e.id);
        report(next);
        return next;
      });
      setOpen(null);
      showToast({ kind: 'ok', text: `Deleted the enquiry for ${e.studentName}` });
    } catch (err) {
      showToast({ kind: 'error', text: `Not deleted: ${err.message}` });
    }
  };

  const classes = useMemo(() => [...new Set((items || []).map((e) => e.classApplying).filter(Boolean))].sort(), [items]);
  const suggestions = useMemo(() => {
    const s = new Set();
    for (const e of items || []) [e.parentName, e.studentName, e.phone].forEach((v) => v && s.add(v));
    return [...s].sort((a, b) => a.localeCompare(b));
  }, [items]);

  const q = query.trim().toLowerCase();
  const qDigits = digits(q);
  const matchesQuery = (e) =>
    !q ||
    `${e.parentName} ${e.studentName} ${e.email} ${e.classApplying}`.toLowerCase().includes(q) ||
    (qDigits.length >= 3 && digits(e.phone).includes(qDigits));

  // Search looks through every status, so a parent is always found.
  const searching = Boolean(q);
  const shown = (items || [])
    .filter(
      (e) =>
        matchesQuery(e) &&
        (searching || status === 'all' || e.status === status || (status === 'due' ? ['today', 'overdue'].includes(followState(e)) : false) || pinned.has(e.id)) &&
        (cls === 'all' || e.classApplying === cls),
    )
    .sort((a, b) => {
      // overdue / due-today follow-ups first, then newest
      const rank = (e) => ({ overdue: 0, today: 1 }[followState(e)] ?? 2);
      return rank(a) - rank(b) || new Date(b.createdAt) - new Date(a.createdAt);
    });

  const dueCount = (items || []).filter((e) => ['today', 'overdue'].includes(followState(e))).length;

  const exportCsv = () => {
    const rows = [['Received', 'Parent / guardian', 'Student', 'Class', 'Phone', 'Email', 'Message', 'Status', 'Status changed', 'Next follow-up', 'Notes']];
    for (const e of shown)
      rows.push([when(e.createdAt), e.parentName, e.studentName, e.classApplying, e.phone, e.email, e.message || '', label(e.status), when(e.statusChangedAt), e.followUp || '', e.notes || '']);
    const csv = rows.map((r) => r.map((c) => `"${String(c ?? '').replace(/"/g, '""')}"`).join(',')).join('\r\n');
    const url = URL.createObjectURL(new Blob([`﻿${csv}`], { type: 'text/csv' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = `tsg-admission-enquiries-${today()}.csv`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
  };

  if (error && !items)
    return (
      <div className="a-stack">
        <p className="a-alert a-alert--warn">{error}</p>
        <p>
          <button type="button" className="a-btn" onClick={() => load()}>
            Try again
          </button>
        </p>
      </div>
    );
  if (!items) return <p className="a-hint">Loading enquiries…</p>;

  return (
    <div className="a-stack enq">
      <ReminderSettings openTab={openTab} /> {/* REMINDERS */}

      {/* status overview — click to filter */}
      <div className="enq-board">
        <button type="button" className={`enq-tile ${status === 'all' ? 'is-on' : ''}`} onClick={() => setStatus('all')}>
          <strong>{items.length}</strong>
          <span>All enquiries</span>
        </button>
        {STATUSES.map(([k, l]) => (
          <button key={k} type="button" className={`enq-tile enq-tile--${k} ${status === k ? 'is-on' : ''}`} onClick={() => setStatus(status === k ? 'all' : k)}>
            <strong>{items.filter((e) => e.status === k).length}</strong>
            <span>{l}</span>
          </button>
        ))}
        <button type="button" className={`enq-tile enq-tile--due ${status === 'due' ? 'is-on' : ''}`} onClick={() => setStatus(status === 'due' ? 'all' : 'due')}>
          <strong>{dueCount}</strong>
          <span>Calls due today</span>
        </button>
      </div>

      <section className="a-box">
        <div className="a-row">
          <h2>
            {searching ? 'Search results' : status === 'all' ? 'All enquiries' : status === 'due' ? 'Follow-up calls due' : label(status)} ({shown.length})
          </h2>
          <span className="a-row__actions">
            <span className="enq-muted">{lastLoad ? `Updated ${lastLoad.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}` : ''}</span>
            <button
              type="button"
              className="a-btn a-btn--ghost"
              onClick={() => {
                setFresh(0);
                load();
              }}
            >
              Refresh
            </button>
            <button type="button" className="a-btn a-btn--ghost" onClick={exportCsv} disabled={!shown.length}>
              Export to Excel (CSV)
            </button>
          </span>
        </div>

        {fresh > 0 && (
          <button
            type="button"
            className="enq-fresh"
            onClick={() => {
              setFresh(0);
              setStatus('new');
              setQuery('');
            }}
          >
            {fresh} new enquir{fresh > 1 ? 'ies have' : 'y has'} arrived — show new enquiries
          </button>
        )}

        <div className="a-filters enq-filters">
          <div className="enq-search">
            <input
              type="search"
              list="enq-suggest"
              placeholder="Type a parent or student name, or a phone number…"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              aria-label="Search enquiries"
              autoComplete="off"
            />
            <datalist id="enq-suggest">
              {suggestions.map((s) => (
                <option key={s} value={s} />
              ))}
            </datalist>
          </div>
          <select value={status} onChange={(e) => setStatus(e.target.value)} aria-label="Filter by status" disabled={searching}>
            <option value="all">All statuses</option>
            {STATUSES.map(([k, l]) => (
              <option key={k} value={k}>
                {l}
              </option>
            ))}
            <option value="due">Calls due today</option>
          </select>
          <select value={cls} onChange={(e) => setCls(e.target.value)} aria-label="Filter by class">
            <option value="all">All classes</option>
            {classes.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </div>
        {searching && (
          <p className="enq-muted enq-searchnote">
            Searching every status for “{query.trim()}”.{' '}
            <button type="button" className="a-link" onClick={() => setQuery('')}>
              Clear search
            </button>
          </p>
        )}

        {items.length === 0 ? (
          <p className="a-hint">No enquiries yet. They appear here automatically as soon as a parent submits the form on the Admissions page.</p>
        ) : shown.length === 0 ? (
          <p className="a-hint">{searching ? `No enquiry matches “${query.trim()}”. Check the spelling or try the phone number.` : 'No enquiries in this list.'}</p>
        ) : (
          <ul className="enq-list">
            {shown.map((e) => {
              const isOpen = open === e.id;
              const fs = followState(e);
              const moved = pinned.has(e.id) && !searching && status !== 'all' && status !== 'due' && e.status !== status;
              return (
                <li key={e.id} className={`enq-item ${isOpen ? 'is-open' : ''} ${moved ? 'is-moved' : ''}`}>
                  <div className="enq-row">
                    <button type="button" className="enq-row__main" onClick={() => setOpen(isOpen ? null : e.id)} aria-expanded={isOpen}>
                      <span className="enq-row__who">
                        <strong>{e.studentName}</strong>
                        <span className="enq-row__class">{e.classApplying}</span>
                      </span>
                      <span className="enq-row__parent">
                        {e.parentName}
                        <small>{e.phone}</small>
                      </span>
                      <span className="enq-row__date" title={when(e.createdAt)}>
                        {ago(e.createdAt)}
                        {fs === 'overdue' && <em className="enq-due enq-due--overdue">Call overdue · {prettyDate(e.followUp)}</em>}
                        {fs === 'today' && <em className="enq-due enq-due--today">Call today</em>}
                        {fs === 'later' && <em className="enq-due">Call {prettyDate(e.followUp)}</em>}
                      </span>
                    </button>
                    <label className="enq-row__status">
                      <span className="sr-only">Status for {e.studentName}</span>
                      <select className={pillClass(e.status)} value={e.status} onChange={(ev) => changeStatus(e, ev.target.value)}>
                        {STATUSES.map(([k, l]) => (
                          <option key={k} value={k}>
                            {l}
                          </option>
                        ))}
                      </select>
                    </label>
                  </div>
                  {moved && <p className="enq-moved">Moved to “{label(e.status)}” — it will leave this list when you change the filter.</p>}

                  {isOpen && (
                    <div className="enq-body">
                      <div className="enq-actions">
                        <a className="a-btn" href={`tel:${e.phone}`}>
                          📞 Call {e.phone}
                        </a>
                        <a className="a-btn enq-wa" href={waLink(e)} target="_blank" rel="noreferrer">
                          WhatsApp
                        </a>
                        <a className="a-btn a-btn--ghost" href={`mailto:${e.email}?subject=${encodeURIComponent(`Your admission enquiry for ${e.studentName} — TSG Gurukul`)}`}>
                          ✉ Email
                        </a>
                      </div>

                      <p className="a-label">Move this enquiry to</p>
                      <div className="enq-steps" role="group" aria-label="Change status">
                        {STATUSES.map(([k, l, hint]) => (
                          <button
                            key={k}
                            type="button"
                            className={`enq-step enq-step--${k} ${e.status === k ? 'is-on' : ''}`}
                            aria-pressed={e.status === k}
                            onClick={() => changeStatus(e, k)}
                          >
                            <strong>{l}</strong>
                            <small>{hint}</small>
                          </button>
                        ))}
                      </div>
                      {NEXT[e.status] && (
                        <p className="enq-next">
                          Next step:{' '}
                          <button type="button" className="a-link" onClick={() => changeStatus(e, NEXT[e.status])}>
                            mark as “{label(NEXT[e.status])}”
                          </button>
                        </p>
                      )}

                      <div className="a-grid">
                        <div className="a-field">
                          <label htmlFor={`efu-${e.id}`}>Next follow-up call</label>
                          <div className="enq-follow">
                            <input
                              id={`efu-${e.id}`}
                              type="date"
                              value={e.followUp || ''}
                              min={today()}
                              onChange={(ev) => savePatch(e, { followUp: ev.target.value }, ev.target.value ? `Follow-up set for ${prettyDate(ev.target.value)}` : 'Follow-up date removed')}
                            />
                            {[
                              ['Tomorrow', 1],
                              ['In 3 days', 3],
                              ['Next week', 7],
                            ].map(([t, d]) => (
                              <button
                                key={t}
                                type="button"
                                className="enq-chip"
                                onClick={() => {
                                  const dt = new Date();
                                  dt.setDate(dt.getDate() + d);
                                  const v = dt.toLocaleDateString('en-CA');
                                  savePatch(e, { followUp: v }, `Follow-up set for ${prettyDate(v)}`);
                                }}
                              >
                                {t}
                              </button>
                            ))}
                            {e.followUp && (
                              <button type="button" className="a-link" onClick={() => savePatch(e, { followUp: '' }, 'Follow-up date removed')}>
                                Clear
                              </button>
                            )}
                          </div>
                        </div>
                        <div className="a-field">
                          <span className="a-label">Enquiry details</span>
                          <dl className="enq-facts">
                            <dt>Parent / guardian</dt>
                            <dd>{e.parentName}</dd>
                            <dt>Email</dt>
                            <dd>{e.email}</dd>
                            <dt>Received</dt>
                            <dd>{when(e.createdAt)}</dd>
                            <dt>Reference</dt>
                            <dd>{e.id.slice(-6).toUpperCase()}</dd>
                          </dl>
                        </div>
                      </div>

                      <p className="a-label">Parent’s message</p>
                      <p className="a-app__cover">{e.message || '(no message)'}</p>

                      <Notes key={e.id} e={e} onSave={(notes) => savePatch(e, { notes })} />

                      {(e.history || []).length > 0 && (
                        <>
                          <p className="a-label">Status history</p>
                          <ol className="enq-history">
                            {[...e.history].reverse().map((h, i) => (
                              <li key={i}>
                                <span className={pillClass(h.status)}>{label(h.status)}</span> {when(h.at)}
                              </li>
                            ))}
                            <li>
                              <span className={pillClass('new')}>New</span> {when(e.createdAt)} — enquiry received
                            </li>
                          </ol>
                        </>
                      )}

                      <div className="a-mailstatus">
                        <span>
                          <strong>Email to admissions:</strong>{' '}
                          <span className={`a-mail a-mail--${e.mail?.staff || 'pending'}`}>{MAIL_LABEL[e.mail?.staff] || 'Pending…'}</span>
                          {e.mail?.staff === 'sent' && e.mail?.staffTo ? ` (${e.mail.staffTo.join(', ')})` : ''}
                        </span>
                        <span>
                          <strong>Confirmation to parent:</strong>{' '}
                          <span className={`a-mail a-mail--${e.mail?.parent || 'pending'}`}>{MAIL_LABEL[e.mail?.parent] || 'Pending…'}</span>
                        </span>
                        {(e.mail?.staffError || e.mail?.parentError) && <small className="a-error">{e.mail.staffError || e.mail.parentError}</small>}
                        <button
                          type="button"
                          className="a-link"
                          onClick={async () => {
                            try {
                              replace(await api.resendEnquiry(e.id));
                              showToast({ kind: 'ok', text: 'Email sent to the admissions office again' });
                            } catch (err) {
                              showToast({ kind: 'error', text: err.message });
                            }
                          }}
                        >
                          {e.mail?.staff === 'sent' ? 'Send to admissions again' : 'Retry email to admissions'}
                        </button>
                      </div>

                      <div className="a-row" style={{ marginTop: '1rem', marginBottom: 0 }}>
                        <span />
                        <span className="a-row__actions">
                          <button type="button" className="a-btn a-btn--ghost a-danger-text" onClick={() => remove(e)}>
                            Delete enquiry
                          </button>
                        </span>
                      </div>
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <p className="a-hint">
        Tip: change a status straight from the list with the coloured box on the right. Enquiries are stored privately on the server (<code>server/enquiries/</code>) and are never
        publicly accessible. Email settings are under <strong>Admissions</strong>.
      </p>

      {toast && (
        <div className={`enq-toast enq-toast--${toast.kind}`} role="status" aria-live="polite">
          <span>{toast.text}</span>
          {toast.undo && (
            <button
              type="button"
              onClick={() => {
                const u = toast.undo;
                setToast(null);
                u();
              }}
            >
              Undo
            </button>
          )}
          <button type="button" aria-label="Dismiss" onClick={() => setToast(null)}>
            ×
          </button>
        </div>
      )}
    </div>
  );
}
