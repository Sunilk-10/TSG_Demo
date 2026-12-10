// Follow-up reminder emails for the admissions team  (optional add-on).
//  • RemindersPanel  — the full "Reminders" page in the admin menu (every change saves instantly)
//  • default export  — a short summary card at the top of Admin › Admission enquiries
// TO REMOVE: delete this file, ReminderSettings.css, server/reminders.mjs, and the lines marked
// "REMINDERS" in server/index.mjs, src/admin/EnquiriesPanel.jsx and src/admin/AdminApp.jsx.
import { useCallback, useEffect, useRef, useState } from 'react';
import { getToken } from './api.js';
import './ReminderSettings.css';

async function call(path, method = 'GET', body) {
  const res = await fetch(path, {
    method,
    headers: { Authorization: `Bearer ${getToken()}`, ...(body !== undefined && { 'Content-Type': 'application/json' }) },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  let data = null;
  try {
    data = await res.json();
  } catch {
    /* ignore */
  }
  if (!res.ok) {
    const msg =
      res.status === 404
        ? 'The reminder service is not running — close the server window and start start-dev.bat again.'
        : res.status === 401
          ? 'Your admin session has expired — please sign out and sign in again.'
          : data?.error || `Something went wrong (${res.status}).`;
    throw new Error(msg);
  }
  return data;
}

const PRESETS = ['08:00', '09:00', '10:00', '13:00', '17:00'];
const DAYS = [
  [1, 'Mon'],
  [2, 'Tue'],
  [3, 'Wed'],
  [4, 'Thu'],
  [5, 'Fri'],
  [6, 'Sat'],
  [0, 'Sun'],
];
export const fmtTime = (t) => {
  const [h, m] = String(t).split(':').map(Number);
  return `${((h + 11) % 12) + 1}:${String(m).padStart(2, '0')} ${h < 12 ? 'AM' : 'PM'}`;
};
const plusDays = (n) => {
  const d = new Date();
  d.setDate(d.getDate() + n);
  return d.toLocaleDateString('en-CA');
};
const prettyDate = (v) => (v ? new Date(`${v}T00:00:00`).toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' }) : '');

function useReminders() {
  const [st, setSt] = useState(null);
  const [error, setError] = useState('');
  const load = useCallback(async () => {
    try {
      setSt(await call('/api/admin/reminders'));
      setError('');
    } catch (e) {
      setError(e.message);
    }
  }, []);
  useEffect(() => {
    load();
  }, [load]);
  return { st, setSt, error, load };
}

function LastRun({ last }) {
  if (!last) return <span>No reminder sent yet.</span>;
  const when = new Date(last.at).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' });
  if (last.sent) return <span>Last sent {when} to {last.to.join(', ')}.</span>;
  if (last.skipped) return <span>Last check {when}: nothing was due, so no email was sent.</span>;
  return <span className="rem-bad">Last attempt {when} failed: {last.message}</span>;
}

/* ===================== summary card (Admission enquiries) ===================== */
export default function ReminderSummary({ openTab }) {
  const { st, error } = useReminders();
  return (
    <section className="a-box rem-summary">
      <div className="rem-summary__row">
        <div>
          <h2 style={{ margin: 0 }}>
            ⏰ Reminder emails{' '}
            {st && <span className={`rem-badge ${st.settings.enabled && !st.paused ? 'is-on' : ''}`}>{!st.settings.enabled ? 'Off' : st.paused ? 'Paused' : 'On'}</span>}
          </h2>
          <p className="rem-muted" style={{ margin: '4px 0 0' }}>
            {error
              ? error
              : !st
                ? 'Loading…'
                : st.next
                  ? `Next reminder: ${st.next.label} → ${st.recipients.join(', ') || 'no address set'}`
                  : st.settings.enabled
                    ? 'No reminder scheduled.'
                    : 'Reminders are switched off.'}
          </p>
        </div>
        {openTab && (
          <button type="button" className="a-btn" onClick={() => openTab('reminders')}>
            Change reminder times
          </button>
        )}
      </div>
    </section>
  );
}

/* ===================== full page (Admin › Reminders) ===================== */
export function RemindersPanel() {
  const { st, setSt, error, load } = useReminders();
  const [toast, setToast] = useState(null); // { kind, text }
  const [busy, setBusy] = useState('');
  const [custom, setCustom] = useState('');
  const [newEmail, setNewEmail] = useState('');
  const [testTo, setTestTo] = useState('');
  const timer = useRef(0);

  const flash = (kind, text) => {
    clearTimeout(timer.current);
    setToast({ kind, text });
    timer.current = setTimeout(() => setToast(null), kind === 'ok' ? 2500 : 6000);
  };

  // every change saves immediately
  const save = async (change, okText = 'Saved') => {
    const before = st;
    setSt((s) => ({ ...s, settings: { ...s.settings, ...change } })); // show it straight away
    try {
      setSt(await call('/api/admin/reminders', 'PUT', change));
      flash('ok', `✓ ${okText}`);
      return true;
    } catch (e) {
      setSt(before);
      flash('error', e.message);
      return false;
    }
  };

  const send = async (to) => {
    setBusy(to ? 'test' : 'send');
    try {
      const r = await call('/api/admin/reminders/send', 'POST', to ? { to } : {});
      if (r.ok) flash('ok', `✓ Reminder sent to ${r.to.join(', ')} — check the inbox (and spam folder).`);
      else flash('error', r.message);
      load();
    } catch (e) {
      flash('error', e.message);
    } finally {
      setBusy('');
    }
  };

  if (!st)
    return (
      <div className="a-stack">
        {error ? (
          <>
            <p className="a-alert a-alert--warn">{error}</p>
            <p>
              <button type="button" className="a-btn" onClick={load}>
                Try again
              </button>
            </p>
          </>
        ) : (
          <p className="a-hint">Loading…</p>
        )}
      </div>
    );

  const s = st.settings;
  const usingAdmissions = !s.emails.length;

  const toggleTime = (t) => {
    if (s.times.includes(t)) {
      if (s.times.length === 1) return flash('error', 'Keep at least one time. To stop reminders, use the On/Off switch at the top.');
      return save({ times: s.times.filter((x) => x !== t) }, `Removed ${fmtTime(t)}`);
    }
    if (s.times.length >= 3) return flash('error', 'Up to 3 times a day. Remove one first.');
    return save({ times: [...s.times, t] }, `Added ${fmtTime(t)}`);
  };
  const toggleDay = (d) => {
    const next = s.days.includes(d) ? s.days.filter((x) => x !== d) : [...s.days, d];
    if (!next.length) return flash('error', 'Keep at least one day. To stop reminders, use the On/Off switch at the top.');
    return save({ days: next });
  };
  const addEmail = async () => {
    const e = newEmail.trim().toLowerCase();
    if (!e) return;
    if (s.emails.includes(e)) return setNewEmail('');
    if (await save({ emails: [...s.emails, e] }, `Added ${e}`)) setNewEmail('');
  };

  return (
    <div className="a-stack rem">
      {/* ---------- status + master switch ---------- */}
      <section className={`a-box rem-hero ${s.enabled && !st.paused ? 'is-on' : 'is-off'}`}>
        <div className="rem-hero__main">
          <button
            type="button"
            role="switch"
            aria-checked={s.enabled}
            className={`rem-switch ${s.enabled ? 'is-on' : ''}`}
            onClick={() => save({ enabled: !s.enabled }, s.enabled ? 'Reminders switched off' : 'Reminders switched on')}
          >
            <span className="rem-switch__knob" />
            <span className="sr-only">Reminder emails</span>
          </button>
          <div>
            <h2 className="rem-hero__title">{!s.enabled ? 'Reminders are OFF' : st.paused ? `Paused until ${prettyDate(s.pauseUntil)}` : 'Reminders are ON'}</h2>
            <p className="rem-hero__next">
              {st.next ? (
                <>
                  Next reminder: <strong>{st.next.label}</strong>
                </>
              ) : s.enabled ? (
                'No reminder scheduled — check the days and times below.'
              ) : (
                'Click the switch to turn the reminder emails back on.'
              )}
            </p>
          </div>
        </div>
        <div className="rem-hero__today">
          <span>
            <strong>{st.today.overdue}</strong> overdue
          </span>
          <span>
            <strong>{st.today.dueToday}</strong> due today
          </span>
          {s.includeNew && (
            <span>
              <strong>{st.today.fresh}</strong> new
            </span>
          )}
        </div>
        <p className="rem-muted rem-hero__last">
          <LastRun last={st.lastResult} />
        </p>
        {!st.mailConfigured && (
          <p className="a-alert a-alert--warn" style={{ margin: '12px 0 0' }}>
            Email sending is not set up yet, so reminders cannot be sent. Set it up under <strong>Admissions</strong> (email settings).
          </p>
        )}
      </section>

      {/* ---------- when ---------- */}
      <section className="a-box">
        <h2>When to send</h2>
        <p className="a-label">Times (India time) — tap to add or remove, up to 3 a day</p>
        <div className="rem-chips">
          {[...new Set([...PRESETS, ...s.times])].sort().map((t) => (
            <button key={t} type="button" className={`rem-chip ${s.times.includes(t) ? 'is-on' : ''}`} aria-pressed={s.times.includes(t)} onClick={() => toggleTime(t)}>
              {s.times.includes(t) ? '✓ ' : ''}
              {fmtTime(t)}
            </button>
          ))}
          <span className="rem-custom">
            <input type="time" value={custom} onChange={(e) => setCustom(e.target.value)} aria-label="Other time" />
            <button
              type="button"
              className="a-btn a-btn--ghost"
              disabled={!custom}
              onClick={async () => {
                if (s.times.includes(custom)) return setCustom('');
                if (s.times.length >= 3) return flash('error', 'Up to 3 times a day. Remove one first.');
                if (await save({ times: [...s.times, custom] }, `Added ${fmtTime(custom)}`)) setCustom('');
              }}
            >
              + Add time
            </button>
          </span>
        </div>

        <p className="a-label" style={{ marginTop: 18 }}>
          Days
        </p>
        <div className="rem-chips">
          {DAYS.map(([d, l]) => (
            <button key={d} type="button" className={`rem-chip rem-chip--day ${s.days.includes(d) ? 'is-on' : ''}`} aria-pressed={s.days.includes(d)} onClick={() => toggleDay(d)}>
              {l}
            </button>
          ))}
          <span className="rem-quick">
            <button type="button" className="a-link" onClick={() => save({ days: [1, 2, 3, 4, 5, 6] })}>
              Mon–Sat
            </button>
            {' · '}
            <button type="button" className="a-link" onClick={() => save({ days: [1, 2, 3, 4, 5] })}>
              Mon–Fri
            </button>
            {' · '}
            <button type="button" className="a-link" onClick={() => save({ days: [0, 1, 2, 3, 4, 5, 6] })}>
              Every day
            </button>
          </span>
        </div>

        <p className="a-label" style={{ marginTop: 18 }}>
          Holiday pause
        </p>
        {s.pauseUntil ? (
          <div className="rem-chips">
            <span className="rem-paused">⏸ No reminders until {prettyDate(s.pauseUntil)} (inclusive)</span>
            <button type="button" className="a-btn" onClick={() => save({ pauseUntil: '' }, 'Reminders resumed')}>
              Resume now
            </button>
          </div>
        ) : (
          <div className="rem-chips">
            <button type="button" className="rem-chip" onClick={() => save({ pauseUntil: plusDays(0) }, 'Paused for today')}>
              Pause today
            </button>
            <button type="button" className="rem-chip" onClick={() => save({ pauseUntil: plusDays(6) }, 'Paused for 1 week')}>
              Pause 1 week
            </button>
            <span className="rem-custom">
              <span className="rem-muted">or until</span>
              <input
                type="date"
                min={plusDays(0)}
                onChange={(e) => e.target.value && save({ pauseUntil: e.target.value }, `Paused until ${prettyDate(e.target.value)}`)}
                aria-label="Pause until date"
              />
            </span>
          </div>
        )}
      </section>

      {/* ---------- who ---------- */}
      <section className="a-box">
        <h2>Who gets the reminder</h2>
        {usingAdmissions && (
          <p className="rem-muted" style={{ marginTop: 0 }}>
            Using the admissions email addresses from Admin › Admissions: <strong>{st.admissionsEmails.join(', ') || 'none set'}</strong>. Add an address below to send reminders to
            specific people instead.
          </p>
        )}
        <div className="rem-chips">
          {s.emails.map((e) => (
            <span key={e} className="rem-email">
              {e}
              <button type="button" aria-label={`Remove ${e}`} onClick={() => save({ emails: s.emails.filter((x) => x !== e) }, `Removed ${e}`)}>
                ×
              </button>
            </span>
          ))}
        </div>
        <div className="rem-custom" style={{ marginTop: 10 }}>
          <input
            type="email"
            value={newEmail}
            onChange={(e) => setNewEmail(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && addEmail()}
            placeholder="counsellor@example.com"
            style={{ minWidth: 260 }}
            aria-label="Add an email address"
          />
          <button type="button" className="a-btn" onClick={addEmail} disabled={!newEmail.trim()}>
            + Add
          </button>
        </div>
      </section>

      {/* ---------- what ---------- */}
      <section className="a-box">
        <h2>What the email includes</h2>
        <p className="rem-muted" style={{ marginTop: 0 }}>
          Overdue follow-up calls and calls due today are always included.
        </p>
        <label className="a-check">
          <input type="checkbox" checked={s.includeNew} onChange={(e) => save({ includeNew: e.target.checked })} /> Also list new enquiries that nobody has called yet
        </label>
        <label className="a-check">
          <input type="checkbox" checked={s.sendWhenEmpty} onChange={(e) => save({ sendWhenEmpty: e.target.checked })} /> Send the email even when nothing is due (“nothing due today”)
        </label>
      </section>

      {/* ---------- send now ---------- */}
      <section className="a-box">
        <h2>Send now</h2>
        <div className="rem-chips">
          <button type="button" className="a-btn" onClick={() => send()} disabled={busy === 'send'}>
            {busy === 'send' ? 'Sending…' : `📧 Send today’s reminder now${st.recipients.length ? ` to ${st.recipients.join(', ')}` : ''}`}
          </button>
        </div>
        <div className="rem-custom" style={{ marginTop: 12 }}>
          <input type="email" value={testTo} onChange={(e) => setTestTo(e.target.value)} placeholder="Or send a test to one address" style={{ minWidth: 260 }} aria-label="Test email address" />
          <button type="button" className="a-btn a-btn--ghost" onClick={() => send(testTo.trim())} disabled={!testTo.trim() || busy === 'test'}>
            {busy === 'test' ? 'Sending…' : 'Send test'}
          </button>
        </div>
        <p className="a-hint">Sending now does not change the schedule — the next reminder still goes out at its normal time.</p>
      </section>

      {toast && (
        <div className={`rem-toast rem-toast--${toast.kind}`} role="status" aria-live="polite">
          {toast.text}
        </div>
      )}
    </div>
  );
}
