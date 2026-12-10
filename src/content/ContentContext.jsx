import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { DEFAULT_CONTENT, withDefaults } from '../data/defaults.js';

const Ctx = createContext({ content: DEFAULT_CONTENT, status: 'static', reload: () => {} });

/**
 * Loads live content from the server (/api/content, edited in /admin).
 * Falls back to the bundled defaults when the API isn't available (e.g. static hosting).
 */
export function ContentProvider({ children }) {
  const [content, setContent] = useState(DEFAULT_CONTENT);
  const [status, setStatus] = useState('loading');

  const reload = useCallback(async () => {
    try {
      const res = await fetch('/api/content', { cache: 'no-store' });
      if (!res.ok || !(res.headers.get('content-type') || '').includes('json')) throw new Error('no api');
      setContent(withDefaults(await res.json()));
      setStatus('live');
    } catch {
      setStatus('static');
    }
  }, []);

  useEffect(() => {
    reload();
    // Don't hold the page for long if the API is slow or missing
    const t = setTimeout(() => setStatus((s) => (s === 'loading' ? 'static' : s)), 2500);
    return () => clearTimeout(t);
  }, [reload]);

  if (status === 'loading') {
    return (
      <div className="page-loading" role="status" aria-live="polite">
        <span className="spinner" aria-hidden="true" />
        Loading…
      </div>
    );
  }
  return <Ctx.Provider value={{ content, status, reload }}>{children}</Ctx.Provider>;
}

export const useContent = () => useContext(Ctx).content;
export const useContentStatus = () => useContext(Ctx);

/** Returns a function mapping an image-slot key to its URL ('' when not set). */
export function useImg() {
  const { media } = useContent();
  return (key) => (key && media.images?.[key]) || '';
}

export const childPath = (section, child) => `${section.path}/${child.slug}`;
export const fullAddress = (school) => {
  const a = school.address || {};
  return [a.line1, a.line2, [a.state, a.pin].filter(Boolean).join(' '), a.country].filter(Boolean).join(', ');
};
