// Minimal SMTP mailer — no dependencies. Works with Google Workspace / Gmail (smtp.gmail.com) and any
// standard SMTP provider. Supports implicit TLS (port 465) and STARTTLS (port 587), AUTH LOGIN/PLAIN,
// HTML + plain-text bodies and file attachments.
//
// Configure in .env (never in the admin panel — the password must not be reachable from the website):
//   SMTP_HOST=smtp.gmail.com
//   SMTP_PORT=465
//   SMTP_USER=career@netgurukul.in
//   SMTP_PASS=<16-character Google app password>
//   MAIL_FROM=career@netgurukul.in          (optional, defaults to SMTP_USER)
//   MAIL_FROM_NAME=Times Scholars Gurukul    (optional)
import net from 'node:net';
import tls from 'node:tls';
import os from 'node:os';
import crypto from 'node:crypto';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadEnv } from './env.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

const CRLF = '\r\n';
const TIMEOUT_MS = 25000;

/**
 * Each website form sends from its own Google Workspace mailbox:
 *   careers    → SMTP_CAREERS_USER / SMTP_CAREERS_PASS      (job applications)
 *   admissions → SMTP_ADMISSIONS_USER / SMTP_ADMISSIONS_PASS (admission enquiries)
 *   feedback   → SMTP_FEEDBACK_USER / SMTP_FEEDBACK_PASS     (feedback & grievances, test emails)
 * A form whose own pair is blank falls back to the shared SMTP_USER / SMTP_PASS, if set.
 */
export const MAIL_ACCOUNTS = ['careers', 'admissions', 'feedback'];

export function mailConfig(account) {
  // Re-read mail settings from .env each time, so changes apply without restarting the server
  loadEnv(ROOT, { override: true, only: /^(SMTP_|MAIL_)/ });
  const env = process.env;
  const port = Number(env.SMTP_PORT) || 465;
  const key = MAIL_ACCOUNTS.includes(account) ? account.toUpperCase() : null;
  const ownUser = key ? (env[`SMTP_${key}_USER`] || '').trim() : '';
  const ownPass = key ? (env[`SMTP_${key}_PASS`] || '').replace(/\s+/g, '') : '';
  const own = Boolean(ownUser && ownPass);
  const user = own ? ownUser : (env.SMTP_USER || '').trim();
  return {
    account: own ? account : 'shared',
    host: (env.SMTP_HOST || 'smtp.gmail.com').trim(),
    port,
    secure: env.SMTP_SECURE ? env.SMTP_SECURE === 'true' : port === 465,
    user,
    pass: own ? ownPass : (env.SMTP_PASS || '').replace(/\s+/g, ''), // Google shows app passwords in groups of 4
    // A form's own mailbox always sends as itself (Gmail rewrites any other From anyway)
    from: own ? ownUser : (env.MAIL_FROM || user).trim(),
    fromName: (env.MAIL_FROM_NAME || 'Times Scholars Gurukul').trim(),
    rejectUnauthorized: env.SMTP_TLS_REJECT_UNAUTHORIZED !== 'false',
  };
}

export const mailConfigured = (account) => {
  const c = mailConfig(account);
  return Boolean(c.host && c.user && c.pass && c.from);
};

/** Safe summary for the admin panel (never includes the password). */
export function mailStatus(account) {
  const c = mailConfig(account);
  const key = MAIL_ACCOUNTS.includes(account) ? `SMTP_${account.toUpperCase()}` : 'SMTP';
  return {
    configured: mailConfigured(account),
    host: c.host,
    port: c.port,
    user: c.user,
    from: c.from,
    fromName: c.fromName,
    account: c.account,
    envKeys: { user: `${key}_USER`, pass: `${key}_PASS` },
  };
}

/* ---------------- helpers ---------------- */

const EMAIL_RE = /^[^\s@<>"',;]+@[^\s@<>"',;]+\.[^\s@<>"',;]{2,}$/;
export const isEmail = (e) => EMAIL_RE.test(String(e || '').trim());
const noBreaks = (s) => String(s ?? '').replace(/[\r\n]+/g, ' ').trim(); // header-injection guard
const encodeWord = (s) => (/^[\x20-\x7e]*$/.test(s) ? s : `=?UTF-8?B?${Buffer.from(s, 'utf8').toString('base64')}?=`);
const addr = (email, name) => (name ? `"${encodeWord(noBreaks(name).replace(/"/g, "'"))}" <${email}>` : `<${email}>`);
const b64lines = (buf) => buf.toString('base64').replace(/.{1,76}/g, (l) => l + CRLF);

function buildMessage({ from, fromName, to, replyTo, subject, text, html, attachments = [] }) {
  const boundaryMixed = `mixed_${crypto.randomBytes(12).toString('hex')}`;
  const boundaryAlt = `alt_${crypto.randomBytes(12).toString('hex')}`;
  const domain = from.split('@')[1] || 'localhost';
  const headers = [
    `From: ${addr(from, fromName)}`,
    `To: ${to.map((t) => addr(t)).join(', ')}`,
    ...(replyTo ? [`Reply-To: ${addr(replyTo.email, replyTo.name)}`] : []),
    `Subject: ${encodeWord(noBreaks(subject))}`,
    `Date: ${new Date().toUTCString().replace('GMT', '+0000')}`,
    `Message-ID: <${crypto.randomBytes(16).toString('hex')}@${domain}>`,
    'MIME-Version: 1.0',
    // Marks these as automatic notifications (helps mail providers classify them, stops auto-reply loops)
    'Auto-Submitted: auto-generated',
    'X-Auto-Response-Suppress: All',
    `Content-Type: multipart/mixed; boundary="${boundaryMixed}"`,
  ];
  const parts = [
    `--${boundaryMixed}`,
    `Content-Type: multipart/alternative; boundary="${boundaryAlt}"`,
    '',
    `--${boundaryAlt}`,
    'Content-Type: text/plain; charset=UTF-8',
    'Content-Transfer-Encoding: base64',
    '',
    b64lines(Buffer.from(text || '', 'utf8')),
    `--${boundaryAlt}`,
    'Content-Type: text/html; charset=UTF-8',
    'Content-Transfer-Encoding: base64',
    '',
    b64lines(Buffer.from(html || '', 'utf8')),
    `--${boundaryAlt}--`,
    '',
  ];
  for (const a of attachments) {
    const name = encodeWord(noBreaks(a.filename).replace(/"/g, "'"));
    parts.push(
      `--${boundaryMixed}`,
      `Content-Type: ${a.contentType || 'application/octet-stream'}; name="${name}"`,
      'Content-Transfer-Encoding: base64',
      `Content-Disposition: attachment; filename="${name}"`,
      '',
      b64lines(a.content),
    );
  }
  parts.push(`--${boundaryMixed}--`, '');
  return headers.join(CRLF) + CRLF + CRLF + parts.join(CRLF);
}

/* ---------------- SMTP conversation ---------------- */

class SmtpSession {
  constructor(socket) {
    this.attach(socket);
  }

  attach(socket) {
    this.socket = socket;
    this.buffer = '';
    this.waiters = [];
    this.lines = [];
    socket.setEncoding('utf8');
    socket.setTimeout(TIMEOUT_MS, () => socket.destroy(new Error('SMTP connection timed out')));
    socket.on('data', (chunk) => {
      this.buffer += chunk;
      let i;
      while ((i = this.buffer.indexOf('\n')) >= 0) {
        const line = this.buffer.slice(0, i).replace(/\r$/, '');
        this.buffer = this.buffer.slice(i + 1);
        this.lines.push(line);
        // A reply is complete on a line like "250 OK" (code + space)
        if (/^\d{3} /.test(line) || /^\d{3}$/.test(line)) {
          const reply = { code: Number(line.slice(0, 3)), text: this.lines.join('\n') };
          this.lines = [];
          this.waiters.shift()?.resolve(reply);
        }
      }
    });
    socket.on('error', (err) => this.waiters.splice(0).forEach((w) => w.reject(err)));
    socket.on('close', () => this.waiters.splice(0).forEach((w) => w.reject(new Error('SMTP connection closed'))));
  }

  read() {
    return new Promise((resolve, reject) => this.waiters.push({ resolve, reject }));
  }

  async cmd(line, expect, hide = false) {
    const p = this.read();
    this.socket.write(line + CRLF);
    const reply = await p;
    if (!expect.includes(reply.code)) {
      const shown = hide ? '(credentials)' : line.split(' ')[0];
      throw Object.assign(new Error(`SMTP ${shown} failed: ${reply.text.replace(/\s+/g, ' ').slice(0, 200)}`), { code: reply.code });
    }
    return reply;
  }
}

function connect(c) {
  return new Promise((resolve, reject) => {
    const opts = { host: c.host, port: c.port, servername: c.host, rejectUnauthorized: c.rejectUnauthorized };
    const socket = c.secure ? tls.connect(opts) : net.connect({ host: c.host, port: c.port });
    const ready = c.secure ? 'secureConnect' : 'connect';
    socket.once(ready, () => resolve(socket));
    socket.once('error', reject);
    socket.setTimeout(TIMEOUT_MS, () => socket.destroy(new Error(`Could not reach ${c.host}:${c.port}`)));
  });
}

function upgradeToTls(socket, c) {
  return new Promise((resolve, reject) => {
    socket.removeAllListeners('data');
    socket.removeAllListeners('error');
    socket.removeAllListeners('close');
    const secure = tls.connect({ socket, servername: c.host, rejectUnauthorized: c.rejectUnauthorized });
    secure.once('secureConnect', () => resolve(secure));
    secure.once('error', reject);
  });
}

/**
 * Send one email. `to` is an array of addresses.
 * Resolves with { accepted: [...] } or rejects with an Error whose message is safe to show an admin.
 */
export async function sendMail({ account, to, replyTo, subject, text, html, attachments }) {
  const c = mailConfig(account);
  if (!mailConfigured(account)) {
    const k = MAIL_ACCOUNTS.includes(account) ? `SMTP_${account.toUpperCase()}` : 'SMTP';
    throw new Error(`Email is not set up yet (add ${k}_USER and ${k}_PASS to .env).`);
  }
  const recipients = [...new Set((to || []).map((t) => String(t).trim()).filter(isEmail))];
  if (!recipients.length) throw new Error('No valid recipient address.');
  if (!isEmail(c.from)) throw new Error('MAIL_FROM / SMTP_USER is not a valid email address.');

  const message = buildMessage({ from: c.from, fromName: c.fromName, to: recipients, replyTo, subject, text, html, attachments });
  const helo = (os.hostname() || 'localhost').replace(/[^a-zA-Z0-9.-]/g, '') || 'localhost';

  let socket = await connect(c);
  const s = new SmtpSession(socket);
  try {
    const greeting = await s.read();
    if (greeting.code !== 220) throw new Error(`SMTP server refused the connection: ${greeting.text.slice(0, 160)}`);
    let ehlo = await s.cmd(`EHLO ${helo}`, [250]);

    if (!c.secure) {
      if (!/STARTTLS/i.test(ehlo.text)) throw new Error('The mail server does not offer STARTTLS; refusing to send the password unencrypted.');
      await s.cmd('STARTTLS', [220]);
      socket = await upgradeToTls(socket, c);
      s.attach(socket);
      ehlo = await s.cmd(`EHLO ${helo}`, [250]);
    }

    if (/AUTH[ =][^\n]*PLAIN/i.test(ehlo.text)) {
      const token = Buffer.from(`\0${c.user}\0${c.pass}`, 'utf8').toString('base64');
      await s.cmd(`AUTH PLAIN ${token}`, [235], true);
    } else {
      await s.cmd('AUTH LOGIN', [334]);
      await s.cmd(Buffer.from(c.user, 'utf8').toString('base64'), [334], true);
      await s.cmd(Buffer.from(c.pass, 'utf8').toString('base64'), [235], true);
    }

    await s.cmd(`MAIL FROM:<${c.from}>`, [250]);
    for (const r of recipients) await s.cmd(`RCPT TO:<${r}>`, [250, 251]);
    await s.cmd('DATA', [354]);
    // Dot-stuffing: lines starting with "." get an extra "."
    const body = message.replace(/\r?\n/g, CRLF).replace(/^\./gm, '..');
    await s.cmd(`${body}${CRLF}.`, [250]);
    await s.cmd('QUIT', [221]).catch(() => {});
    return { accepted: recipients };
  } catch (err) {
    if (err.code === 535 || /535|Username and Password not accepted|BadCredentials/i.test(err.message)) {
      throw new Error('The mail server rejected the login. For Google Workspace, use an App Password (not the normal password) in SMTP_PASS.');
    }
    throw err;
  } finally {
    socket.destroy();
  }
}

/* ---------------- email templates ---------------- */

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[ch]);
const exp = (a) => `${a.experience?.years || 0} yr ${a.experience?.months || 0} mo`;

function layout(title, bodyHtml) {
  return `<!doctype html><html><body style="margin:0;background:#f4f4ef;font-family:Arial,Helvetica,sans-serif;color:#26372f">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f4f4ef;padding:24px 0"><tr><td align="center">
<table role="presentation" width="600" cellpadding="0" cellspacing="0" style="max-width:600px;width:100%;background:#ffffff;border-top:4px solid #b68b43">
<tr><td style="background:#244b39;padding:18px 28px;color:#ffffff;font-family:Georgia,serif;font-size:18px;letter-spacing:2px">TIMES SCHOLARS GURUKUL</td></tr>
<tr><td style="padding:28px">
<h1 style="margin:0 0 16px;font-family:Georgia,serif;font-weight:normal;font-size:24px;color:#142d25">${esc(title)}</h1>
${bodyHtml}
</td></tr>
<tr><td style="padding:16px 28px;background:#f7f7f2;font-size:12px;color:#5d6a62">Times Scholars Gurukul · Khandagiri, Bhubaneswar, Odisha</td></tr>
</table></td></tr></table></body></html>`;
}

const row = (k, v) => `<tr><td style="padding:8px 12px 8px 0;color:#5d6a62;font-size:13px;white-space:nowrap;vertical-align:top">${esc(k)}</td><td style="padding:8px 0;font-size:14px;font-weight:bold">${v}</td></tr>`;

export function hrEmail(app, { adminUrl }) {
  const subject = `New job application: ${app.position} — ${app.name}`;
  const text = [
    `New job application received on the TSG website.`,
    '',
    `Position:   ${app.position}`,
    `Name:       ${app.name}`,
    `Email:      ${app.email}`,
    `Phone:      ${app.phone}`,
    `Experience: ${exp(app)}`,
    `Reference:  ${app.id.slice(-6).toUpperCase()}`,
    `Received:   ${new Date(app.createdAt).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' })}`,
    '',
    'Cover letter:',
    app.cover,
    '',
    `The CV is attached. Reply to this email to contact the applicant directly.`,
    adminUrl ? `Review in the admin panel: ${adminUrl}` : '',
  ].join('\n');
  const html = layout(
    'New job application',
    `<p style="margin:0 0 16px;font-size:14px">A new application was submitted on the Careers page.</p>
<table role="presentation" cellpadding="0" cellspacing="0">
${row('Position', esc(app.position))}
${row('Name', esc(app.name))}
${row('Email', `<a href="mailto:${esc(app.email)}" style="color:#244b39">${esc(app.email)}</a>`)}
${row('Phone', `<a href="tel:${esc(app.phone)}" style="color:#244b39">${esc(app.phone)}</a>`)}
${row('Experience', esc(exp(app)))}
${row('Reference', esc(app.id.slice(-6).toUpperCase()))}
</table>
<p style="margin:20px 0 6px;font-size:13px;color:#5d6a62">Cover letter / comments</p>
<div style="padding:12px 14px;background:#f7f7f2;border-left:3px solid #b68b43;font-size:14px;line-height:1.55;white-space:pre-wrap">${esc(app.cover)}</div>
<p style="margin:20px 0 0;font-size:13px;color:#5d6a62">The CV is attached. Reply to this email to contact the applicant directly.</p>
${adminUrl ? `<p style="margin:20px 0 0"><a href="${esc(adminUrl)}" style="display:inline-block;background:#244b39;color:#ffffff;text-decoration:none;padding:10px 18px;font-weight:bold;font-size:14px">Open in admin panel</a></p>` : ''}`,
  );
  return { subject, text, html };
}

export function applicantEmail(app, { message, contactEmail, contactPhone }) {
  const subject = `We received your application — ${app.position} at Times Scholars Gurukul`;
  const first = app.name.split(/\s+/)[0] || app.name;
  const intro = (message || '').trim() || 'Thank you for applying. Our HR team will review your application and contact you if you are shortlisted.';
  const text = [
    `Dear ${first},`,
    '',
    intro,
    '',
    `Position: ${app.position}`,
    `Reference number: ${app.id.slice(-6).toUpperCase()}`,
    '',
    contactEmail || contactPhone ? `Questions? ${[contactEmail, contactPhone && `+91 ${contactPhone}`].filter(Boolean).join(' · ')}` : '',
    '',
    'Warm regards,',
    'HR Team, Times Scholars Gurukul',
  ].join('\n');
  const html = layout(
    'Application received',
    `<p style="margin:0 0 14px;font-size:15px">Dear ${esc(first)},</p>
<p style="margin:0 0 18px;font-size:15px;line-height:1.6;white-space:pre-wrap">${esc(intro)}</p>
<table role="presentation" cellpadding="0" cellspacing="0">
${row('Position', esc(app.position))}
${row('Reference number', esc(app.id.slice(-6).toUpperCase()))}
</table>
${contactEmail || contactPhone ? `<p style="margin:20px 0 0;font-size:14px">Questions? ${contactEmail ? `<a href="mailto:${esc(contactEmail)}" style="color:#244b39">${esc(contactEmail)}</a>` : ''}${contactEmail && contactPhone ? ' · ' : ''}${contactPhone ? `+91 ${esc(contactPhone)}` : ''}</p>` : ''}
<p style="margin:24px 0 0;font-size:14px">Warm regards,<br><strong>HR Team, Times Scholars Gurukul</strong></p>`,
  );
  return { subject, text, html };
}

export function enquiryStaffEmail(enq, { adminUrl }) {
  const ref = enq.id.slice(-6).toUpperCase();
  const subject = `New admission enquiry: ${enq.classApplying} — ${enq.studentName}`;
  const text = [
    'New admission enquiry received on the TSG website.',
    '',
    `Class:            ${enq.classApplying}`,
    `Student:          ${enq.studentName}`,
    `Parent/guardian:  ${enq.parentName}`,
    `Phone:            ${enq.phone}`,
    `Email:            ${enq.email}`,
    `Reference:        ${ref}`,
    `Received:         ${new Date(enq.createdAt).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' })}`,
    '',
    'Message:',
    enq.message || '(none)',
    '',
    'Reply to this email to contact the parent directly.',
    adminUrl ? `Review in the admin panel: ${adminUrl}` : '',
  ].join('\n');
  const html = layout(
    'New admission enquiry',
    `<p style="margin:0 0 16px;font-size:14px">A parent submitted the admission enquiry form.</p>
<table role="presentation" cellpadding="0" cellspacing="0">
${row('Class', esc(enq.classApplying))}
${row('Student', esc(enq.studentName))}
${row('Parent / guardian', esc(enq.parentName))}
${row('Phone', `<a href="tel:${esc(enq.phone)}" style="color:#244b39">${esc(enq.phone)}</a>`)}
${row('Email', `<a href="mailto:${esc(enq.email)}" style="color:#244b39">${esc(enq.email)}</a>`)}
${row('Reference', esc(ref))}
</table>
<p style="margin:20px 0 6px;font-size:13px;color:#5d6a62">Message</p>
<div style="padding:12px 14px;background:#f7f7f2;border-left:3px solid #b68b43;font-size:14px;line-height:1.55;white-space:pre-wrap">${esc(enq.message || '(none)')}</div>
<p style="margin:20px 0 0;font-size:13px;color:#5d6a62">Reply to this email to contact the parent directly.</p>
${adminUrl ? `<p style="margin:20px 0 0"><a href="${esc(adminUrl)}" style="display:inline-block;background:#244b39;color:#ffffff;text-decoration:none;padding:10px 18px;font-weight:bold;font-size:14px">Open in admin panel</a></p>` : ''}`,
  );
  return { subject, text, html };
}

export function enquiryParentEmail(enq, { message, contactEmail, contactPhone }) {
  const ref = enq.id.slice(-6).toUpperCase();
  const subject = `We received your admission enquiry — Times Scholars Gurukul`;
  const intro = (message || '').trim() || 'Thank you for your interest in Times Scholars Gurukul. Our admissions team will contact you shortly.';
  const text = [
    `Dear ${enq.parentName},`,
    '',
    intro,
    '',
    `Student: ${enq.studentName}`,
    `Class: ${enq.classApplying}`,
    `Reference number: ${ref}`,
    '',
    contactEmail || contactPhone ? `Questions? ${[contactEmail, contactPhone && `+91 ${contactPhone}`].filter(Boolean).join(' · ')}` : '',
    '',
    'Warm regards,',
    'Admissions Office, Times Scholars Gurukul',
  ].join('\n');
  const html = layout(
    'Enquiry received',
    `<p style="margin:0 0 14px;font-size:15px">Dear ${esc(enq.parentName)},</p>
<p style="margin:0 0 18px;font-size:15px;line-height:1.6;white-space:pre-wrap">${esc(intro)}</p>
<table role="presentation" cellpadding="0" cellspacing="0">
${row('Student', esc(enq.studentName))}
${row('Class', esc(enq.classApplying))}
${row('Reference number', esc(ref))}
</table>
${contactEmail || contactPhone ? `<p style="margin:20px 0 0;font-size:14px">Questions? ${contactEmail ? `<a href="mailto:${esc(contactEmail)}" style="color:#244b39">${esc(contactEmail)}</a>` : ''}${contactEmail && contactPhone ? ' · ' : ''}${contactPhone ? `+91 ${esc(contactPhone)}` : ''}</p>` : ''}
<p style="margin:24px 0 0;font-size:14px">Warm regards,<br><strong>Admissions Office, Times Scholars Gurukul</strong></p>`,
  );
  return { subject, text, html };
}

/* ---------------- Feedback & grievances ---------------- */

const fbLabel = (fb) => (fb.type === 'grievance' ? 'Grievance' : 'Feedback');

export function feedbackStaffEmail(fb, { adminUrl }) {
  const ref = fb.id.slice(-6).toUpperCase();
  const label = fbLabel(fb);
  const subject = `New ${label.toLowerCase()} from ${fb.name}: ${fb.subject}`;
  const student = [fb.studentName, fb.studentClass].filter(Boolean).join(' — ');
  const text = [
    `New ${label.toLowerCase()} received on the TSG website.`,
    '',
    `Type:        ${label}`,
    `Subject:     ${fb.subject}`,
    `From:        ${fb.name}${fb.relation ? ` (${fb.relation})` : ''}`,
    `Phone:       ${fb.phone || '—'}`,
    `Email:       ${fb.email}`,
    student ? `Student:     ${student}` : '',
    `Reference:   ${ref}`,
    `Received:    ${new Date(fb.createdAt).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' })}`,
    '',
    'Message:',
    fb.message,
    '',
    'Reply to this email to respond to the sender directly.',
    adminUrl ? `Review in the admin panel: ${adminUrl}` : '',
  ].filter((l) => l !== null).join('\n');
  const accent = fb.type === 'grievance' ? '#b5473a' : '#b68b43';
  const html = layout(
    `New ${label.toLowerCase()}`,
    `<p style="margin:0 0 16px"><span style="display:inline-block;padding:4px 10px;background:${accent};color:#fff;font-size:12px;font-weight:bold;letter-spacing:1px;text-transform:uppercase">${esc(label)}</span></p>
<table role="presentation" cellpadding="0" cellspacing="0">
${row('Subject', esc(fb.subject))}
${row('From', `${esc(fb.name)}${fb.relation ? ` <span style="font-weight:normal;color:#5d6a62">(${esc(fb.relation)})</span>` : ''}`)}
${fb.phone ? row('Phone', `<a href="tel:${esc(fb.phone)}" style="color:#244b39">${esc(fb.phone)}</a>`) : ''}
${row('Email', `<a href="mailto:${esc(fb.email)}" style="color:#244b39">${esc(fb.email)}</a>`)}
${student ? row('Student', esc(student)) : ''}
${row('Reference', esc(ref))}
</table>
<p style="margin:20px 0 6px;font-size:13px;color:#5d6a62">Message</p>
<div style="padding:12px 14px;background:#f7f7f2;border-left:3px solid ${accent};font-size:14px;line-height:1.55;white-space:pre-wrap">${esc(fb.message)}</div>
<p style="margin:20px 0 0;font-size:13px;color:#5d6a62">Reply to this email to respond to the sender directly.</p>
${adminUrl ? `<p style="margin:20px 0 0"><a href="${esc(adminUrl)}" style="display:inline-block;background:#244b39;color:#ffffff;text-decoration:none;padding:10px 18px;font-weight:bold;font-size:14px">Open in admin panel</a></p>` : ''}`,
  );
  return { subject, text, html };
}

export function feedbackParentEmail(fb, { message, contactEmail, contactPhone }) {
  const ref = fb.id.slice(-6).toUpperCase();
  const label = fbLabel(fb);
  const subject = `We received your ${label.toLowerCase()} — Times Scholars Gurukul`;
  const intro = (message || '').trim() || 'Thank you for writing to Times Scholars Gurukul. Your message has reached the school and will be reviewed by the concerned team.';
  const text = [
    `Dear ${fb.name},`,
    '',
    intro,
    '',
    `Type: ${label}`,
    `Subject: ${fb.subject}`,
    `Reference number: ${ref}`,
    '',
    contactEmail || contactPhone ? `Questions? ${[contactEmail, contactPhone && `+91 ${contactPhone}`].filter(Boolean).join(' · ')}` : '',
    '',
    'Warm regards,',
    'Times Scholars Gurukul',
  ].join('\n');
  const html = layout(
    `${label} received`,
    `<p style="margin:0 0 14px;font-size:15px">Dear ${esc(fb.name)},</p>
<p style="margin:0 0 18px;font-size:15px;line-height:1.6;white-space:pre-wrap">${esc(intro)}</p>
<table role="presentation" cellpadding="0" cellspacing="0">
${row('Type', esc(label))}
${row('Subject', esc(fb.subject))}
${row('Reference number', esc(ref))}
</table>
<p style="margin:20px 0 6px;font-size:13px;color:#5d6a62">Your message</p>
<div style="padding:12px 14px;background:#f7f7f2;border-left:3px solid #b68b43;font-size:14px;line-height:1.55;white-space:pre-wrap">${esc(fb.message)}</div>
${contactEmail || contactPhone ? `<p style="margin:20px 0 0;font-size:14px">Questions? ${contactEmail ? `<a href="mailto:${esc(contactEmail)}" style="color:#244b39">${esc(contactEmail)}</a>` : ''}${contactEmail && contactPhone ? ' · ' : ''}${contactPhone ? `+91 ${esc(contactPhone)}` : ''}</p>` : ''}
<p style="margin:24px 0 0;font-size:14px">Warm regards,<br><strong>Times Scholars Gurukul</strong></p>`,
  );
  return { subject, text, html };
}
