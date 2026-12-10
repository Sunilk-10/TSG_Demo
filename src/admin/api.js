// Small client for the admin API. The session token lives in sessionStorage (cleared when the tab closes).
const KEY = 'tsg-admin-token';

export const getToken = () => {
  try {
    return sessionStorage.getItem(KEY) || '';
  } catch {
    return '';
  }
};
export const setToken = (t) => {
  try {
    if (t) sessionStorage.setItem(KEY, t);
    else sessionStorage.removeItem(KEY);
  } catch {
    /* storage unavailable — token stays in memory only */
  }
};

export class ApiError extends Error {
  constructor(message, status) {
    super(message);
    this.status = status;
  }
}

async function request(path, { method = 'GET', body, headers = {}, raw = false } = {}) {
  const res = await fetch(path, {
    method,
    headers: {
      ...(getToken() && { Authorization: `Bearer ${getToken()}` }),
      ...(body !== undefined && !raw && { 'Content-Type': 'application/json' }),
      ...headers,
    },
    body: body === undefined ? undefined : raw ? body : JSON.stringify(body),
  });
  let data = null;
  try {
    data = await res.json();
  } catch {
    /* non-JSON */
  }
  if (!res.ok) throw new ApiError(data?.error || `Request failed (${res.status})`, res.status);
  return data;
}

export const api = {
  login: (password) => request('/api/admin/login', { method: 'POST', body: { password } }),
  content: () => request('/api/content'),
  saveContent: (content) => request('/api/admin/content', { method: 'PUT', body: content }),
  media: () => request('/api/admin/media'),
  upload: (file) =>
    request(`/api/admin/upload?name=${encodeURIComponent(file.name)}`, {
      method: 'POST',
      body: file,
      raw: true,
      headers: { 'Content-Type': file.type || 'application/octet-stream' },
    }),
  updateMedia: (id, patch) => request(`/api/admin/media/${id}`, { method: 'PATCH', body: patch }),
  deleteMedia: (id) => request(`/api/admin/media/${id}`, { method: 'DELETE' }),
  // replace a file everywhere it is used on the website
  replaceMedia: (id, file) =>
    request(`/api/admin/media/${id}/replace?name=${encodeURIComponent(file.name)}`, {
      method: 'POST',
      body: file,
      raw: true,
      headers: { 'Content-Type': file.type || 'application/octet-stream' },
    }),
  startImport: () => request('/api/admin/import-tsg', { method: 'POST' }),
  importStatus: () => request('/api/admin/import-tsg'),
  backups: () => request('/api/admin/backups'),
  applications: () => request('/api/admin/applications'),
  mailStatus: (account) => request(`/api/admin/mail/status${account ? `?account=${account}` : ''}`),
  enquiries: () => request('/api/admin/enquiries'),
  updateEnquiry: (id, patch) => request(`/api/admin/enquiries/${id}`, { method: 'PATCH', body: patch }),
  deleteEnquiry: (id) => request(`/api/admin/enquiries/${id}`, { method: 'DELETE' }),
  resendEnquiry: (id) => request(`/api/admin/enquiries/${id}/notify`, { method: 'POST' }),
  feedback: () => request('/api/admin/feedback'),
  updateFeedback: (id, patch) => request(`/api/admin/feedback/${id}`, { method: 'PATCH', body: patch }),
  deleteFeedback: (id) => request(`/api/admin/feedback/${id}`, { method: 'DELETE' }),
  resendFeedback: (id) => request(`/api/admin/feedback/${id}/notify`, { method: 'POST' }),
  testMail: (to, account) => request('/api/admin/mail/test', { method: 'POST', body: { to, account } }),
  resendApplication: (id) => request(`/api/admin/applications/${id}/notify`, { method: 'POST' }),
  updateApplication: (id, patch) => request(`/api/admin/applications/${id}`, { method: 'PATCH', body: patch }),
  deleteApplication: (id) => request(`/api/admin/applications/${id}`, { method: 'DELETE' }),
  restore: (id) => request('/api/admin/backups/restore', { method: 'POST', body: { id } }),
};

/** Immutable set at a path like ['sections', 0, 'children', 2, 'title'] */
export function setIn(obj, path, value) {
  if (!path.length) return value;
  const [k, ...rest] = path;
  const base = obj ?? (typeof k === 'number' ? [] : {});
  const copy = Array.isArray(base) ? [...base] : { ...base };
  copy[k] = setIn(base[k], rest, typeof value === 'function' && !rest.length ? value(base[k]) : value);
  return copy;
}
export const getIn = (obj, path) => path.reduce((o, k) => (o == null ? o : o[k]), obj);

export const formatBytes = (n) => (n > 1048576 ? `${(n / 1048576).toFixed(1)} MB` : `${Math.max(1, Math.round(n / 1024))} KB`);
