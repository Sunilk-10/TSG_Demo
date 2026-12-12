// TSG website server — no dependencies beyond Vite.
//   npm run dev    → API + admin + Vite dev server with hot reload on one port
//   npm start      → API + admin + the production build in /dist
import http from 'node:http';
import fs from 'node:fs';
import fsp from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { loadEnv, rescueEnvExample } from './env.mjs';
import * as store from './store.mjs';
import { runImport, importState, IMPORT_VERSION } from './importTsg.mjs';
import { handleReminderRoutes, startReminders } from './reminders.mjs'; // REMINDERS (daily follow-up email) — remove to switch the feature off completely
import { applicantEmail, enquiryParentEmail, enquiryStaffEmail, feedbackParentEmail, feedbackStaffEmail, hrEmail, isEmail, MAIL_ACCOUNTS, mailConfigured, mailStatus, sendMail } from './mailer.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
if (rescueEnvExample(ROOT)) {
  console.log('\n  Settings were found in .env.example — created .env from it and removed the password from .env.example');
  console.log('  (.env is private and ignored by git; .env.example is only a template).');
}
loadEnv(ROOT);

const PROD = process.argv.includes('--prod');
const PORT = Number(process.env.PORT) || 5173;
const DEFAULT_PASSWORD = 'tsg-admin-2026';
const PASSWORD = process.env.ADMIN_PASSWORD || DEFAULT_PASSWORD;
const SECRET = process.env.ADMIN_SECRET || crypto.randomBytes(32).toString('hex');
const TOKEN_HOURS = 12;
const DIST = path.join(ROOT, 'dist');
const IMPORT_FLAG = path.join(store.DATA_DIR, 'import-attempted.json');

const MIME = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json',
  '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp',
  '.gif': 'image/gif', '.avif': 'image/avif', '.ico': 'image/x-icon', '.mp4': 'video/mp4', '.webm': 'video/webm',
  '.pdf': 'application/pdf', '.txt': 'text/plain', '.xml': 'application/xml', '.woff2': 'font/woff2',
};

/* ---------------- helpers ---------------- */

function send(res, status, body, headers = {}) {
  res.writeHead(status, { 'Cache-Control': 'no-store', ...headers });
  res.end(body);
}
const json = (res, status, obj) => send(res, status, JSON.stringify(obj), { 'Content-Type': 'application/json' });

function readBody(req, limit) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let size = 0;
    req.on('data', (c) => {
      size += c.length;
      if (size > limit) {
        reject(Object.assign(new Error(`File too large (max ${Math.round(limit / 1048576)} MB)`), { status: 413 }));
        req.destroy();
      } else chunks.push(c);
    });
    req.on('end', () => resolve(Buffer.concat(chunks)));
    req.on('error', reject);
  });
}
const readJsonBody = async (req, limit = 5 * 1048576) => {
  const buf = await readBody(req, limit);
  try {
    return JSON.parse(buf.toString('utf8') || '{}');
  } catch {
    throw Object.assign(new Error('Invalid JSON'), { status: 400 });
  }
};

function serveFile(req, res, file, cache = 'no-cache') {
  fs.stat(file, (err, st) => {
    if (err || !st.isFile()) return send(res, 404, 'Not found');
    const headers = {
      'Content-Type': MIME[path.extname(file).toLowerCase()] || 'application/octet-stream',
      'Cache-Control': cache,
      'Accept-Ranges': 'bytes',
      'Last-Modified': st.mtime.toUTCString(),
      'X-Content-Type-Options': 'nosniff',
    };
    // Byte-range support — required for video playback in Safari/iOS and for seeking everywhere.
    const range = /^bytes=(\d*)-(\d*)$/.exec(req.headers.range || '');
    if (range && (range[1] || range[2])) {
      let start = range[1] ? Number(range[1]) : st.size - Number(range[2]);
      let end = range[1] && range[2] ? Number(range[2]) : st.size - 1;
      start = Math.max(0, start);
      end = Math.min(end, st.size - 1);
      if (start > end || start >= st.size) {
        res.writeHead(416, { 'Content-Range': `bytes */${st.size}` });
        return res.end();
      }
      res.writeHead(206, { ...headers, 'Content-Range': `bytes ${start}-${end}/${st.size}`, 'Content-Length': end - start + 1 });
      if (req.method === 'HEAD') return res.end();
      return fs.createReadStream(file, { start, end }).pipe(res);
    }
    res.writeHead(200, { ...headers, 'Content-Length': st.size });
    if (req.method === 'HEAD') return res.end();
    fs.createReadStream(file).pipe(res);
  });
}
/** Resolve a URL path inside a base folder, refusing anything that escapes it. */
function safeJoin(base, urlPath) {
  const p = path.normalize(path.join(base, decodeURIComponent(urlPath)));
  return p.startsWith(base + path.sep) ? p : null;
}

/* ---------------- auth ---------------- */

const sign = (v) => crypto.createHmac('sha256', SECRET).update(v).digest('hex');
const makeToken = () => {
  const exp = String(Date.now() + TOKEN_HOURS * 3600 * 1000);
  return `${exp}.${sign(exp)}`;
};
function isAuthed(req) {
  const token = (req.headers.authorization || '').replace(/^Bearer\s+/i, '');
  const [exp, sig] = token.split('.');
  if (!exp || !sig || Number(exp) < Date.now()) return false;
  const expected = Buffer.from(sign(exp));
  const given = Buffer.from(sig);
  return expected.length === given.length && crypto.timingSafeEqual(expected, given);
}
const attempts = new Map(); // ip -> { n, until }
function loginAllowed(ip) {
  const a = attempts.get(ip);
  return !a || a.until < Date.now() || a.n < 10;
}
function noteFailure(ip) {
  const a = attempts.get(ip);
  if (!a || a.until < Date.now()) attempts.set(ip, { n: 1, until: Date.now() + 10 * 60 * 1000 });
  else a.n++;
}
const passwordMatches = (given) => {
  const a = crypto.createHash('sha256').update(String(given)).digest();
  const b = crypto.createHash('sha256').update(PASSWORD).digest();
  return crypto.timingSafeEqual(a, b);
};

/* ---------------- API ---------------- */

function validateContent(c) {
  if (!c || typeof c !== 'object') return 'Content must be an object';
  for (const k of ['school', 'home', 'media', 'gallery', 'admissions']) if (typeof c[k] !== 'object') return `Missing "${k}"`;
  if (!Array.isArray(c.sections) || !c.sections.length) return 'Missing "sections"';
  return null;
}

/* ---------------- careers: public application endpoint ---------------- */

const applyLog = new Map(); // ip -> [timestamps]
const APPLY_LIMIT = 5; // per 30 minutes per IP
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const PHONE_RE = /^(?:\+?91[\s-]?|0)?[6-9]\d{9}$/;
const clean = (v, max) => String(v ?? '').replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '').trim().slice(0, max);

/** Email HR (with the CV) and/or the applicant. Never throws — results are saved on the application. */
async function notifyApplication(app, { hr = true, applicant = true } = {}) {
  const careers = (await store.getContent()).careers || {};
  const publicUrl = (process.env.PUBLIC_URL || `http://localhost:${PORT}`).replace(/\/$/, '');
  const prev = app.mail || {};
  const result = { ...prev, at: new Date().toISOString() };
  const configured = mailConfigured('careers');

  if (hr) {
    delete result.hrError;
    const to = (careers.notifyEmails || []).filter(isEmail);
    if (careers.notifyEnabled === false) result.hr = 'off';
    else if (!configured) result.hr = 'not-configured';
    else if (!to.length) result.hr = 'no-recipients';
    else {
      try {
        const pdf = await fsp.readFile(store.applicationFilePath(app));
        const m = hrEmail(app, { adminUrl: `${publicUrl}/admin` });
        await sendMail({ account: 'careers',
          to,
          replyTo: { email: app.email, name: app.name },
          ...m,
          attachments: [{ filename: `${app.name} - CV.pdf`, content: pdf, contentType: 'application/pdf' }],
        });
        result.hr = 'sent';
        result.hrTo = to;
      } catch (err) {
        result.hr = 'failed';
        result.hrError = String(err.message || err).slice(0, 300);
      }
    }
  }

  if (applicant) {
    delete result.applicantError;
    if (careers.confirmApplicant === false) result.applicant = 'off';
    else if (!configured) result.applicant = 'not-configured';
    else {
      try {
        const m = applicantEmail(app, { message: careers.confirmMessage, contactEmail: careers.applyEmail, contactPhone: careers.enquiryPhone });
        await sendMail({ account: 'careers', to: [app.email], replyTo: isEmail(careers.applyEmail) ? { email: careers.applyEmail, name: 'TSG Careers' } : undefined, ...m });
        result.applicant = 'sent';
      } catch (err) {
        result.applicant = 'failed';
        result.applicantError = String(err.message || err).slice(0, 300);
      }
    }
  }

  let saved = null;
  await store.updateApplications((list) =>
    list.map((a) => {
      if (a.id !== app.id) return a;
      saved = { ...a, mail: result };
      return saved;
    }),
  );
  console.log(`[careers] Email for ${app.id}: HR=${result.hr || '-'} applicant=${result.applicant || '-'}${result.hrError ? ` (${result.hrError})` : ''}`);
  return saved;
}

/* ---------------- admission enquiries ---------------- */

const enquiryLog = new Map(); // ip -> [timestamps]

/** Email the admissions office and/or the parent. Never throws — results are saved on the enquiry. */
async function notifyEnquiry(enq, { staff = true, parent = true } = {}) {
  const content = await store.getContent();
  const cfg = content.admissions?.enquiry || {};
  const school = content.school || {};
  const publicUrl = (process.env.PUBLIC_URL || `http://localhost:${PORT}`).replace(/\/$/, '');
  const result = { ...(enq.mail || {}), at: new Date().toISOString() };
  const configured = mailConfigured('admissions');

  if (staff) {
    delete result.staffError;
    const to = (cfg.notifyEmails || []).filter(isEmail);
    if (cfg.notifyEnabled === false) result.staff = 'off';
    else if (!configured) result.staff = 'not-configured';
    else if (!to.length) result.staff = 'no-recipients';
    else {
      try {
        await sendMail({ account: 'admissions', to, replyTo: { email: enq.email, name: enq.parentName }, ...enquiryStaffEmail(enq, { adminUrl: `${publicUrl}/admin` }) });
        result.staff = 'sent';
        result.staffTo = to;
      } catch (err) {
        result.staff = 'failed';
        result.staffError = String(err.message || err).slice(0, 300);
      }
    }
  }

  if (parent) {
    delete result.parentError;
    if (cfg.confirmParent === false) result.parent = 'off';
    else if (!configured) result.parent = 'not-configured';
    else {
      try {
        const replyAddr = (cfg.notifyEmails || []).find(isEmail) || school.email;
        await sendMail({ account: 'admissions',
          to: [enq.email],
          replyTo: isEmail(replyAddr) ? { email: replyAddr, name: 'TSG Admissions' } : undefined,
          ...enquiryParentEmail(enq, { message: cfg.confirmMessage, contactEmail: replyAddr, contactPhone: school.phones?.[0] }),
        });
        result.parent = 'sent';
      } catch (err) {
        result.parent = 'failed';
        result.parentError = String(err.message || err).slice(0, 300);
      }
    }
  }

  let saved = null;
  await store.updateEnquiries((list) =>
    list.map((e) => {
      if (e.id !== enq.id) return e;
      saved = { ...e, mail: result };
      return saved;
    }),
  );
  console.log(`[admissions] Email for enquiry ${enq.id}: office=${result.staff || '-'} parent=${result.parent || '-'}${result.staffError ? ` (${result.staffError})` : ''}`);
  return saved;
}

async function handleEnquiry(req, res, ip) {
  const now = Date.now();
  const recent = (enquiryLog.get(ip) || []).filter((t) => now - t < 30 * 60 * 1000);
  if (recent.length >= 5) return json(res, 429, { error: 'Too many enquiries from this connection. Please try again later or call the admissions office.' });

  const body = await readJsonBody(req, 20000);
  if (body.website) return json(res, 201, { ok: true, reference: 'received' }); // honeypot

  const content = await store.getContent();
  const allowedClasses = new Set([...(content.admissions?.classOptions || []), 'Other / not sure']);
  const errors = {};
  const parentName = clean(body.parentName, 100);
  const studentName = clean(body.studentName, 100);
  const classApplying = clean(body.classApplying, 80);
  const phone = clean(body.phone, 20).replace(/[\s-]/g, '');
  const email = clean(body.email, 150);
  const message = clean(body.message, 1000);
  if (parentName.length < 2) errors.parentName = 'Please enter the parent or guardian’s name.';
  if (studentName.length < 2) errors.studentName = 'Please enter the student’s name.';
  if (!allowedClasses.has(classApplying)) errors.classApplying = 'Please choose the class you are applying for.';
  if (!PHONE_RE.test(phone)) errors.phone = 'Enter a valid 10-digit Indian mobile number.';
  if (!EMAIL_RE.test(email)) errors.email = 'Enter a valid email address.';
  if (body.consent !== true) errors.consent = 'Please agree to the privacy statement so the school can contact you.';
  if (Object.keys(errors).length) return json(res, 400, { error: 'Please correct the highlighted fields.', fields: errors });

  const item = await store.addEnquiry({ parentName, studentName, classApplying, phone, email, message });
  recent.push(now);
  enquiryLog.set(ip, recent);
  console.log(`[admissions] New enquiry ${item.id} — ${classApplying}`);
  notifyEnquiry(item).catch((e) => console.error('[admissions] email error', e));
  return json(res, 201, { ok: true, reference: item.id.slice(-6).toUpperCase() });
}

/* ---------------- feedback & grievances ---------------- */

const feedbackLog = new Map(); // ip -> [timestamps]
const FEEDBACK_TYPES = ['feedback', 'grievance'];
const FEEDBACK_RELATIONS = ['Parent / guardian', 'Student', 'Alumni', 'Visitor / other'];
const FEEDBACK_STATUSES = ['new', 'in-progress', 'resolved', 'closed'];

/** Recipients for one submission: grievances and feedback can go to different inboxes. */
function feedbackRecipients(cfg, type) {
  const list = type === 'grievance' ? cfg.grievanceEmails : cfg.feedbackEmails;
  return (list || []).filter(isEmail);
}

/** Email the school and/or the sender. Never throws — results are saved on the record. */
async function notifyFeedback(fb, { staff = true, parent = true } = {}) {
  const content = await store.getContent();
  const cfg = content.contact?.feedbackForm || {};
  const school = content.school || {};
  const publicUrl = (process.env.PUBLIC_URL || `http://localhost:${PORT}`).replace(/\/$/, '');
  const result = { ...(fb.mail || {}), at: new Date().toISOString() };
  const configured = mailConfigured('feedback');
  const to = feedbackRecipients(cfg, fb.type);

  if (staff) {
    delete result.staffError;
    if (cfg.notifyEnabled === false) result.staff = 'off';
    else if (!configured) result.staff = 'not-configured';
    else if (!to.length) result.staff = 'no-recipients';
    else {
      try {
        await sendMail({ account: 'feedback', to, replyTo: { email: fb.email, name: fb.name }, ...feedbackStaffEmail(fb, { adminUrl: `${publicUrl}/admin` }) });
        result.staff = 'sent';
        result.staffTo = to;
      } catch (err) {
        result.staff = 'failed';
        result.staffError = String(err.message || err).slice(0, 300);
      }
    }
  }

  if (parent) {
    delete result.parentError;
    if (cfg.confirmParent === false) result.parent = 'off';
    else if (!configured) result.parent = 'not-configured';
    else {
      try {
        const replyAddr = to[0] || school.email;
        await sendMail({ account: 'feedback',
          to: [fb.email],
          replyTo: isEmail(replyAddr) ? { email: replyAddr, name: 'Times Scholars Gurukul' } : undefined,
          ...feedbackParentEmail(fb, { message: cfg.confirmMessage, contactEmail: replyAddr, contactPhone: school.phones?.[0] }),
        });
        result.parent = 'sent';
      } catch (err) {
        result.parent = 'failed';
        result.parentError = String(err.message || err).slice(0, 300);
      }
    }
  }

  let saved = null;
  await store.updateFeedback((list) =>
    list.map((e) => {
      if (e.id !== fb.id) return e;
      saved = { ...e, mail: result };
      return saved;
    }),
  );
  console.log(`[feedback] Email for ${fb.type} ${fb.id}: school=${result.staff || '-'} sender=${result.parent || '-'}${result.staffError ? ` (${result.staffError})` : ''}`);
  return saved;
}

async function handleFeedback(req, res, ip) {
  const content = await store.getContent();
  if (content.contact?.feedbackForm?.enabled === false) return json(res, 403, { error: 'The online feedback form is closed. Please email the school instead.' });

  const now = Date.now();
  const recent = (feedbackLog.get(ip) || []).filter((t) => now - t < 30 * 60 * 1000);
  if (recent.length >= 5) return json(res, 429, { error: 'Too many messages from this connection. Please try again later or email the school.' });

  const body = await readJsonBody(req, 30000);
  if (body.website) return json(res, 201, { ok: true, reference: 'received' }); // honeypot

  const errors = {};
  const type = FEEDBACK_TYPES.includes(body.type) ? body.type : '';
  const relation = FEEDBACK_RELATIONS.includes(body.relation) ? body.relation : '';
  const name = clean(body.name, 100);
  const email = clean(body.email, 150);
  const phone = clean(body.phone, 20).replace(/[\s-]/g, '');
  const studentName = clean(body.studentName, 100);
  const studentClass = clean(body.studentClass, 40);
  const subject = clean(body.subject, 150).replace(/[\r\n]+/g, ' ');
  const message = clean(body.message, 3000);
  if (!type) errors.type = 'Please choose feedback or grievance.';
  if (name.length < 2) errors.name = 'Please enter your name.';
  if (!EMAIL_RE.test(email)) errors.email = 'Enter a valid email address.';
  if (phone && !PHONE_RE.test(phone)) errors.phone = 'Enter a valid 10-digit Indian mobile number, or leave it blank.';
  if (type === 'grievance' && !phone) errors.phone = 'Please add a phone number so the school can follow up on your grievance.';
  if (subject.length < 3) errors.subject = 'Please add a short subject.';
  if (message.length < 10) errors.message = 'Please write a few more words so the school understands your message.';
  if (body.consent !== true) errors.consent = 'Please agree to the privacy statement so the school can reply to you.';
  if (Object.keys(errors).length) return json(res, 400, { error: 'Please correct the highlighted fields.', fields: errors });

  const item = await store.addFeedback({ type, relation, name, email, phone, studentName, studentClass, subject, message });
  recent.push(now);
  feedbackLog.set(ip, recent);
  console.log(`[feedback] New ${type} ${item.id}`);
  notifyFeedback(item).catch((e) => console.error('[feedback] email error', e));
  // Tell the page whether a confirmation email is on its way, so it can say so (and mention the spam folder)
  const confirmation = content.contact?.feedbackForm?.confirmParent !== false && mailConfigured('feedback');
  return json(res, 201, { ok: true, reference: item.id.slice(-6).toUpperCase(), confirmation });
}

async function handleApply(req, res, ip) {
  const now = Date.now();
  const recent = (applyLog.get(ip) || []).filter((t) => now - t < 30 * 60 * 1000);
  if (recent.length >= APPLY_LIMIT) return json(res, 429, { error: 'Too many applications from this connection. Please try again later.' });

  const body = await readJsonBody(req, 8 * 1048576);
  // Honeypot: real visitors never fill this hidden field
  if (body.website) return json(res, 201, { ok: true, reference: 'received' });

  const content = await store.getContent();
  const careers = content.careers || {};
  const allowed = new Set([
    ...(careers.hiring !== false ? (careers.jobs || []).filter((j) => j.show !== false && j.title).map((j) => j.title) : []),
    'General application',
  ]);

  const errors = {};
  const name = clean(body.name, 100);
  const email = clean(body.email, 150);
  const phone = clean(body.phone, 20).replace(/[\s-]/g, '');
  const position = clean(body.position, 120);
  const years = Number(body.expYears);
  const months = Number(body.expMonths);
  const cover = clean(body.cover, 3000);
  if (name.length < 2) errors.name = 'Please enter your full name.';
  if (!EMAIL_RE.test(email)) errors.email = 'Please enter a valid email address.';
  if (!PHONE_RE.test(phone)) errors.phone = 'Please enter a valid 10-digit mobile number.';
  if (!allowed.has(position)) errors.position = 'Please choose a position.';
  if (!Number.isInteger(years) || years < 0 || years > 60) errors.expYears = 'Choose years of experience.';
  if (!Number.isInteger(months) || months < 0 || months > 11) errors.expMonths = 'Choose months of experience.';
  if (cover.length < 10) errors.cover = 'Please write at least 10 characters.';
  if (body.consent !== true) errors.consent = 'Please agree so the school can contact you.';

  let pdf = null;
  try {
    pdf = Buffer.from(String(body.resume?.data || ''), 'base64');
  } catch {
    pdf = null;
  }
  if (!pdf || !pdf.length) errors.resume = 'Please attach your CV as a PDF.';
  else if (pdf.length > 5 * 1048576) errors.resume = 'The CV must be 5 MB or smaller.';
  else if (pdf.subarray(0, 5).toString('latin1') !== '%PDF-') errors.resume = 'The CV must be a PDF file.';

  if (Object.keys(errors).length) return json(res, 400, { error: 'Please correct the highlighted fields.', fields: errors });

  const item = await store.addApplication(
    {
      name,
      email,
      phone,
      position,
      experience: { years, months },
      cover,
      resumeName: clean(body.resume?.name, 120) || 'cv.pdf',
    },
    pdf,
  );
  recent.push(now);
  applyLog.set(ip, recent);
  console.log(`[careers] New application ${item.id} — ${position}`);
  // Send emails in the background so the applicant isn't kept waiting
  notifyApplication(item).catch((e) => console.error('[careers] email error', e));
  return json(res, 201, { ok: true, reference: item.id.slice(-6).toUpperCase() });
}

async function api(req, res, url) {
  const p = url.pathname;
  const m = req.method;
  // Behind nginx every request comes from 127.0.0.1; with TRUST_PROXY=true use the visitor's address
  // that nginx puts in X-Real-IP, so rate limits apply per visitor and not to the whole site.
  const ip = (process.env.TRUST_PROXY === 'true' && String(req.headers['x-real-ip'] || '').trim()) || req.socket.remoteAddress || '';

  if (p === '/api/content' && m === 'GET') return json(res, 200, await store.getContent());
  if (p === '/api/careers/apply' && m === 'POST') return handleApply(req, res, ip);
  if (p === '/api/admissions/enquiry' && m === 'POST') return handleEnquiry(req, res, ip);
  if (p === '/api/contact/feedback' && m === 'POST') return handleFeedback(req, res, ip);

  if (p === '/api/admin/login' && m === 'POST') {
    if (!loginAllowed(ip)) return json(res, 429, { error: 'Too many attempts. Try again in 10 minutes.' });
    const { password } = await readJsonBody(req, 10000);
    if (!password || !passwordMatches(password)) {
      noteFailure(ip);
      return json(res, 401, { error: 'Incorrect password' });
    }
    attempts.delete(ip);
    return json(res, 200, { token: makeToken(), expiresInHours: TOKEN_HOURS, defaultPassword: PASSWORD === DEFAULT_PASSWORD });
  }

  if (!p.startsWith('/api/admin/')) return json(res, 404, { error: 'Not found' });
  if (!isAuthed(req)) return json(res, 401, { error: 'Please sign in again' });
  if (await handleReminderRoutes(p, m, req, res, { json, readJsonBody })) return; // REMINDERS

  if (p === '/api/admin/content' && m === 'PUT') {
    const body = await readJsonBody(req);
    const problem = validateContent(body);
    if (problem) return json(res, 400, { error: problem });
    return json(res, 200, await store.saveContent(body));
  }
  if (p === '/api/admin/media' && m === 'GET') return json(res, 200, await store.getMedia());
  if (p === '/api/admin/upload' && m === 'POST') {
    const name = (url.searchParams.get('name') || 'upload').slice(0, 120);
    const buf = await readBody(req, 80 * 1048576);
    if (!buf.length) return json(res, 400, { error: 'Empty file' });
    const isVideo = store.sniffType(buf)?.kind === 'video';
    if (!isVideo && buf.length > 15 * 1048576) return json(res, 413, { error: 'Images must be under 15 MB' });
    return json(res, 201, await store.addMediaFile(buf, { name, alt: url.searchParams.get('alt') || '' }));
  }
  // Change a photo everywhere it is used (Media library › Change)
  const replaceMatch = p.match(/^\/api\/admin\/media\/([a-f0-9]{10})\/replace$/);
  if (replaceMatch && m === 'POST') {
    const buf = await readBody(req, 80 * 1048576);
    if (!buf.length) return json(res, 400, { error: 'Empty file' });
    if (store.sniffType(buf)?.kind !== 'video' && buf.length > 15 * 1048576) return json(res, 413, { error: 'Images must be under 15 MB' });
    try {
      return json(res, 200, await store.replaceMediaFile(replaceMatch[1], buf, { name: (url.searchParams.get('name') || '').slice(0, 120) }));
    } catch (err) {
      return json(res, err.status || 500, { error: err.message });
    }
  }
  const mediaMatch = p.match(/^\/api\/admin\/media\/([a-f0-9]{10})$/);
  if (mediaMatch && m === 'PATCH') {
    const { alt, name } = await readJsonBody(req, 10000);
    let updated = null;
    await store.updateMedia((list) =>
      list.map((it) => {
        if (it.id !== mediaMatch[1]) return it;
        updated = { ...it, ...(alt !== undefined && { alt: String(alt).slice(0, 300) }), ...(name !== undefined && { name: String(name).slice(0, 120) }) };
        return updated;
      }),
    );
    return updated ? json(res, 200, updated) : json(res, 404, { error: 'Not found' });
  }
  if (mediaMatch && m === 'DELETE') {
    const removed = await store.deleteMedia(mediaMatch[1]);
    return removed ? json(res, 200, { ok: true }) : json(res, 404, { error: 'Not found' });
  }
  if (p === '/api/admin/import-tsg' && m === 'POST') {
    runImport().catch((e) => console.error('[import]', e));
    return json(res, 202, importState);
  }
  if (p === '/api/admin/import-tsg' && m === 'GET') return json(res, 200, importState);
  if (p === '/api/admin/applications' && m === 'GET') return json(res, 200, await store.getApplications());
  if (p === '/api/admin/mail/status' && m === 'GET') return json(res, 200, mailStatus(url.searchParams.get('account') || undefined));
  if (p === '/api/admin/enquiries' && m === 'GET') return json(res, 200, await store.getEnquiries());
  const enqMatch = p.match(/^\/api\/admin\/enquiries\/([a-z0-9]{8,20})(\/notify)?$/);
  if (enqMatch && enqMatch[2] && m === 'POST') {
    const enq = (await store.getEnquiries()).find((e) => e.id === enqMatch[1]);
    if (!enq) return json(res, 404, { error: 'Not found' });
    return json(res, 200, await notifyEnquiry(enq, { staff: true, parent: false }));
  }
  if (enqMatch && !enqMatch[2] && m === 'PATCH') {
    const { status, notes, followUp } = await readJsonBody(req, 20000);
    const STATUSES = ['new', 'contacted', 'follow-up', 'visited', 'admitted', 'closed'];
    if (status !== undefined && !STATUSES.includes(status)) return json(res, 400, { error: 'Unknown status.' });
    if (followUp !== undefined && followUp !== '' && !/^\d{4}-\d{2}-\d{2}$/.test(String(followUp))) return json(res, 400, { error: 'Follow-up date must be a date.' });
    let updated = null;
    const now = new Date().toISOString();
    await store.updateEnquiries((list) =>
      list.map((e) => {
        if (e.id !== enqMatch[1]) return e;
        updated = { ...e };
        if (status !== undefined && status !== e.status) {
          updated.status = status;
          updated.statusChangedAt = now;
          updated.history = [...(Array.isArray(e.history) ? e.history : []), { status, from: e.status, at: now }].slice(-50);
        }
        if (notes !== undefined) updated.notes = String(notes).slice(0, 2000);
        if (followUp !== undefined) updated.followUp = String(followUp);
        updated.updatedAt = now;
        return updated;
      }),
    );
    return updated ? json(res, 200, updated) : json(res, 404, { error: 'Not found' });
  }
  if (enqMatch && !enqMatch[2] && m === 'DELETE') {
    const removed = await store.deleteEnquiry(enqMatch[1]);
    return removed ? json(res, 200, { ok: true }) : json(res, 404, { error: 'Not found' });
  }
  if (p === '/api/admin/feedback' && m === 'GET') return json(res, 200, await store.getFeedback());
  const fbMatch = p.match(/^\/api\/admin\/feedback\/([a-z0-9]{8,20})(\/notify)?$/);
  if (fbMatch && fbMatch[2] && m === 'POST') {
    const fb = (await store.getFeedback()).find((e) => e.id === fbMatch[1]);
    if (!fb) return json(res, 404, { error: 'Not found' });
    return json(res, 200, await notifyFeedback(fb, { staff: true, parent: false }));
  }
  if (fbMatch && !fbMatch[2] && m === 'PATCH') {
    const { status, notes } = await readJsonBody(req, 20000);
    let updated = null;
    await store.updateFeedback((list) =>
      list.map((e) => {
        if (e.id !== fbMatch[1]) return e;
        updated = { ...e, ...(FEEDBACK_STATUSES.includes(status) && { status }), ...(notes !== undefined && { notes: String(notes).slice(0, 2000) }) };
        return updated;
      }),
    );
    return updated ? json(res, 200, updated) : json(res, 404, { error: 'Not found' });
  }
  if (fbMatch && !fbMatch[2] && m === 'DELETE') {
    const removed = await store.deleteFeedback(fbMatch[1]);
    return removed ? json(res, 200, { ok: true }) : json(res, 404, { error: 'Not found' });
  }
  if (p === '/api/admin/mail/test' && m === 'POST') {
    const { to, account } = await readJsonBody(req, 10000);
    if (!isEmail(to)) return json(res, 400, { error: 'Enter a valid email address to send the test to.' });
    try {
      await sendMail({
        account: MAIL_ACCOUNTS.includes(account) ? account : undefined,
        to: [to],
        subject: 'Test email from the TSG website',
        text: 'This is a test email from the Times Scholars Gurukul website admin panel. Email sending is working.',
        html: '<p style="font-family:Arial,sans-serif">This is a test email from the <strong>Times Scholars Gurukul</strong> website admin panel.</p><p style="font-family:Arial,sans-serif">Email sending is working. ✔</p>',
      });
      return json(res, 200, { ok: true });
    } catch (err) {
      return json(res, 502, { error: String(err.message || err) });
    }
  }
  const appMatch = p.match(/^\/api\/admin\/applications\/([a-z0-9]{8,20})(\/resume|\/notify)?$/);
  if (appMatch && appMatch[2] === '/notify' && m === 'POST') {
    const app = (await store.getApplications()).find((a) => a.id === appMatch[1]);
    if (!app) return json(res, 404, { error: 'Not found' });
    const saved = await notifyApplication(app, { hr: true, applicant: false });
    return json(res, 200, saved);
  }
  if (appMatch && appMatch[2] === '/resume' && m === 'GET') {
    const app = (await store.getApplications()).find((a) => a.id === appMatch[1]);
    if (!app) return json(res, 404, { error: 'Not found' });
    const file = store.applicationFilePath(app);
    if (!fs.existsSync(file)) return json(res, 404, { error: 'CV file missing' });
    res.writeHead(200, {
      'Content-Type': 'application/pdf',
      'Content-Disposition': `attachment; filename="${app.name.replace(/[^\w .-]/g, '_')} - CV.pdf"`,
      'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff',
    });
    return fs.createReadStream(file).pipe(res);
  }
  if (appMatch && !appMatch[2] && m === 'PATCH') {
    const { status, notes } = await readJsonBody(req, 20000);
    const STATUSES = ['new', 'reviewed', 'shortlisted', 'rejected', 'hired'];
    let updated = null;
    await store.updateApplications((list) =>
      list.map((a) => {
        if (a.id !== appMatch[1]) return a;
        updated = { ...a, ...(STATUSES.includes(status) && { status }), ...(notes !== undefined && { notes: String(notes).slice(0, 2000) }) };
        return updated;
      }),
    );
    return updated ? json(res, 200, updated) : json(res, 404, { error: 'Not found' });
  }
  if (appMatch && !appMatch[2] && m === 'DELETE') {
    const removed = await store.deleteApplication(appMatch[1]);
    return removed ? json(res, 200, { ok: true }) : json(res, 404, { error: 'Not found' });
  }
  if (p === '/api/admin/backups' && m === 'GET') return json(res, 200, await store.listBackups());
  if (p === '/api/admin/backups/restore' && m === 'POST') {
    const { id } = await readJsonBody(req, 10000);
    return json(res, 200, await store.restoreBackup(id));
  }
  return json(res, 404, { error: 'Not found' });
}

/* ---------------- server ---------------- */

const server = http.createServer();
// REMINDERS: daily follow-up email for the admissions counsellor (see server/reminders.mjs)
startReminders({
  store,
  // Reminders go to the admissions team, so they are sent from the admissions mailbox (SMTP_ADMISSIONS_*)
  sendMail: (opts) => sendMail({ account: 'admissions', ...opts }),
  mailConfigured: () => mailConfigured('admissions'),
  isEmail, publicUrl: () => process.env.PUBLIC_URL || `http://localhost:${PORT}` });
let vite = null;

if (!PROD) {
  const { createServer } = await import('vite');
  vite = await createServer({ root: ROOT, server: { middlewareMode: true, hmr: { server } }, appType: 'spa' });
} else if (!fs.existsSync(path.join(DIST, 'index.html'))) {
  console.error('No production build found. Run "npm run build" first, or use "npm run dev".');
  process.exit(1);
}

server.on('request', async (req, res) => {
  const url = new URL(req.url, 'http://localhost');
  try {
    if (url.pathname.startsWith('/api/')) return await api(req, res, url);

    if (url.pathname.startsWith('/uploads/')) {
      const file = safeJoin(store.UPLOAD_DIR, url.pathname.slice('/uploads'.length));
      return file ? serveFile(req, res, file, 'public, max-age=86400') : send(res, 400, 'Bad path');
    }

    if (vite) return vite.middlewares(req, res, () => send(res, 404, 'Not found'));

    // Production: static files from /dist, otherwise the SPA shell
    const file = url.pathname !== '/' && safeJoin(DIST, url.pathname);
    if (file && fs.existsSync(file) && fs.statSync(file).isFile()) {
      return serveFile(req, res, file, url.pathname.startsWith('/assets/') ? 'public, max-age=31536000, immutable' : 'no-cache');
    }
    return serveFile(req, res, path.join(DIST, 'index.html'));
  } catch (err) {
    console.error(err);
    if (!res.headersSent) json(res, err.status || 500, { error: err.status ? err.message : 'Server error' });
  }
});

server.listen(PORT, () => {
  console.log(`\n  TSG website  →  http://localhost:${PORT}`);
  console.log(`  Admin panel  →  http://localhost:${PORT}/admin`);
  const si = store.storageInfo;
  console.log(si.kind === 'postgres' ? `  Data         →  PostgreSQL (${si.target})` : '  Data         →  JSON files in server/ (set DATABASE_URL in .env to use PostgreSQL)');
  const { careerJobs, ...converted } = si.upgraded || {};
  if (Object.keys(converted).length) {
    console.log(`  Database tables converted to one column per field: ${Object.entries(converted).map(([k, v]) => `${k} ${v}`).join(', ')}`);
    console.log('  (the previous tables were kept as *_old_json — they can be deleted once you are happy)');
  }
  if (careerJobs !== undefined) console.log(`  Careers page moved to its own tables (tsg_career_settings, tsg_career_jobs): ${careerJobs} job openings`);
  if (si.imported && Object.keys(si.imported).length) {
    console.log(`  Copied existing data into the database: ${Object.entries(si.imported).map(([k, v]) => `${k} ${v}`).join(', ')}`);
    console.log('  (the JSON files were left as they are, as a backup)');
  }
  if (PASSWORD === DEFAULT_PASSWORD) console.log(`  Admin password: ${DEFAULT_PASSWORD}  (set ADMIN_PASSWORD in .env to change it)\n`);

  // First run: pull the school's photos from tsggurukul.com into the media library
  let lastVersion = 0;
  try {
    lastVersion = JSON.parse(fs.readFileSync(IMPORT_FLAG, 'utf8')).version || 1;
  } catch {
    /* never imported */
  }
  if (process.env.AUTO_IMPORT !== 'false' && lastVersion < IMPORT_VERSION) {
    console.log('  Importing images from tsggurukul.com in the background…');
    runImport()
      .then((s) => {
        // Only mark as done if something arrived; a fully offline first run will retry next start.
        if (s.ok + s.skipped > 0) fs.writeFileSync(IMPORT_FLAG, JSON.stringify({ version: IMPORT_VERSION, at: s.finishedAt, ok: s.ok, failed: s.failed.length }, null, 2));
      })
      .catch((e) => console.error('[import]', e));
  }
});
