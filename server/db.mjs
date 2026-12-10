// PostgreSQL storage for the TSG website.
// Used automatically when DATABASE_URL is set in .env, e.g.
//   DATABASE_URL=postgres://tsg_app:password@localhost:5432/tsg
//
// Every form submission and media item is stored as a normal row with one column per field
// (see TABLES below). Tables are created on first start; existing data is copied in once:
//   • from the JSON files in /server (first start with a database), or
//   • from the earlier one-JSON-column tables (renamed to *_old_json and kept as a backup).
// The Careers page (settings + job openings) has its own tables. The rest of the page content (texts, sections,
// fees, leaders…) is one nested document edited as a whole in the admin panel, so it stays a single JSONB row
// in tsg_documents, with full-document backups in tsg_content_backups.
// Uploaded images and CV PDFs stay as files (server/uploads, server/applications).
import fs from 'node:fs';
import fsp from 'node:fs/promises';
import path from 'node:path';

const SCHEMA_VERSION = 2;
const MAX_BACKUPS = 30;

/* ---------------- table definitions: [field path in the record, column, type] ---------------- */
// Types: text, int, bool, ts (timestamptz), date, text[], int[].
// A value that does not fit its column (or a field not listed) is kept in the row's `extra` JSONB column,
// so nothing is ever lost; for the website's own records `extra` stays empty.

const TABLES = {
  media: {
    table: 'tsg_media',
    comment: 'Media library: images, videos and PDFs uploaded in the admin panel (files are in server/uploads).',
    fields: [
      ['id', 'id', 'text'],
      ['name', 'name', 'text'],
      ['alt', 'alt_text', 'text'],
      ['kind', 'kind', 'text'],
      ['mime', 'mime_type', 'text'],
      ['size', 'size_bytes', 'int'],
      ['file', 'file_name', 'text'],
      ['url', 'url', 'text'],
      ['source', 'source', 'text'],
      ['sourceUrl', 'source_url', 'text'],
      ['group', 'media_group', 'text'],
      ['createdAt', 'created_at', 'ts'],
    ],
  },
  applications: {
    table: 'tsg_applications',
    comment: 'Job applications from the Careers page (CV PDFs are in server/applications).',
    fields: [
      ['id', 'id', 'text'],
      ['name', 'applicant_name', 'text'],
      ['email', 'email', 'text'],
      ['phone', 'phone', 'text'],
      ['position', 'position', 'text'],
      ['experience.years', 'experience_years', 'int'],
      ['experience.months', 'experience_months', 'int'],
      ['cover', 'cover_letter', 'text'],
      ['resumeName', 'resume_original_name', 'text'],
      ['resumeFile', 'resume_file', 'text'],
      ['resumeSize', 'resume_size_bytes', 'int'],
      ['status', 'status', 'text'],
      ['notes', 'notes', 'text'],
      ['createdAt', 'created_at', 'ts'],
      ['statusChangedAt', 'status_changed_at', 'ts'],
      ['updatedAt', 'updated_at', 'ts'],
      ['mail.hr', 'mail_hr_status', 'text'],
      ['mail.hrTo', 'mail_hr_to', 'text[]'],
      ['mail.hrError', 'mail_hr_error', 'text'],
      ['mail.applicant', 'mail_applicant_status', 'text'],
      ['mail.applicantError', 'mail_applicant_error', 'text'],
      ['mail.at', 'mail_updated_at', 'ts'],
    ],
  },
  enquiries: {
    table: 'tsg_enquiries',
    comment: 'Admission enquiries from the Admissions page.',
    fields: [
      ['id', 'id', 'text'],
      ['parentName', 'parent_name', 'text'],
      ['studentName', 'student_name', 'text'],
      ['classApplying', 'class_applying', 'text'],
      ['phone', 'phone', 'text'],
      ['email', 'email', 'text'],
      ['message', 'message', 'text'],
      ['status', 'status', 'text'],
      ['notes', 'notes', 'text'],
      ['followUp', 'follow_up_date', 'date'],
      ['createdAt', 'created_at', 'ts'],
      ['statusChangedAt', 'status_changed_at', 'ts'],
      ['updatedAt', 'updated_at', 'ts'],
      ['mail.staff', 'mail_office_status', 'text'],
      ['mail.staffTo', 'mail_office_to', 'text[]'],
      ['mail.staffError', 'mail_office_error', 'text'],
      ['mail.parent', 'mail_parent_status', 'text'],
      ['mail.parentError', 'mail_parent_error', 'text'],
      ['mail.at', 'mail_updated_at', 'ts'],
    ],
    // Status changes ("history") get their own table, one row per change
    history: {
      table: 'tsg_enquiry_status_history',
      comment: 'Each status change of an admission enquiry.',
      fields: [
        ['status', 'status', 'text'],
        ['from', 'from_status', 'text'],
        ['at', 'changed_at', 'ts'],
      ],
    },
  },
  feedback: {
    table: 'tsg_feedback',
    comment: 'Feedback and grievances from the Contact page.',
    fields: [
      ['id', 'id', 'text'],
      ['type', 'feedback_type', 'text'],
      ['name', 'sender_name', 'text'],
      ['relation', 'sender_relation', 'text'],
      ['email', 'email', 'text'],
      ['phone', 'phone', 'text'],
      ['studentName', 'student_name', 'text'],
      ['studentClass', 'student_class', 'text'],
      ['subject', 'subject', 'text'],
      ['message', 'message', 'text'],
      ['status', 'status', 'text'],
      ['notes', 'notes', 'text'],
      ['createdAt', 'created_at', 'ts'],
      ['statusChangedAt', 'status_changed_at', 'ts'],
      ['updatedAt', 'updated_at', 'ts'],
      ['mail.staff', 'mail_school_status', 'text'],
      ['mail.staffTo', 'mail_school_to', 'text[]'],
      ['mail.staffError', 'mail_school_error', 'text'],
      ['mail.parent', 'mail_sender_status', 'text'],
      ['mail.parentError', 'mail_sender_error', 'text'],
      ['mail.at', 'mail_updated_at', 'ts'],
    ],
  },
};

/** Follow-up reminder settings + run log: a single row (id = 1), and one row per daily send time. */
const REMINDERS = {
  table: 'tsg_reminder_settings',
  comment: 'Follow-up reminder email settings (single row) and the result of the last run.',
  fields: [
    ['settings.enabled', 'enabled', 'bool'],
    ['settings.times', 'send_times', 'text[]'],
    ['settings.days', 'days_of_week', 'int[]'],
    ['settings.emails', 'recipient_emails', 'text[]'],
    ['settings.includeNew', 'include_new', 'bool'],
    ['settings.sendWhenEmpty', 'send_when_empty', 'bool'],
    ['settings.pauseUntil', 'pause_until', 'date'],
    ['lastRunDate', 'last_run_date', 'date'],
    ['lastTryDate', 'last_try_date', 'date'],
    ['lastTryKey', 'last_try_key', 'text'],
    ['tries', 'tries', 'int'],
    ['lastResult.at', 'last_result_at', 'ts'],
    ['lastResult.slot', 'last_result_slot', 'text'],
    ['lastResult.ok', 'last_result_ok', 'bool'],
    ['lastResult.sent', 'last_result_sent', 'bool'],
    ['lastResult.skipped', 'last_result_skipped', 'bool'],
    ['lastResult.reason', 'last_result_reason', 'text'],
    ['lastResult.message', 'last_result_message', 'text'],
    ['lastResult.to', 'last_result_to', 'text[]'],
    ['lastResult.counts.overdue', 'last_result_overdue', 'int'],
    ['lastResult.counts.dueToday', 'last_result_due_today', 'int'],
    ['lastResult.counts.fresh', 'last_result_fresh', 'int'],
  ],
  slots: { table: 'tsg_reminder_slot_runs', comment: 'Last date each daily reminder time was sent.' },
};

/** Careers page: its settings (single row) and the job openings (one row each, in page order). */
const CAREERS = {
  settings: {
    table: 'tsg_career_settings',
    comment: 'Careers page settings (single row): texts, hiring on/off, emails and confirmation message.',
    fields: [
      ['hiring', 'hiring', 'bool'],
      ['acceptOnline', 'accept_online', 'bool'],
      ['title', 'title', 'text'],
      ['intro', 'intro', 'text'],
      ['closedMessage', 'closed_message', 'text'],
      ['salaryNote', 'salary_note', 'text'],
      ['locations', 'locations', 'text[]'],
      ['howToApply', 'how_to_apply', 'text[]'],
      ['applyEmail', 'apply_email', 'text'],
      ['enquiryPhone', 'enquiry_phone', 'text'],
      ['image', 'image', 'text'],
      ['notifyEnabled', 'notify_enabled', 'bool'],
      ['notifyEmails', 'notify_emails', 'text[]'],
      ['confirmApplicant', 'confirm_applicant', 'bool'],
      ['confirmMessage', 'confirm_message', 'text'],
    ],
  },
  jobs: {
    table: 'tsg_career_jobs',
    comment: 'Job openings on the Careers page, in the order shown (position).',
    fields: [
      ['id', 'job_id', 'text'],
      ['title', 'title', 'text'],
      ['category', 'category', 'text'],
      ['posts', 'posts', 'text'],
      ['experience', 'experience', 'text'],
      ['qualification', 'qualification', 'text'],
      ['details', 'details', 'text'],
      ['show', 'show_on_site', 'bool'],
    ],
  },
};

export const COLLECTIONS = Object.fromEntries(Object.entries(TABLES).map(([k, v]) => [k, v.table]));

const SQL_TYPE = { text: 'text', int: 'integer', bool: 'boolean', ts: 'timestamptz', date: 'date', 'text[]': 'text[]', 'int[]': 'integer[]' };
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

/* ---------------- schema ---------------- */

const BASE_SCHEMA = `
CREATE TABLE IF NOT EXISTS tsg_meta (
  key        text PRIMARY KEY,
  value      jsonb NOT NULL,
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS tsg_documents (
  key        text PRIMARY KEY,
  data       jsonb NOT NULL,
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS tsg_content_backups (
  id         bigserial PRIMARY KEY,
  data       jsonb NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
COMMENT ON TABLE tsg_documents IS 'Site page content (one nested document, edited as a whole in the admin panel).';
COMMENT ON TABLE tsg_content_backups IS 'Copy of the site content before each save (last ${MAX_BACKUPS}).';
`;

const lit = (s) => `'${String(s).replace(/'/g, "''")}'`;

function tableDDL({ table, comment, fields }) {
  const cols = fields.map(([, col, type]) => (col === 'id' ? '  id text PRIMARY KEY' : `  ${col} ${SQL_TYPE[type]}`));
  return `CREATE TABLE IF NOT EXISTS ${table} (\n${cols.join(',\n')},\n  extra jsonb\n);
CREATE INDEX IF NOT EXISTS ${table}_created_at_idx ON ${table} (created_at DESC, id DESC);
COMMENT ON TABLE ${table} IS ${lit(comment)};
COMMENT ON COLUMN ${table}.extra IS 'Any field without its own column (normally empty).';`;
}

function v2Schema() {
  const parts = Object.values(TABLES).map(tableDDL);
  const h = TABLES.enquiries.history;
  parts.push(`CREATE TABLE IF NOT EXISTS ${h.table} (
  id          bigserial PRIMARY KEY,
  enquiry_id  text NOT NULL REFERENCES tsg_enquiries (id) ON DELETE CASCADE,
  position    integer NOT NULL,
${h.fields.map(([, col, type]) => `  ${col} ${SQL_TYPE[type]}`).join(',\n')},
  extra       jsonb
);
CREATE INDEX IF NOT EXISTS ${h.table}_enquiry_idx ON ${h.table} (enquiry_id, position);
COMMENT ON TABLE ${h.table} IS ${lit(h.comment)};`);
  parts.push(`CREATE TABLE IF NOT EXISTS ${REMINDERS.table} (
  id integer PRIMARY KEY DEFAULT 1 CHECK (id = 1),
${REMINDERS.fields.map(([, col, type]) => `  ${col} ${SQL_TYPE[type]}`).join(',\n')},
  extra jsonb,
  updated_at timestamptz NOT NULL DEFAULT now()
);
COMMENT ON TABLE ${REMINDERS.table} IS ${lit(REMINDERS.comment)};
CREATE TABLE IF NOT EXISTS ${REMINDERS.slots.table} (
  slot          text PRIMARY KEY,
  last_run_date date NOT NULL
);
COMMENT ON TABLE ${REMINDERS.slots.table} IS ${lit(REMINDERS.slots.comment)};`);
  const cs = CAREERS.settings;
  const cj = CAREERS.jobs;
  parts.push(`CREATE TABLE IF NOT EXISTS ${cs.table} (
  id integer PRIMARY KEY DEFAULT 1 CHECK (id = 1),
${cs.fields.map(([, col, type]) => `  ${col} ${SQL_TYPE[type]}`).join(',\n')},
  extra jsonb,
  updated_at timestamptz NOT NULL DEFAULT now()
);
COMMENT ON TABLE ${cs.table} IS ${lit(cs.comment)};
CREATE TABLE IF NOT EXISTS ${cj.table} (
  position integer PRIMARY KEY,
${cj.fields.map(([, col, type]) => `  ${col} ${SQL_TYPE[type]}`).join(',\n')},
  extra jsonb
);
COMMENT ON TABLE ${cj.table} IS ${lit(cj.comment)};`);
  return parts.join('\n');
}

/* ---------------- record ⇄ row ---------------- */

const getPath = (o, p) => p.split('.').reduce((v, k) => (v && typeof v === 'object' ? v[k] : undefined), o);
function setPath(o, p, v) {
  const keys = p.split('.');
  let cur = o;
  for (const k of keys.slice(0, -1)) cur = cur[k] && typeof cur[k] === 'object' && !Array.isArray(cur[k]) ? cur[k] : (cur[k] = {});
  cur[keys.at(-1)] = v;
}
function deletePath(o, p) {
  const keys = p.split('.');
  const parents = [o];
  for (const k of keys.slice(0, -1)) {
    const next = parents.at(-1)?.[k];
    if (!next || typeof next !== 'object') return;
    parents.push(next);
  }
  delete parents.at(-1)[keys.at(-1)];
  // drop objects left empty (e.g. `mail` once all its fields have columns)
  for (let i = keys.length - 2; i >= 0; i--) {
    const parent = parents[i];
    const child = parent[keys[i]];
    if (child && typeof child === 'object' && !Array.isArray(child) && !Object.keys(child).length) delete parent[keys[i]];
  }
}

/** Value ready for its column, or undefined if it does not fit (then it stays in `extra`). */
function toColumn(type, v) {
  if (v === null || v === undefined) return null;
  switch (type) {
    case 'text':
      return typeof v === 'string' ? v : undefined;
    case 'int':
      return Number.isInteger(v) && Math.abs(v) < 2 ** 31 ? v : undefined;
    case 'bool':
      return typeof v === 'boolean' ? v : undefined;
    case 'ts': {
      if (typeof v !== 'string') return undefined;
      const d = new Date(v);
      return !Number.isNaN(d.getTime()) && d.toISOString() === v ? d : undefined; // only exact ISO strings, so they read back identically
    }
    case 'date':
      return typeof v === 'string' && DATE_RE.test(v) ? v : undefined;
    case 'text[]':
      return Array.isArray(v) && v.every((x) => typeof x === 'string') ? v : undefined;
    case 'int[]':
      return Array.isArray(v) && v.every((x) => Number.isInteger(x)) ? v : undefined;
    default:
      return undefined;
  }
}

function fromColumn(type, v) {
  if (v === null || v === undefined) return undefined;
  if (type === 'ts') return new Date(v).toISOString();
  return v; // dates are selected as text (YYYY-MM-DD); arrays come back as arrays
}

/** Split a record into column values + leftover `extra`. `skip` paths are handled elsewhere (child tables). */
function toRow(fields, record, skip = []) {
  const rest = structuredClone(record ?? {});
  for (const p of skip) delete rest[p];
  const values = fields.map(([p, , type]) => {
    const v = getPath(rest, p);
    if (v === undefined) return null;
    if (type === 'date' && v === '') {
      deletePath(rest, p); // an empty date ("no date") is stored as NULL
      return null;
    }
    const col = toColumn(type, v);
    if (col === undefined) return null; // keep the original in extra
    deletePath(rest, p);
    return col;
  });
  return { values, extra: Object.keys(rest).length ? rest : null };
}

function fromRow(fields, row) {
  const out = row.extra ? structuredClone(row.extra) : {};
  for (const [p, col, type] of fields) {
    const v = fromColumn(type, row[col]);
    if (v !== undefined) setPath(out, p, v);
  }
  return out;
}

const selectList = (fields, extra = ['extra']) =>
  [...fields.map(([, col, type]) => (type === 'date' ? `${col}::text AS ${col}` : col)), ...extra].join(', ');

/* ---------------- connection ---------------- */

function explain(err, url) {
  let where = 'the database';
  try {
    const u = new URL(url);
    where = `${u.hostname}:${u.port || 5432}/${u.pathname.slice(1)} as "${decodeURIComponent(u.username)}"`;
  } catch {
    /* unparsable URL */
  }
  const code = err.code || '';
  if (code === 'ECONNREFUSED') return `Could not reach PostgreSQL at ${where}. Is the PostgreSQL service running, and is the port right?`;
  if (code === 'ENOTFOUND') return `The database host in DATABASE_URL was not found (${where}).`;
  if (code === '28P01') return `PostgreSQL rejected the password for ${where}. Check the password in DATABASE_URL in .env (and the port, if you have more than one PostgreSQL).`;
  if (code === '3D000') return `The database in DATABASE_URL does not exist (${where}). Create it first (see the PostgreSQL setup guide).`;
  if (code === '28000') return `PostgreSQL refused the login for ${where}: ${err.message}`;
  if (/CERT|SELF_SIGNED|UNABLE_TO_VERIFY/.test(code))
    return `The database's TLS certificate could not be verified (${where}). Add the provider's CA certificate, or append "?uselibpqcompat=true&sslmode=require" to DATABASE_URL.`;
  if (code === '42501') return `The database user has no permission to create tables (${where}): ${err.message}`;
  return `Database problem at ${where}: ${err.message}`;
}

/** Connect, create/upgrade tables and return the PostgreSQL storage backend. Throws a readable error on failure. */
export async function openDatabase(url, { files }) {
  let pg;
  try {
    pg = (await import('pg')).default;
  } catch {
    throw new Error('DATABASE_URL is set, but the PostgreSQL connector is not installed. Run "npm install pg" in the project folder.');
  }
  const local = /@(localhost|127\.0\.0\.1|\[::1\])(:|\/)/.test(url);
  const pool = new pg.Pool({
    connectionString: url,
    max: 10,
    idleTimeoutMillis: 30000,
    connectionTimeoutMillis: 10000,
    // Hosted databases need TLS: used automatically unless DATABASE_URL has its own sslmode= setting
    ...(!local && !/[?&]sslmode=/.test(url) && { ssl: { rejectUnauthorized: false } }),
  });
  pool.on('error', (err) => console.error('[db] idle connection error:', err.message));

  let upgraded = null;
  try {
    await pool.query('SELECT 1');
    await pool.query(BASE_SCHEMA);
    upgraded = await prepareSchema(pool);
  } catch (err) {
    await pool.end().catch(() => {});
    throw new Error(explain(err, url));
  }

  const db = createBackend(pool);
  const imported = await importFromFiles(db, pool, files);
  const careersMoved = await moveCareersOut(pool);
  if (careersMoved) upgraded = { ...(upgraded || {}), ...careersMoved };
  return { ...db, imported, upgraded };
}

/** Create the column tables; if the earlier one-JSON-column tables exist, convert them (once). */
async function prepareSchema(pool) {
  const legacy = await pool.query(
    `SELECT table_name FROM information_schema.columns
      WHERE table_schema = current_schema() AND column_name = 'data' AND table_name = ANY($1::text[])`,
    [Object.values(COLLECTIONS)],
  );
  if (!legacy.rows.length) {
    await pool.query(v2Schema());
    await pool.query(
      `INSERT INTO tsg_meta (key, value) VALUES ('schema_version', $1)
       ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value, updated_at = now()`,
      [JSON.stringify(SCHEMA_VERSION)],
    );
    return null;
  }

  // One transaction: rename old tables to *_old_json, create the new ones, copy every record across.
  const client = await pool.connect();
  const counts = {};
  try {
    await client.query('BEGIN');
    const old = new Set(legacy.rows.map((r) => r.table_name));
    for (const table of old) {
      await client.query(`ALTER TABLE ${table} RENAME TO ${table}_old_json`);
      await client.query(`ALTER INDEX IF EXISTS ${table}_created_idx RENAME TO ${table}_old_json_created_idx`);
    }
    await client.query(v2Schema());
    for (const [name, def] of Object.entries(TABLES)) {
      if (!old.has(def.table)) continue;
      const { rows } = await client.query(`SELECT data FROM ${def.table}_old_json ORDER BY created_at ASC, id ASC`);
      for (const r of rows) await upsertRecord(client, name, r.data);
      counts[name] = rows.length;
    }
    const rem = await client.query(`SELECT data FROM tsg_documents WHERE key = 'reminders'`);
    if (rem.rows.length) {
      await writeReminders(client, rem.rows[0].data);
      await client.query(`DELETE FROM tsg_documents WHERE key = 'reminders'`);
      counts.reminderSettings = 1;
    }
    await client.query(
      `INSERT INTO tsg_meta (key, value) VALUES ('schema_version', $1)
       ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value, updated_at = now()`,
      [JSON.stringify(SCHEMA_VERSION)],
    );
    await client.query('COMMIT');
  } catch (err) {
    await client.query('ROLLBACK').catch(() => {});
    throw err;
  } finally {
    client.release();
  }
  return counts;
}

/* ---------------- row writers/readers (work on a client inside a transaction) ---------------- */

async function upsertRecord(c, name, record) {
  const def = TABLES[name];
  const skip = def.history ? ['history'] : [];
  const { values, extra } = toRow(def.fields, record, skip);
  const cols = [...def.fields.map(([, col]) => col), 'extra'];
  const params = [...values, extra === null ? null : JSON.stringify(extra)];
  const placeholders = cols.map((_, i) => `$${i + 1}`).join(', ');
  const updates = cols.filter((col) => col !== 'id').map((col) => `${col} = EXCLUDED.${col}`).join(', ');
  await c.query(`INSERT INTO ${def.table} (${cols.join(', ')}) VALUES (${placeholders}) ON CONFLICT (id) DO UPDATE SET ${updates}`, params);
  if (def.history) await writeHistory(c, def.history, record.id, record.history);
}

async function writeHistory(c, h, id, list) {
  await c.query(`DELETE FROM ${h.table} WHERE enquiry_id = $1`, [id]);
  if (!Array.isArray(list)) return;
  for (const [i, item] of list.entries()) {
    const { values, extra } = toRow(h.fields, item && typeof item === 'object' ? item : { value: item });
    const cols = ['enquiry_id', 'position', ...h.fields.map(([, col]) => col), 'extra'];
    const params = [id, i, ...values, extra === null ? null : JSON.stringify(extra)];
    await c.query(`INSERT INTO ${h.table} (${cols.join(', ')}) VALUES (${cols.map((_, j) => `$${j + 1}`).join(', ')})`, params);
  }
}

async function readRecords(c, name) {
  const def = TABLES[name];
  const { rows } = await c.query(`SELECT ${selectList(def.fields)} FROM ${def.table} ORDER BY created_at DESC NULLS LAST, id DESC`);
  const list = rows.map((r) => fromRow(def.fields, r));
  if (def.history) {
    const h = def.history;
    const hist = await c.query(`SELECT enquiry_id, ${selectList(h.fields)} FROM ${h.table} ORDER BY enquiry_id, position`);
    const byId = new Map();
    for (const r of hist.rows) {
      if (!byId.has(r.enquiry_id)) byId.set(r.enquiry_id, []);
      byId.get(r.enquiry_id).push(fromRow(h.fields, r));
    }
    for (const item of list) if (byId.has(item.id)) item.history = byId.get(item.id);
  }
  return list;
}

async function writeReminders(c, state) {
  const record = structuredClone(state ?? {});
  // lastRuns { "09:00": "2026-12-09" } → one row per send time
  const runs = record.lastRuns && typeof record.lastRuns === 'object' ? record.lastRuns : {};
  await c.query(`DELETE FROM ${REMINDERS.slots.table}`);
  for (const [slot, date] of Object.entries(runs)) {
    if (typeof date !== 'string' || !DATE_RE.test(date)) continue; // unusual value: stays in extra below
    await c.query(`INSERT INTO ${REMINDERS.slots.table} (slot, last_run_date) VALUES ($1, $2)`, [slot, date]);
    delete record.lastRuns[slot];
  }
  if (record.lastRuns && !Object.keys(record.lastRuns).length) delete record.lastRuns;
  const { values, extra } = toRow(REMINDERS.fields, record);
  const cols = REMINDERS.fields.map(([, col]) => col);
  const params = [...values, extra === null ? null : JSON.stringify(extra)];
  await c.query(
    `INSERT INTO ${REMINDERS.table} (id, ${cols.join(', ')}, extra, updated_at)
     VALUES (1, ${cols.map((_, i) => `$${i + 1}`).join(', ')}, $${cols.length + 1}, now())
     ON CONFLICT (id) DO UPDATE SET ${[...cols, 'extra'].map((col) => `${col} = EXCLUDED.${col}`).join(', ')}, updated_at = now()`,
    params,
  );
}

async function readReminders(c) {
  const { rows } = await c.query(`SELECT ${selectList(REMINDERS.fields)} FROM ${REMINDERS.table} WHERE id = 1`);
  if (!rows.length) return null;
  const state = fromRow(REMINDERS.fields, rows[0]);
  const runs = await c.query(`SELECT slot, last_run_date::text AS last_run_date FROM ${REMINDERS.slots.table} ORDER BY slot`);
  if (runs.rows.length) state.lastRuns = { ...(state.lastRuns || {}), ...Object.fromEntries(runs.rows.map((r) => [r.slot, r.last_run_date])) };
  return state;
}

/* ---------------- page content: the Careers part lives in its own tables ---------------- */

async function writeCareers(c, careers) {
  const cs = CAREERS.settings;
  const cj = CAREERS.jobs;
  const record = structuredClone(careers ?? {});
  const jobs = Array.isArray(record.jobs) ? record.jobs : [];
  delete record.jobs;
  const { values, extra } = toRow(cs.fields, record);
  const cols = cs.fields.map(([, col]) => col);
  await c.query(
    `INSERT INTO ${cs.table} (id, ${cols.join(', ')}, extra, updated_at)
     VALUES (1, ${cols.map((_, i) => `$${i + 1}`).join(', ')}, $${cols.length + 1}, now())
     ON CONFLICT (id) DO UPDATE SET ${[...cols, 'extra'].map((col) => `${col} = EXCLUDED.${col}`).join(', ')}, updated_at = now()`,
    [...values, extra === null ? null : JSON.stringify(extra)],
  );
  await c.query(`DELETE FROM ${cj.table}`);
  const jcols = ['position', ...cj.fields.map(([, col]) => col), 'extra'];
  for (const [i, job] of jobs.entries()) {
    const row = toRow(cj.fields, job && typeof job === 'object' ? job : { value: job });
    await c.query(`INSERT INTO ${cj.table} (${jcols.join(', ')}) VALUES (${jcols.map((_, j) => `$${j + 1}`).join(', ')})`, [
      i,
      ...row.values,
      row.extra === null ? null : JSON.stringify(row.extra),
    ]);
  }
}

async function readCareers(c) {
  const cs = CAREERS.settings;
  const cj = CAREERS.jobs;
  const { rows } = await c.query(`SELECT ${selectList(cs.fields)} FROM ${cs.table} WHERE id = 1`);
  if (!rows.length) return null;
  const careers = fromRow(cs.fields, rows[0]);
  const jobs = await c.query(`SELECT ${selectList(cj.fields)} FROM ${cj.table} ORDER BY position`);
  careers.jobs = jobs.rows.map((r) => fromRow(cj.fields, r));
  return careers;
}

/** The full content document: tsg_documents row + the Careers tables. */
async function readContent(c) {
  const { rows } = await c.query(`SELECT data FROM tsg_documents WHERE key = 'content'`);
  if (!rows.length) return null;
  const doc = rows[0].data;
  const careers = await readCareers(c);
  if (careers) doc.careers = careers;
  return doc;
}

/** Save the full content document: Careers → its tables, the rest → tsg_documents. */
async function writeContent(c, doc) {
  const { careers, ...rest } = doc ?? {};
  if (careers !== undefined) await writeCareers(c, careers);
  await c.query(
    `INSERT INTO tsg_documents (key, data, updated_at) VALUES ('content', $1, now())
     ON CONFLICT (key) DO UPDATE SET data = EXCLUDED.data, updated_at = now()`,
    [JSON.stringify(rest)],
  );
}

/** Earlier versions kept Careers inside the content document: move it to its tables (runs at start-up, once). */
async function moveCareersOut(pool) {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    await client.query('LOCK TABLE tsg_documents IN SHARE ROW EXCLUSIVE MODE');
    const { rows } = await client.query(`SELECT data FROM tsg_documents WHERE key = 'content'`);
    const doc = rows[0]?.data;
    if (!doc || doc.careers === undefined) {
      await client.query('ROLLBACK');
      return null;
    }
    await writeContent(client, doc);
    await client.query('COMMIT');
    return { careerJobs: Array.isArray(doc.careers?.jobs) ? doc.careers.jobs.length : 0 };
  } catch (err) {
    await client.query('ROLLBACK').catch(() => {});
    throw err;
  } finally {
    client.release();
  }
}

/* ---------------- backend used by store.mjs ---------------- */

function createBackend(pool) {
  async function tx(fn, lockTable) {
    const client = await pool.connect();
    try {
      await client.query('BEGIN');
      if (lockTable) await client.query(`LOCK TABLE ${lockTable} IN SHARE ROW EXCLUSIVE MODE`);
      const out = await fn(client);
      await client.query('COMMIT');
      return out;
    } catch (err) {
      await client.query('ROLLBACK').catch(() => {});
      throw err;
    } finally {
      client.release();
    }
  }

  // Backups are full documents (including Careers), so restoring one brings everything back
  const backupContent = async (c) => {
    const current = await readContent(c);
    if (!current) return;
    await c.query('INSERT INTO tsg_content_backups (data) VALUES ($1)', [JSON.stringify(current)]);
    await c.query(`DELETE FROM tsg_content_backups WHERE id NOT IN (SELECT id FROM tsg_content_backups ORDER BY id DESC LIMIT ${MAX_BACKUPS})`);
  };

  return {
    kind: 'postgres',
    pool,

    async getDocument(key) {
      if (key === 'reminders') return readReminders(pool);
      if (key === 'content') return readContent(pool);
      const { rows } = await pool.query('SELECT data FROM tsg_documents WHERE key = $1', [key]);
      return rows.length ? rows[0].data : null;
    },

    async saveDocument(key, data) {
      if (key === 'reminders') return tx((c) => writeReminders(c, data), REMINDERS.table);
      if (key === 'content') return tx((c) => writeContent(c, data), 'tsg_documents');
      await pool.query(
        `INSERT INTO tsg_documents (key, data, updated_at) VALUES ($1, $2, now())
         ON CONFLICT (key) DO UPDATE SET data = EXCLUDED.data, updated_at = now()`,
        [key, JSON.stringify(data)],
      );
    },

    async saveContent(next, { backup = true } = {}) {
      return tx(async (c) => {
        if (backup) await backupContent(c);
        await writeContent(c, next);
        return next;
      }, 'tsg_documents');
    },

    async updateContent(fn) {
      return tx(async (c) => {
        const next = await fn(await readContent(c));
        await backupContent(c);
        await writeContent(c, next);
        return next;
      }, 'tsg_documents');
    },

    async listBackups() {
      const { rows } = await pool.query('SELECT id, created_at FROM tsg_content_backups ORDER BY id DESC');
      // Same shape as the file backups ("2026-12-09T13-48-27-057Z") so the admin panel shows them the same way
      return rows.map((r) => ({ id: `db-${r.id}`, createdAt: new Date(r.created_at).toISOString().replace(/[:.]/g, '-') }));
    },

    async getBackup(id) {
      const m = /^db-(\d+)$/.exec(String(id));
      if (!m) throw Object.assign(new Error('Invalid backup id'), { status: 400 });
      const { rows } = await pool.query('SELECT data FROM tsg_content_backups WHERE id = $1', [m[1]]);
      if (!rows.length) throw Object.assign(new Error('Backup not found'), { status: 404 });
      return rows[0].data;
    },

    async getList(name) {
      return readRecords(pool, name);
    },

    /**
     * Apply fn(list) → newList, the same contract as the JSON files: new records are inserted,
     * changed ones updated, missing ones deleted — in one locked transaction.
     */
    async updateList(name, fn) {
      const def = TABLES[name];
      return tx(async (c) => {
        const current = await readRecords(c, name);
        const before = new Map(current.map((it) => [it.id, JSON.stringify(it)]));
        const next = await fn(structuredClone(current));
        if (!Array.isArray(next)) throw new Error(`update of ${name} must return a list`);
        const keep = new Set();
        for (const item of next) {
          if (!item || typeof item.id !== 'string' || !item.id) throw new Error(`every ${name} record needs an id`);
          keep.add(item.id);
          if (before.get(item.id) === JSON.stringify(item)) continue;
          await upsertRecord(c, name, item);
        }
        const gone = [...before.keys()].filter((id) => !keep.has(id));
        if (gone.length) await c.query(`DELETE FROM ${def.table} WHERE id = ANY($1::text[])`, [gone]);
        return next;
      }, def.table);
    },

    async close() {
      await pool.end();
    },
  };
}

/* ---------------- one-time import of the JSON files ---------------- */

async function readJsonFile(file) {
  try {
    return JSON.parse(await fsp.readFile(file, 'utf8'));
  } catch {
    return null;
  }
}

/**
 * The first time the site starts with a database, copy everything from the JSON files into it.
 * Runs once (remembered in tsg_meta). The JSON files are left untouched as a backup.
 */
async function importFromFiles(db, pool, files) {
  const done = await pool.query(`SELECT value FROM tsg_meta WHERE key = 'files_imported'`);
  if (done.rows.length) return null;

  const counts = {};
  const content = await readJsonFile(files.content);
  if (content && !(await db.getDocument('content'))) {
    await db.saveDocument('content', content);
    counts.content = 1;
  }
  const reminders = await readJsonFile(files.reminders);
  if (reminders && !(await db.getDocument('reminders'))) {
    await db.saveDocument('reminders', reminders);
    counts.reminderSettings = 1;
  }
  for (const name of Object.keys(TABLES)) {
    const list = await readJsonFile(files[name]);
    if (!Array.isArray(list) || !list.length) continue;
    let added = 0;
    await db.updateList(name, (existing) => {
      const have = new Set(existing.map((it) => it.id));
      const fresh = list.filter((it) => it && typeof it.id === 'string' && it.id && !have.has(it.id));
      added = fresh.length;
      return [...existing, ...fresh];
    });
    if (added) counts[name] = added;
  }
  if (files.backupDir && fs.existsSync(files.backupDir)) {
    const names = (await fsp.readdir(files.backupDir)).filter((f) => /^content-[\w-]+\.json$/.test(f)).sort().slice(-MAX_BACKUPS);
    let n = 0;
    for (const f of names) {
      const data = await readJsonFile(path.join(files.backupDir, f));
      if (!data) continue;
      const stamp = f.replace(/^content-|\.json$/g, '').replace(/^(\d{4}-\d\d-\d\d)T(\d\d)-(\d\d)-(\d\d)-(\d+)Z$/, '$1T$2:$3:$4.$5Z');
      const at = Number.isNaN(new Date(stamp).getTime()) ? new Date() : new Date(stamp);
      await pool.query('INSERT INTO tsg_content_backups (data, created_at) VALUES ($1, $2)', [JSON.stringify(data), at]);
      n++;
    }
    if (n) counts.contentBackups = n;
  }

  await pool.query(`INSERT INTO tsg_meta (key, value) VALUES ('files_imported', $1) ON CONFLICT (key) DO NOTHING`, [
    JSON.stringify({ at: new Date().toISOString(), counts }),
  ]);
  return counts;
}
