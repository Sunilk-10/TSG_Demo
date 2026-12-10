// Storage for site content, the media library and form submissions.
//
// With DATABASE_URL in .env → PostgreSQL (see server/db.mjs). The tables are created automatically and the
// existing JSON files below are copied into the database once.
// Without it → JSON files:
//   server/data/content.json   — everything the website displays (edited in /admin)
//   server/data/media.json     — media library index
//   server/data/backups/       — automatic copy of content.json before every save (last 30 kept)
// Either way, files themselves stay on disk:
//   server/uploads/            — image / video / PDF files, served at /uploads/<file>
//   server/applications/       — CV PDFs (private)
import fs from 'node:fs';
import fsp from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { DEFAULT_CONTENT, withDefaults } from '../src/data/defaults.js';
import { loadEnv } from './env.mjs';
import { openDatabase } from './db.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
export const DATA_DIR = path.join(here, 'data');
export const BACKUP_DIR = path.join(DATA_DIR, 'backups');
export const UPLOAD_DIR = path.join(here, 'uploads');
// Job applications contain personal data — stored outside /uploads and never served publicly.
export const APPLICATION_DIR = path.join(here, 'applications');
const CONTENT_FILE = path.join(DATA_DIR, 'content.json');
const MEDIA_FILE = path.join(DATA_DIR, 'media.json');
const APPLICATIONS_FILE = path.join(APPLICATION_DIR, 'applications.json');
// Admission enquiries (parents' contact details) — private, never served, excluded from git.
export const ENQUIRY_DIR = path.join(here, 'enquiries');
const ENQUIRIES_FILE = path.join(ENQUIRY_DIR, 'enquiries.json');
// Parent feedback & grievances — private, never served, excluded from git.
export const FEEDBACK_DIR = path.join(here, 'feedback');
const FEEDBACK_FILE = path.join(FEEDBACK_DIR, 'feedback.json');
const MAX_BACKUPS = 30;

const REMINDERS_FILE = path.join(ENQUIRY_DIR, 'reminders.json');

for (const d of [DATA_DIR, BACKUP_DIR, UPLOAD_DIR, APPLICATION_DIR, ENQUIRY_DIR, FEEDBACK_DIR]) fs.mkdirSync(d, { recursive: true });

/* ---------------- choose the storage backend ---------------- */

loadEnv(path.resolve(here, '..'), { only: /^DATABASE_URL$/ });
const DATABASE_URL = (process.env.DATABASE_URL || '').trim();
const LIST_FILES = { media: MEDIA_FILE, applications: APPLICATIONS_FILE, enquiries: ENQUIRIES_FILE, feedback: FEEDBACK_FILE };

/** PostgreSQL backend, or null when the site stores data in JSON files. */
const db = DATABASE_URL
  ? await openDatabase(DATABASE_URL, {
      files: { content: CONTENT_FILE, reminders: REMINDERS_FILE, backupDir: BACKUP_DIR, ...LIST_FILES },
    }).catch((err) => {
      console.error(`\n  ✖ Database error: ${err.message}\n  The website cannot start until this is fixed (or remove DATABASE_URL from .env to use files).\n`);
      process.exit(1);
    })
  : null;

/** For the startup message: where the data lives. */
export const storageInfo = db
  ? {
      kind: 'postgres',
      target: (() => {
        try {
          const u = new URL(DATABASE_URL);
          return `${u.hostname}:${u.port || 5432}/${u.pathname.slice(1)}`;
        } catch {
          return 'PostgreSQL';
        }
      })(),
      imported: db.imported,
      upgraded: db.upgraded,
    }
  : { kind: 'files', target: DATA_DIR };

// Serialise all writes so concurrent requests never interleave.
let chain = Promise.resolve();
const locked = (fn) => (chain = chain.then(fn, fn));

async function readJson(file, fallback) {
  try {
    return JSON.parse(await fsp.readFile(file, 'utf8'));
  } catch {
    return fallback;
  }
}

async function writeJsonAtomic(file, data) {
  const tmp = `${file}.${process.pid}.tmp`;
  await fsp.writeFile(tmp, JSON.stringify(data, null, 2));
  await fsp.rename(tmp, file);
}

export async function getContent() {
  if (db) {
    const stored = await db.getDocument('content');
    if (!stored) {
      const fresh = structuredClone(DEFAULT_CONTENT);
      await db.saveContent(fresh, { backup: false });
      return fresh;
    }
    return withDefaults(stored);
  }
  const stored = await readJson(CONTENT_FILE, null);
  if (!stored) {
    const fresh = structuredClone(DEFAULT_CONTENT);
    await locked(() => writeJsonAtomic(CONTENT_FILE, fresh));
    return fresh;
  }
  return withDefaults(stored);
}

async function backupCurrent() {
  if (!fs.existsSync(CONTENT_FILE)) return;
  const stamp = new Date().toISOString().replace(/[:.]/g, '-');
  await fsp.copyFile(CONTENT_FILE, path.join(BACKUP_DIR, `content-${stamp}.json`));
  const files = (await fsp.readdir(BACKUP_DIR)).filter((f) => f.endsWith('.json')).sort();
  for (const f of files.slice(0, Math.max(0, files.length - MAX_BACKUPS))) await fsp.unlink(path.join(BACKUP_DIR, f));
}

export function saveContent(next) {
  const value = { ...withDefaults(next), updatedAt: new Date().toISOString() };
  if (db) return db.saveContent(value);
  return locked(async () => {
    await backupCurrent();
    await writeJsonAtomic(CONTENT_FILE, value);
    return value;
  });
}

/** Apply a change function to the stored content (used by the importer). */
export function updateContent(fn) {
  if (db) {
    return db.updateContent(async (stored) => {
      const current = withDefaults(stored || structuredClone(DEFAULT_CONTENT));
      const next = fn(structuredClone(current));
      return { ...next, updatedAt: new Date().toISOString() };
    });
  }
  return locked(async () => {
    const current = withDefaults(await readJson(CONTENT_FILE, structuredClone(DEFAULT_CONTENT)));
    const next = fn(structuredClone(current));
    await backupCurrent();
    await writeJsonAtomic(CONTENT_FILE, { ...next, updatedAt: new Date().toISOString() });
    return next;
  });
}

export async function listBackups() {
  if (db) return db.listBackups();
  const files = (await fsp.readdir(BACKUP_DIR)).filter((f) => f.endsWith('.json')).sort().reverse();
  return files.map((f) => ({ id: f, createdAt: f.replace(/^content-|\.json$/g, '') }));
}

export async function restoreBackup(id) {
  if (db) {
    const data = await db.getBackup(id);
    await db.saveContent(data);
    return withDefaults(data);
  }
  if (!/^content-[\w-]+\.json$/.test(id)) throw new Error('Invalid backup id');
  return locked(async () => {
    const data = JSON.parse(await fsp.readFile(path.join(BACKUP_DIR, id), 'utf8'));
    await backupCurrent();
    await writeJsonAtomic(CONTENT_FILE, data);
    return withDefaults(data);
  });
}

/* ---------------- Small settings documents (reminder settings) ---------------- */

const DOCUMENT_FILES = { reminders: REMINDERS_FILE };

export async function getDocument(key, fallback = null) {
  if (db) return (await db.getDocument(key)) ?? fallback;
  return readJson(DOCUMENT_FILES[key], fallback);
}

export async function saveDocument(key, data) {
  if (db) return db.saveDocument(key, data);
  return locked(() => writeJsonAtomic(DOCUMENT_FILES[key], data));
}

/* ---------------- Lists: media, applications, enquiries, feedback ---------------- */

const getList = (name) => (db ? db.getList(name) : readJson(LIST_FILES[name], []));
const updateList = (name, fn) =>
  db
    ? db.updateList(name, fn)
    : locked(async () => {
        const list = await readJson(LIST_FILES[name], []);
        const next = await fn(list);
        await writeJsonAtomic(LIST_FILES[name], next);
        return next;
      });

/* ---------------- Media library ---------------- */

export const getMedia = () => getList('media');
export const updateMedia = (fn) => updateList('media', fn);

export const slugify = (s) =>
  String(s || 'file')
    .toLowerCase()
    .replace(/\.[a-z0-9]+$/, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60) || 'file';

/** Detect a safe file type from its first bytes (never trust the extension). */
export function sniffType(buf) {
  const h = buf.subarray(0, 16);
  const ascii = (a, b) => h.subarray(a, b).toString('latin1');
  if (h[0] === 0xff && h[1] === 0xd8 && h[2] === 0xff) return { ext: 'jpg', kind: 'image', mime: 'image/jpeg' };
  if (h[0] === 0x89 && ascii(1, 4) === 'PNG') return { ext: 'png', kind: 'image', mime: 'image/png' };
  if (ascii(0, 4) === 'GIF8') return { ext: 'gif', kind: 'image', mime: 'image/gif' };
  if (ascii(0, 4) === 'RIFF' && ascii(8, 12) === 'WEBP') return { ext: 'webp', kind: 'image', mime: 'image/webp' };
  if (ascii(4, 8) === 'ftyp' && /avif|avis/.test(ascii(8, 12))) return { ext: 'avif', kind: 'image', mime: 'image/avif' };
  if (ascii(4, 8) === 'ftyp') return { ext: 'mp4', kind: 'video', mime: 'video/mp4' };
  if (h[0] === 0x1a && h[1] === 0x45 && h[2] === 0xdf && h[3] === 0xa3) return { ext: 'webm', kind: 'video', mime: 'video/webm' };
  if (ascii(0, 5) === '%PDF-') return { ext: 'pdf', kind: 'document', mime: 'application/pdf' };
  return null;
}

/** Save bytes to /uploads and register them in the library. */
export async function addMediaFile(buf, { name, alt = '', source = 'upload', sourceUrl = '', group = '' }) {
  const type = sniffType(buf);
  if (!type) throw Object.assign(new Error('Unsupported file type. Use JPG, PNG, WebP, GIF, AVIF, MP4, WebM or PDF.'), { status: 415 });
  const id = crypto.randomBytes(5).toString('hex');
  const file = `${slugify(name)}-${id}.${type.ext}`;
  await fsp.writeFile(path.join(UPLOAD_DIR, file), buf);
  const item = {
    id,
    file,
    url: `/uploads/${file}`,
    name: String(name || file).slice(0, 120),
    alt: String(alt).slice(0, 300),
    kind: type.kind,
    mime: type.mime,
    size: buf.length,
    source,
    sourceUrl,
    group,
    createdAt: new Date().toISOString(),
  };
  await updateMedia((list) => [item, ...list]);
  return item;
}

export async function deleteMedia(id) {
  let removed = null;
  await updateMedia((list) => {
    removed = list.find((m) => m.id === id) || null;
    return list.filter((m) => m.id !== id);
  });
  if (removed) await fsp.unlink(path.join(UPLOAD_DIR, removed.file)).catch(() => {});
  return removed;
}

/**
 * Change a photo/video everywhere: save the new file, point the library entry at it, update every
 * page that used the old file (in one step), then remove the old file.
 * A new file name is used so visitors' browsers don't keep showing the old picture from cache.
 */
export async function replaceMediaFile(id, buf, { name } = {}) {
  const type = sniffType(buf);
  if (!type) throw Object.assign(new Error('Unsupported file type. Use JPG, PNG, WebP, GIF, AVIF, MP4, WebM or PDF.'), { status: 415 });
  const current = (await getMedia()).find((m) => m.id === id);
  if (!current) throw Object.assign(new Error('That file is no longer in the media library.'), { status: 404 });
  if (current.kind !== type.kind)
    throw Object.assign(new Error(`Please choose a ${current.kind === 'image' ? 'photo' : current.kind} — this slot holds a ${current.kind}, not a ${type.kind}.`), { status: 415 });

  const stamp = Date.now().toString(36).slice(-5);
  const file = `${slugify(name || current.name)}-${id}-${stamp}.${type.ext}`;
  await fsp.writeFile(path.join(UPLOAD_DIR, file), buf);
  const oldUrl = current.url;
  const newUrl = `/uploads/${file}`;

  // update every page that shows the old file
  let replaced = 0;
  const needle = JSON.stringify(oldUrl);
  const content = await updateContent((c) => {
    const text = JSON.stringify(c);
    replaced = text.split(needle).length - 1;
    return replaced ? JSON.parse(text.split(needle).join(JSON.stringify(newUrl))) : c;
  });

  let item = null;
  await updateMedia((list) =>
    list.map((m) => {
      if (m.id !== id) return m;
      item = { ...m, file, url: newUrl, mime: type.mime, size: buf.length, replacedAt: new Date().toISOString(), ...(name && { name: String(name).slice(0, 120) }) };
      return item;
    }),
  );
  if (current.file && current.file !== file) await fsp.unlink(path.join(UPLOAD_DIR, current.file)).catch(() => {});
  return { item, replaced, content: withDefaults(content) };
}

/* ---------------- Job applications (private) ---------------- */

export const getApplications = () => getList('applications');
export const updateApplications = (fn) => updateList('applications', fn);

export async function addApplication(record, pdf) {
  const id = `${Date.now().toString(36)}${crypto.randomBytes(3).toString('hex')}`;
  const file = `cv-${id}.pdf`;
  await fsp.writeFile(path.join(APPLICATION_DIR, file), pdf);
  const item = { id, ...record, resumeFile: file, resumeSize: pdf.length, status: 'new', notes: '', createdAt: new Date().toISOString() };
  await updateApplications((list) => [item, ...list]);
  return item;
}

export function applicationFilePath(app) {
  return path.join(APPLICATION_DIR, path.basename(app.resumeFile));
}

export async function deleteApplication(id) {
  let removed = null;
  await updateApplications((list) => {
    removed = list.find((a) => a.id === id) || null;
    return list.filter((a) => a.id !== id);
  });
  if (removed) await fsp.unlink(applicationFilePath(removed)).catch(() => {});
  return removed;
}

/* ---------------- Admission enquiries (private) ---------------- */

export const getEnquiries = () => getList('enquiries');
export const updateEnquiries = (fn) => updateList('enquiries', fn);

export async function addEnquiry(record) {
  const id = `${Date.now().toString(36)}${crypto.randomBytes(3).toString('hex')}`;
  const item = { id, ...record, status: 'new', notes: '', createdAt: new Date().toISOString() };
  await updateEnquiries((list) => [item, ...list]);
  return item;
}

export async function deleteEnquiry(id) {
  let removed = null;
  await updateEnquiries((list) => {
    removed = list.find((e) => e.id === id) || null;
    return list.filter((e) => e.id !== id);
  });
  return removed;
}

/* ---------------- Feedback & grievances (private) ---------------- */

export const getFeedback = () => getList('feedback');
export const updateFeedback = (fn) => updateList('feedback', fn);

export async function addFeedback(record) {
  const id = `${Date.now().toString(36)}${crypto.randomBytes(3).toString('hex')}`;
  const item = { id, ...record, status: 'new', notes: '', createdAt: new Date().toISOString() };
  await updateFeedback((list) => [item, ...list]);
  return item;
}

export async function deleteFeedback(id) {
  let removed = null;
  await updateFeedback((list) => {
    removed = list.find((e) => e.id === id) || null;
    return list.filter((e) => e.id !== id);
  });
  return removed;
}
