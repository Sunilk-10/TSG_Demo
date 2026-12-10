import fs from 'node:fs';
import path from 'node:path';

const SECRET_KEYS = ['SMTP_PASS', 'SMTP_USER', 'SMTP_CAREERS_USER', 'SMTP_CAREERS_PASS', 'SMTP_ADMISSIONS_USER', 'SMTP_ADMISSIONS_PASS', 'SMTP_FEEDBACK_USER', 'SMTP_FEEDBACK_PASS', 'ADMIN_PASSWORD', 'ADMIN_SECRET', 'DATABASE_URL'];

function parse(text) {
  const out = {};
  for (const line of text.split(/\r?\n/)) {
    if (line.trim().startsWith('#')) continue;
    const m = line.match(/^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*?)\s*$/);
    if (!m) continue;
    let value = m[2];
    if (/^(['"]).*\1$/.test(value)) value = value.slice(1, -1);
    out[m[1]] = value;
  }
  return out;
}

/**
 * Minimal .env loader (no dependency). Reads .env then .env.local.
 * By default existing environment variables win; with `override`, values from the files replace them
 * (used to pick up mail-setting changes without a restart). `only` limits which keys are applied.
 */
export function loadEnv(root, { override = false, only = null } = {}) {
  for (const name of ['.env', '.env.local']) {
    const file = path.join(root, name);
    if (!fs.existsSync(file)) continue;
    let values;
    try {
      values = parse(fs.readFileSync(file, 'utf8'));
    } catch {
      continue;
    }
    for (const [k, v] of Object.entries(values)) {
      if (only && !only.test(k)) continue;
      if (override || process.env[k] === undefined) process.env[k] = v;
    }
  }
}

/**
 * Safety net: settings were typed into the template `.env.example` (which git tracks) instead of `.env`.
 * If there is no `.env` yet and the template contains real values for secret keys, create `.env` from it
 * and blank those secrets in the template so they can never be committed. Returns true if it moved anything.
 */
export function rescueEnvExample(root) {
  const env = path.join(root, '.env');
  const example = path.join(root, '.env.example');
  if (fs.existsSync(env) || !fs.existsSync(example)) return false;
  const text = fs.readFileSync(example, 'utf8');
  const values = parse(text);
  const hasSecrets = SECRET_KEYS.some((k) => (values[k] || '').trim() !== '');
  if (!hasSecrets) return false;

  fs.writeFileSync(env, text); // exact copy, including the secrets
  const blanked = text
    .split(/\r?\n/)
    .map((line) => {
      const m = line.match(/^(\s*)([A-Za-z_][A-Za-z0-9_]*)(\s*=\s*)(.*)$/);
      return m && SECRET_KEYS.includes(m[2]) && !line.trim().startsWith('#') ? `${m[1]}${m[2]}${m[3]}` : line;
    })
    .join(text.includes('\r\n') ? '\r\n' : '\n');
  fs.writeFileSync(example, blanked);
  return true;
}
