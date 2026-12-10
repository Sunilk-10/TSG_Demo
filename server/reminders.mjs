// Daily follow-up reminder email for the admissions counsellor  (optional add-on).
//
// At the chosen times (default 9:00 AM India time, Mon–Sat) the counsellor gets an email listing:
//   • follow-up calls that are overdue
//   • follow-up calls due today
//   • new enquiries nobody has contacted yet
// Controlled in Admin › Reminders. Settings are saved in server/enquiries/reminders.json (private).
//
// TO REMOVE THIS FEATURE: delete this file, src/admin/ReminderSettings.jsx, and the lines
// marked "REMINDERS" in server/index.mjs, src/admin/EnquiriesPanel.jsx and src/admin/AdminApp.jsx.

import fs from 'node:fs';
import fsp from 'node:fs/promises';
import path from 'node:path';

const TZ = 'Asia/Kolkata';
const CHECK_EVERY_MS = 60 * 1000;
const CLOSED = new Set(['admitted', 'closed']);
const DAY_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const TIME_RE = /^([01]\d|2[0-3]):[0-5]\d$/;
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

export const REMINDER_DEFAULTS = {
  enabled: true,
  times: ['09:00'], // 24-hour, India time — up to 3 a day
  days: [1, 2, 3, 4, 5, 6], // 0 = Sunday … 6 = Saturday
  emails: [], // empty = the admissions addresses from Admin › Admissions
  includeNew: true, // also list new enquiries not contacted yet
  sendWhenEmpty: false, // skip the email when nothing is due
  pauseUntil: '', // YYYY-MM-DD — no reminders up to and including this date
};

let deps = null; // { store, sendMail, mailConfigured, isEmail, publicUrl }
let file = '';
let timer = null;
let running = false;

/* ---------- helpers ---------- */

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[ch]);
const digits = (p) => String(p || '').replace(/\D/g, '');

/** Date / time in India: { date: 'YYYY-MM-DD', time: 'HH:MM', dow: 0-6 } */
function nowInIndia(d = new Date()) {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat('en-GB', { timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hour12: false, weekday: 'short' })
      .formatToParts(d)
      .map((p) => [p.type, p.value]),
  );
  const hour = parts.hour === '24' ? '00' : parts.hour;
  return { date: `${parts.year}-${parts.month}-${parts.day}`, time: `${hour}:${parts.minute}`, dow: DAY_NAMES.indexOf(parts.weekday) };
}

const addDays = (ymd, n) => {
  const d = new Date(`${ymd}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
};
const dowOf = (ymd) => new Date(`${ymd}T12:00:00Z`).getUTCDay();
const pretty = (ymd) => (ymd ? new Date(`${ymd}T00:00:00`).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : '');
export const prettyTime = (hhmm) => {
  const [h, m] = String(hhmm || '09:00').split(':').map(Number);
  return `${((h + 11) % 12) + 1}:${String(m).padStart(2, '0')} ${h < 12 ? 'AM' : 'PM'}`;
};

// Settings and run log are kept by the store: PostgreSQL when DATABASE_URL is set, otherwise server/enquiries/reminders.json
async function readState() {
  if (deps?.store?.getDocument) return (await deps.store.getDocument('reminders', {})) || {};
  try {
    return JSON.parse(await fsp.readFile(file, 'utf8'));
  } catch {
    return {};
  }
}
async function writeState(state) {
  if (deps?.store?.saveDocument) return deps.store.saveDocument('reminders', state);
  const tmp = `${file}.tmp`;
  await fsp.writeFile(tmp, JSON.stringify(state, null, 2));
  await fsp.rename(tmp, file);
}

/** Settings with defaults; also upgrades the first version's { time, skipSundays }. */
function normalise(raw = {}) {
  const s = { ...REMINDER_DEFAULTS, ...raw };
  if (!Array.isArray(raw.times)) s.times = TIME_RE.test(raw.time || '') ? [raw.time] : [...REMINDER_DEFAULTS.times];
  if (!Array.isArray(raw.days)) s.days = raw.skipSundays === false ? [0, 1, 2, 3, 4, 5, 6] : [...REMINDER_DEFAULTS.days];
  s.times = [...new Set(s.times.filter((t) => TIME_RE.test(t)))].sort().slice(0, 3);
  s.days = [...new Set(s.days.map(Number).filter((d) => d >= 0 && d <= 6))].sort();
  if (!DATE_RE.test(s.pauseUntil || '')) s.pauseUntil = '';
  delete s.time;
  delete s.skipSundays;
  return s;
}

export async function getReminderSettings() {
  return normalise((await readState()).settings);
}

const bad = (msg) => Object.assign(new Error(msg), { status: 400 });

export async function saveReminderSettings(input = {}) {
  const state = await readState();
  const s = normalise(state.settings);
  if (input.enabled !== undefined) s.enabled = Boolean(input.enabled);
  if (input.times !== undefined) {
    const list = (Array.isArray(input.times) ? input.times : [input.times]).map(String);
    if (list.some((t) => !TIME_RE.test(t))) throw bad('Choose a valid time.');
    if (!list.length) throw bad('Keep at least one reminder time (or switch reminders off).');
    s.times = [...new Set(list)].sort();
    if (s.times.length > 3) throw bad('You can set up to 3 reminder times a day.');
  }
  if (input.days !== undefined) {
    const list = (Array.isArray(input.days) ? input.days : []).map(Number).filter((d) => d >= 0 && d <= 6);
    if (!list.length) throw bad('Choose at least one day (or switch reminders off).');
    s.days = [...new Set(list)].sort();
  }
  if (input.includeNew !== undefined) s.includeNew = Boolean(input.includeNew);
  if (input.sendWhenEmpty !== undefined) s.sendWhenEmpty = Boolean(input.sendWhenEmpty);
  if (input.pauseUntil !== undefined) {
    const v = String(input.pauseUntil || '');
    if (v && !DATE_RE.test(v)) throw bad('Choose a valid date.');
    s.pauseUntil = v;
  }
  if (input.emails !== undefined) {
    const list = (Array.isArray(input.emails) ? input.emails : String(input.emails).split(/[\s,;]+/)).map((e) => String(e).trim()).filter(Boolean);
    const wrong = list.filter((e) => !deps.isEmail(e));
    if (wrong.length) throw bad(`Not a valid email address: ${wrong.join(', ')}`);
    s.emails = [...new Set(list.map((e) => e.toLowerCase()))].slice(0, 10);
  }
  // a newly added time that has already passed today starts tomorrow (no surprise email right away)
  const now = nowInIndia();
  const lastRuns = { ...(state.lastRuns || {}) };
  for (const t of s.times) if (t <= now.time && !lastRuns[t]) lastRuns[t] = now.date;
  await writeState({ ...state, settings: s, lastRuns });
  return s;
}

async function admissionsEmails() {
  const content = await deps.store.getContent();
  return (content.admissions?.enquiry?.notifyEmails || []).filter(deps.isEmail);
}
/** Who receives the reminder: its own list, otherwise the admissions notification addresses. */
async function recipients(settings) {
  return settings.emails?.length ? settings.emails : admissionsEmails();
}

const paused = (s, date) => Boolean(s.pauseUntil && date <= s.pauseUntil);

/** The next date + time a reminder will go out, or null. */
function nextRun(s, state, now = nowInIndia()) {
  if (!s.enabled || !s.times.length || !s.days.length) return null;
  for (let i = 0; i < 400; i++) {
    const date = addDays(now.date, i);
    if (!s.days.includes(dowOf(date)) || paused(s, date)) continue;
    for (const t of s.times) {
      if (i === 0 && (t < now.time || state.lastRuns?.[t] === date)) continue;
      return { date, time: t };
    }
  }
  return null;
}

/** Group the enquiries that need attention today. */
export async function buildDigest(settings, today = nowInIndia().date) {
  const list = await deps.store.getEnquiries();
  const open = list.filter((e) => !CLOSED.has(e.status));
  const overdue = open.filter((e) => e.followUp && e.followUp < today).sort((a, b) => a.followUp.localeCompare(b.followUp));
  const dueToday = open.filter((e) => e.followUp === today);
  const fresh = settings.includeNew ? open.filter((e) => e.status === 'new' && !e.followUp).sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt)) : [];
  return { today, overdue, dueToday, fresh, total: overdue.length + dueToday.length + fresh.length };
}

function enquiryRows(items, kind) {
  return items
    .map((e) => {
      const d = digits(e.phone);
      const wa = `https://wa.me/${d.length === 10 ? `91${d}` : d}`;
      const when =
        kind === 'overdue'
          ? `<span style="color:#b42318;font-weight:bold">Was due ${esc(pretty(e.followUp))}</span>`
          : kind === 'new'
            ? `Received ${esc(new Date(e.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }))}`
            : '<span style="color:#b45309;font-weight:bold">Call today</span>';
      const note = e.notes ? `<div style="margin-top:4px;color:#5d6a62;font-size:12px">Note: ${esc(String(e.notes).slice(0, 160))}${e.notes.length > 160 ? '…' : ''}</div>` : '';
      return `<tr>
<td style="padding:10px 8px 10px 0;border-bottom:1px solid #ecebe4;vertical-align:top">
  <div style="font-size:14px;font-weight:bold;color:#142d25">${esc(e.studentName)} <span style="font-weight:normal;color:#5d6a62">· ${esc(e.classApplying)}</span></div>
  <div style="font-size:13px;color:#26372f">${esc(e.parentName)}</div>${note}
</td>
<td style="padding:10px 0;border-bottom:1px solid #ecebe4;vertical-align:top;text-align:right;font-size:13px;white-space:nowrap">
  ${when}<br>
  <a href="tel:${esc(e.phone)}" style="color:#244b39;font-weight:bold">${esc(e.phone)}</a> ·
  <a href="${wa}" style="color:#1f9d55;font-weight:bold">WhatsApp</a>
</td></tr>`;
    })
    .join('');
}

function section(title, colour, items, kind) {
  if (!items.length) return '';
  return `<h2 style="margin:24px 0 6px;font-family:Georgia,serif;font-weight:normal;font-size:18px;color:${colour}">${esc(title)} (${items.length})</h2>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0">${enquiryRows(items, kind)}</table>`;
}

function digestEmail(d, adminUrl) {
  const dateLabel = new Date(`${d.today}T00:00:00`).toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long' });
  const calls = d.overdue.length + d.dueToday.length;
  const summary = d.total
    ? `You have <strong>${calls}</strong> follow-up call${calls === 1 ? '' : 's'} to make${d.fresh.length ? ` and <strong>${d.fresh.length}</strong> new enquir${d.fresh.length === 1 ? 'y' : 'ies'} waiting for a first call` : ''}.`
    : 'Nothing is due today — no follow-up calls and no new enquiries waiting. 🎉';
  const body = `<p style="margin:0 0 4px;font-size:15px">Here are today’s admission calls.</p>
<p style="margin:0;font-size:15px">${summary}</p>
${section('Overdue calls', '#b42318', d.overdue, 'overdue')}
${section('Calls due today', '#b45309', d.dueToday, 'today')}
${section('New enquiries — not contacted yet', '#1d4ed8', d.fresh, 'new')}
<p style="margin:28px 0 8px"><a href="${esc(adminUrl)}" style="display:inline-block;background:#244b39;color:#ffffff;text-decoration:none;padding:12px 22px;font-weight:bold;font-size:14px">Open admission enquiries</a></p>
<p style="margin:16px 0 0;font-size:12px;color:#5d6a62">After each call, update the status and set the next follow-up date in the admin panel — the next reminder updates itself. To change the times or stop these emails: Admin › Reminders.</p>`;

  const html = `<!doctype html><html><body style="margin:0;background:#f4f4ef;font-family:Arial,Helvetica,sans-serif;color:#26372f">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f4f4ef;padding:24px 0"><tr><td align="center">
<table role="presentation" width="600" cellpadding="0" cellspacing="0" style="max-width:600px;width:100%;background:#ffffff;border-top:4px solid #b68b43">
<tr><td style="background:#244b39;padding:18px 28px;color:#ffffff;font-family:Georgia,serif;font-size:18px;letter-spacing:2px">TIMES SCHOLARS GURUKUL</td></tr>
<tr><td style="padding:28px">
<h1 style="margin:0 0 14px;font-family:Georgia,serif;font-weight:normal;font-size:24px;color:#142d25">Admission calls · ${esc(dateLabel)}</h1>
${body}
</td></tr>
<tr><td style="padding:16px 28px;background:#f7f7f2;font-size:12px;color:#5d6a62">Times Scholars Gurukul · Khandagiri, Bhubaneswar, Odisha</td></tr>
</table></td></tr></table></body></html>`;

  const line = (e, extra) => `- ${e.studentName} (${e.classApplying}) — ${e.parentName}, ${e.phone}${extra ? ` — ${extra}` : ''}`;
  const text = [
    `Admission calls · ${dateLabel}`,
    '',
    d.total ? '' : 'Nothing is due today.',
    d.overdue.length ? `OVERDUE CALLS (${d.overdue.length})\n${d.overdue.map((e) => line(e, `was due ${pretty(e.followUp)}`)).join('\n')}\n` : '',
    d.dueToday.length ? `CALLS DUE TODAY (${d.dueToday.length})\n${d.dueToday.map((e) => line(e)).join('\n')}\n` : '',
    d.fresh.length ? `NEW ENQUIRIES — NOT CONTACTED YET (${d.fresh.length})\n${d.fresh.map((e) => line(e)).join('\n')}\n` : '',
    `Open the admin panel: ${adminUrl}`,
  ]
    .filter((l) => l !== '')
    .join('\n');

  const subject = d.total
    ? `TSG admissions: ${calls ? `${calls} call${calls === 1 ? '' : 's'} due` : ''}${calls && d.fresh.length ? ' + ' : ''}${d.fresh.length ? `${d.fresh.length} new enquir${d.fresh.length === 1 ? 'y' : 'ies'}` : ''} today`
    : 'TSG admissions: nothing due today';
  return { subject, html, text };
}

/**
 * Send the reminder email.
 *  manual: true → send now even if nothing is due (the admin "Send now" buttons)
 *  to: one address (a test) — the subject is then marked [Test]
 */
export async function sendReminder({ manual = false, to: testTo } = {}) {
  const settings = await getReminderSettings();
  const today = nowInIndia().date;
  if (!deps.mailConfigured()) return { ok: false, reason: 'not-configured', message: 'Email sending is not set up yet (see Admin › Admissions).' };
  const to = testTo ? [testTo] : await recipients(settings);
  if (!to.length) return { ok: false, reason: 'no-recipients', message: 'No email address to send to. Add one under “Who gets the reminder”.' };

  const digest = await buildDigest(settings, today);
  if (!manual && !digest.total && !settings.sendWhenEmpty) return { ok: true, skipped: true, reason: 'nothing-due', counts: counts(digest) };

  const mail = digestEmail(digest, `${deps.publicUrl().replace(/\/$/, '')}/admin`);
  await deps.sendMail({ to, subject: testTo ? `[Test] ${mail.subject}` : mail.subject, html: mail.html, text: mail.text });
  return { ok: true, sent: true, to, counts: counts(digest) };
}

const counts = (d) => ({ overdue: d.overdue.length, dueToday: d.dueToday.length, fresh: d.fresh.length });

async function tick() {
  if (running) return;
  running = true;
  try {
    const settings = await getReminderSettings();
    if (!settings.enabled) return;
    const now = nowInIndia();
    if (!settings.days.includes(now.dow) || paused(settings, now.date)) return;
    const state = await readState();
    const lastRuns = state.lastRuns || {};
    // times that have passed today and have not run yet (if the server was off, ONE catch-up email)
    const due = settings.times.filter((t) => t <= now.time && lastRuns[t] !== now.date);
    if (!due.length) return;
    const slot = due[due.length - 1];
    let result;
    try {
      result = await sendReminder();
    } catch (err) {
      result = { ok: false, reason: 'failed', message: String(err.message || err).slice(0, 300) };
    }
    // a temporary email problem is retried on the next check (max 5 tries per reminder)
    const key = `${now.date} ${slot}`;
    const tries = state.lastTryKey === key ? (state.tries || 0) + 1 : 1;
    const done = result.ok || result.reason !== 'failed' || tries >= 5;
    const nextRuns = { ...lastRuns };
    if (done) for (const t of due) nextRuns[t] = now.date;
    await writeState({ ...state, lastRuns: nextRuns, lastTryKey: key, tries, lastResult: { ...result, at: new Date().toISOString(), slot } });
    console.log(`[reminders] ${now.date} ${now.time}: ${result.sent ? `sent to ${result.to.join(', ')}` : result.skipped ? 'nothing due — no email' : result.message}`);
  } catch (err) {
    console.error('[reminders] error', err);
  } finally {
    running = false;
  }
}

export async function reminderStatus() {
  const settings = await getReminderSettings();
  const state = await readState();
  const digest = await buildDigest(settings);
  const next = nextRun(settings, state);
  const now = nowInIndia();
  const dayLabel = (date) =>
    date === now.date ? 'Today' : date === addDays(now.date, 1) ? 'Tomorrow' : new Date(`${date}T00:00:00`).toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'short' });
  return {
    settings,
    recipients: await recipients(settings),
    admissionsEmails: await admissionsEmails(),
    mailConfigured: deps.mailConfigured(),
    lastResult: state.lastResult || null,
    today: counts(digest),
    paused: paused(settings, now.date),
    next: next ? { ...next, label: `${dayLabel(next.date)} at ${prettyTime(next.time)}` } : null,
  };
}

/** Admin API: GET/PUT /api/admin/reminders, POST /api/admin/reminders/send. Returns true when handled. */
export async function handleReminderRoutes(p, m, req, res, { json, readJsonBody }) {
  if (p === '/api/admin/reminders' && m === 'GET') {
    json(res, 200, await reminderStatus());
    return true;
  }
  if (p === '/api/admin/reminders' && m === 'PUT') {
    try {
      await saveReminderSettings(await readJsonBody(req, 10000));
      json(res, 200, await reminderStatus());
    } catch (err) {
      json(res, err.status || 500, { error: err.message });
    }
    return true;
  }
  if ((p === '/api/admin/reminders/send' || p === '/api/admin/reminders/test') && m === 'POST') {
    const body = await readJsonBody(req, 2000).catch(() => ({}));
    if (body.to && !deps.isEmail(body.to)) {
      json(res, 400, { error: 'Enter a valid email address.' });
      return true;
    }
    try {
      json(res, 200, await sendReminder({ manual: true, to: body.to || undefined }));
    } catch (err) {
      json(res, 500, { ok: false, message: String(err.message || err).slice(0, 300) });
    }
    return true;
  }
  return false;
}

/** Start the reminder clock. Call once when the server starts. */
export function startReminders(d) {
  deps = d;
  file = path.join(d.store.ENQUIRY_DIR, 'reminders.json');
  fs.mkdirSync(path.dirname(file), { recursive: true });
  // carry over "already sent today" from the first version of this feature
  readState().then(async (state) => {
    if (state.lastRunDate && !state.lastRuns) {
      const s = normalise(state.settings);
      await writeState({ ...state, settings: s, lastRuns: Object.fromEntries(s.times.map((t) => [t, state.lastRunDate])) });
    }
  });
  if (timer) clearInterval(timer);
  timer = setInterval(tick, CHECK_EVERY_MS);
  setTimeout(tick, 5000);
  getReminderSettings().then((s) =>
    console.log(`  Follow-up reminders: ${s.enabled ? `${s.times.map(prettyTime).join(', ')} India time (${s.days.length === 7 ? 'every day' : s.days.map((x) => DAY_NAMES[x]).join(' ')})` : 'off'}`),
  );
}
