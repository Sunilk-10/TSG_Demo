import { useMemo, useRef, useState } from 'react';
import { api, formatBytes } from './api.js';
import { buildUsageMap } from './mediaUsage.js';
import './MediaLibrary.css';

const ACCEPT = {
  image: 'image/jpeg,image/png,image/webp,image/gif,image/avif',
  video: 'video/mp4,video/webm',
  document: 'application/pdf',
  any: 'image/jpeg,image/png,image/webp,image/gif,image/avif,video/mp4,video/webm,application/pdf',
};

function Uploader({ kind = 'any', onUploaded }) {
  const inputRef = useRef(null);
  const [busy, setBusy] = useState('');
  const [error, setError] = useState('');
  const [drag, setDrag] = useState(false);

  const upload = async (files) => {
    setError('');
    const list = [...files];
    const added = [];
    for (let i = 0; i < list.length; i++) {
      setBusy(`Uploading ${i + 1} of ${list.length}: ${list[i].name}`);
      try {
        added.push(await api.upload(list[i]));
      } catch (e) {
        setError(`${list[i].name}: ${e.message}`);
      }
    }
    setBusy('');
    if (added.length) onUploaded(added);
  };

  return (
    <div
      className={`a-drop ${drag ? 'is-drag' : ''}`}
      onDragOver={(e) => {
        e.preventDefault();
        setDrag(true);
      }}
      onDragLeave={() => setDrag(false)}
      onDrop={(e) => {
        e.preventDefault();
        setDrag(false);
        if (e.dataTransfer.files.length) upload(e.dataTransfer.files);
      }}
    >
      <input ref={inputRef} type="file" multiple accept={ACCEPT[kind] || ACCEPT.any} hidden onChange={(e) => e.target.files.length && upload(e.target.files)} />
      <p>
        <strong>Drag &amp; drop files here</strong> or{' '}
        <button type="button" className="a-link" onClick={() => inputRef.current?.click()}>
          browse your computer
        </button>
      </p>
      <p className="a-hint">JPG, PNG, WebP, GIF or AVIF up to 15 MB · MP4/WebM video up to 80 MB · PDF</p>
      {busy && <p className="a-status">{busy}</p>}
      {error && <p className="a-error">{error}</p>}
    </div>
  );
}

function useFiltered(media, kind) {
  const [query, setQuery] = useState('');
  const [source, setSource] = useState('all');
  const [group, setGroup] = useState('all');
  const groups = useMemo(() => [...new Set(media.map((m) => m.group).filter(Boolean))].sort(), [media]);
  const items = useMemo(
    () =>
      media.filter(
        (m) =>
          (kind === 'any' || m.kind === kind) &&
          (source === 'all' || (source === 'imported' ? m.source === 'tsggurukul.com' : m.source !== 'tsggurukul.com')) &&
          (group === 'all' || m.group === group) &&
          (!query || `${m.name} ${m.alt} ${m.group}`.toLowerCase().includes(query.toLowerCase())),
      ),
    [media, kind, source, group, query],
  );
  const controls = (
    <div className="a-filters">
      <input type="search" placeholder="Search by name or alt text…" value={query} onChange={(e) => setQuery(e.target.value)} aria-label="Search media" />
      <select value={source} onChange={(e) => setSource(e.target.value)} aria-label="Filter by source">
        <option value="all">All sources</option>
        <option value="imported">Imported from tsggurukul.com</option>
        <option value="uploaded">Uploaded here</option>
      </select>
      {groups.length > 0 && (
        <select value={group} onChange={(e) => setGroup(e.target.value)} aria-label="Filter by group">
          <option value="all">All groups</option>
          {groups.map((g) => (
            <option key={g} value={g}>
              {g}
            </option>
          ))}
        </select>
      )}
    </div>
  );
  return { items, controls };
}

const Thumb = ({ m }) =>
  m.kind === 'video' ? <video src={m.url} muted preload="metadata" /> : m.kind === 'document' ? <span className="a-doc">PDF</span> : <img src={m.url} alt={m.alt} loading="lazy" />;

/** Media library — the hub for every photo, video and PDF on the website. */
export default function MediaLibrary({ media, onMediaChange, draft, dirty = false, reloadContent, openTab }) {
  const usage = useMemo(() => buildUsageMap(draft), [draft]);
  const usesOf = (m) => usage.get(m.url) || [];
  const [query, setQuery] = useState('');
  const [kind, setKind] = useState('all');
  const [where, setWhere] = useState('all'); // all | unused | <page group>
  const [sort, setSort] = useState('new');
  const [busy, setBusy] = useState(''); // id being changed
  const [toast, setToast] = useState(null);
  const [details, setDetails] = useState(null); // id with details open
  const fileRef = useRef(null);
  const target = useRef(null);
  const timer = useRef(0);

  const flash = (kindOf, text) => {
    clearTimeout(timer.current);
    setToast({ kind: kindOf, text });
    timer.current = setTimeout(() => setToast(null), kindOf === 'ok' ? 4000 : 7000);
  };

  const groups = useMemo(() => [...new Set([...usage.values()].flat().map((u) => u.group))].sort(), [usage]);
  const counts = useMemo(() => {
    const inUse = media.filter((m) => usage.has(m.url)).length;
    return { all: media.length, inUse, unused: media.length - inUse };
  }, [media, usage]);

  const items = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = media.filter((m) => {
      const uses = usage.get(m.url) || [];
      if (kind !== 'all' && m.kind !== kind) return false;
      if (where === 'unused' && uses.length) return false;
      if (where !== 'all' && where !== 'unused' && !uses.some((u) => u.group === where)) return false;
      if (q && !`${m.name} ${m.alt} ${m.group} ${uses.map((u) => u.label).join(' ')}`.toLowerCase().includes(q)) return false;
      return true;
    });
    if (sort === 'name') list.sort((a, b) => a.name.localeCompare(b.name));
    else if (sort === 'used') list.sort((a, b) => (usage.get(b.url)?.length || 0) - (usage.get(a.url)?.length || 0));
    else list.sort((a, b) => new Date(b.replacedAt || b.createdAt || 0) - new Date(a.replacedAt || a.createdAt || 0));
    return list;
  }, [media, usage, kind, where, query, sort]);

  /* ---- actions ---- */
  const startChange = (m) => {
    if (dirty) {
      flash('error', 'You have unsaved changes. Click “Save changes” (or “Discard”) at the top first, then change the photo.');
      return;
    }
    target.current = m;
    fileRef.current.value = '';
    fileRef.current.accept = ACCEPT[m.kind] || ACCEPT.any;
    fileRef.current.click();
  };
  const doChange = async (file) => {
    const m = target.current;
    if (!m || !file) return;
    const uses = usesOf(m);
    const where_ = uses.length ? `\n\nIt will update automatically in ${uses.length} place${uses.length > 1 ? 's' : ''}:\n• ${uses.slice(0, 8).map((u) => u.label).join('\n• ')}${uses.length > 8 ? `\n• …and ${uses.length - 8} more` : ''}` : '';
    if (!window.confirm(`Replace “${m.name}” with “${file.name}”?${where_}`)) return;
    setBusy(m.id);
    try {
      const r = await api.replaceMedia(m.id, file);
      onMediaChange(media.map((x) => (x.id === m.id ? r.item : x)));
      await reloadContent?.();
      flash('ok', `✓ Photo changed${r.replaced ? ` — updated in ${r.replaced} place${r.replaced > 1 ? 's' : ''} on the website` : ''}.`);
    } catch (e) {
      flash('error', `Not changed: ${e.message}`);
    } finally {
      setBusy('');
    }
  };
  const remove = async (m) => {
    const uses = usesOf(m);
    const warn = uses.length
      ? `\n\n⚠ It is used in ${uses.length} place${uses.length > 1 ? 's' : ''}:\n• ${uses.slice(0, 8).map((u) => u.label).join('\n• ')}\n\nThose places will show an empty space. Tip: use “Change” instead to replace it.`
      : '';
    if (!window.confirm(`Delete “${m.name}” permanently?${warn}`)) return;
    try {
      await api.deleteMedia(m.id);
      onMediaChange(media.filter((x) => x.id !== m.id));
      flash('ok', `Deleted “${m.name}”.`);
    } catch (e) {
      flash('error', `Not deleted: ${e.message}`);
    }
  };
  const saveAlt = async (m, alt) => {
    if (alt === m.alt) return;
    try {
      const updated = await api.updateMedia(m.id, { alt });
      onMediaChange(media.map((x) => (x.id === m.id ? updated : x)));
      flash('ok', '✓ Description saved.');
    } catch (e) {
      flash('error', e.message);
    }
  };
  const copy = async (u) => {
    try {
      await navigator.clipboard.writeText(new URL(u, window.location.origin).href);
      flash('ok', '✓ Link copied.');
    } catch {
      /* clipboard blocked */
    }
  };

  return (
    <div className="ml">
      <input ref={fileRef} type="file" hidden onChange={(e) => e.target.files[0] && doChange(e.target.files[0])} />

      <div className="ml-stats">
        <button type="button" className={`ml-stat ${where === 'all' ? 'is-on' : ''}`} onClick={() => setWhere('all')}>
          <strong>{counts.all}</strong> files
        </button>
        <button type="button" className={`ml-stat ${where !== 'all' && where !== 'unused' ? 'is-on' : ''}`} onClick={() => setWhere(groups[0] || 'all')}>
          <strong>{counts.inUse}</strong> used on the website
        </button>
        <button type="button" className={`ml-stat ml-stat--warn ${where === 'unused' ? 'is-on' : ''}`} onClick={() => setWhere('unused')}>
          <strong>{counts.unused}</strong> not used anywhere
        </button>
      </div>

      <Uploader onUploaded={(added) => onMediaChange([...added, ...media])} />

      <div className="a-filters ml-filters">
        <input type="search" placeholder="Search by name, description or page…" value={query} onChange={(e) => setQuery(e.target.value)} aria-label="Search media" />
        <select value={where} onChange={(e) => setWhere(e.target.value)} aria-label="Show files used on">
          <option value="all">All pages</option>
          {groups.map((g) => (
            <option key={g} value={g}>
              Used on: {g}
            </option>
          ))}
          <option value="unused">Not used anywhere</option>
        </select>
        <select value={kind} onChange={(e) => setKind(e.target.value)} aria-label="File type">
          <option value="all">Photos, videos &amp; PDFs</option>
          <option value="image">Photos</option>
          <option value="video">Videos</option>
          <option value="document">PDFs</option>
        </select>
        <select value={sort} onChange={(e) => setSort(e.target.value)} aria-label="Sort">
          <option value="new">Newest first</option>
          <option value="used">Most used first</option>
          <option value="name">Name A–Z</option>
        </select>
      </div>
      <p className="a-hint">
        Showing {items.length} of {media.length}. Click a photo to see it on its page · <strong>Change</strong> replaces it everywhere it is used.
      </p>

      <ul className="ml-grid">
        {items.map((m) => {
          const uses = usesOf(m);
          const first = uses[0];
          const isBusy = busy === m.id;
          return (
            <li key={m.id} className={`ml-card ${isBusy ? 'is-busy' : ''}`}>
              <a
                className="ml-card__thumb"
                href={first ? first.page : m.url}
                target="_blank"
                rel="noreferrer"
                title={first ? `Open “${first.label}” on the website` : 'Not used on any page — open the file'}
              >
                <Thumb m={m} />
                <span className={`ml-badge ${uses.length ? 'is-used' : 'is-unused'}`}>{uses.length ? `Used in ${uses.length}` : 'Not used'}</span>
                <span className="ml-card__go">{first ? 'Go to page ↗' : 'Open file ↗'}</span>
                {isBusy && <span className="ml-card__busy">Changing…</span>}
              </a>

              <div className="ml-card__body">
                <strong className="ml-card__name" title={m.name}>
                  {m.name}
                </strong>
                <small className="ml-card__meta">
                  {m.kind === 'image' ? 'Photo' : m.kind === 'video' ? 'Video' : 'PDF'} · {formatBytes(m.size)}
                  {m.replacedAt ? ' · changed' : ''}
                </small>

                {uses.length > 0 ? (
                  <ul className="ml-uses">
                    {uses.slice(0, 3).map((u, i) => (
                      <li key={i}>
                        <a href={u.page} target="_blank" rel="noreferrer" title="Open this page on the website">
                          {u.label}
                        </a>
                        {openTab && (
                          <button type="button" className="ml-edit" onClick={() => openTab(u.tab)} title="Edit this in the admin panel">
                            Edit
                          </button>
                        )}
                      </li>
                    ))}
                    {uses.length > 3 && (
                      <li>
                        <button type="button" className="a-link" onClick={() => setDetails(details === m.id ? null : m.id)}>
                          {details === m.id ? 'Show less' : `+${uses.length - 3} more`}
                        </button>
                      </li>
                    )}
                    {details === m.id &&
                      uses.slice(3).map((u, i) => (
                        <li key={`more-${i}`}>
                          <a href={u.page} target="_blank" rel="noreferrer">
                            {u.label}
                          </a>
                          {openTab && (
                            <button type="button" className="ml-edit" onClick={() => openTab(u.tab)}>
                              Edit
                            </button>
                          )}
                        </li>
                      ))}
                  </ul>
                ) : (
                  <p className="ml-unused">Not shown on any page yet. Add it from a page in the admin panel (Images, Gallery, Pages…).</p>
                )}

                <div className="ml-actions">
                  <button type="button" className="ml-btn ml-btn--primary" onClick={() => startChange(m)} disabled={isBusy}>
                    <span aria-hidden="true">⟳</span> Change
                  </button>
                  <a className="ml-btn" href={m.url} target="_blank" rel="noreferrer">
                    <span aria-hidden="true">⤢</span> Open
                  </a>
                  <button type="button" className="ml-btn ml-btn--danger" onClick={() => remove(m)} disabled={isBusy}>
                    <span aria-hidden="true">🗑</span> Delete
                  </button>
                </div>

                <details className="ml-more">
                  <summary>Description &amp; link</summary>
                  <input type="text" defaultValue={m.alt} placeholder="Describe the photo (for Google & screen readers)" aria-label={`Description for ${m.name}`} onBlur={(e) => saveAlt(m, e.target.value)} />
                  <button type="button" className="a-link" onClick={() => copy(m.url)}>
                    Copy link
                  </button>
                </details>
              </div>
            </li>
          );
        })}
        {items.length === 0 && <li className="a-hint">No files match. Try “All pages”, or upload a new file above.</li>}
      </ul>

      {toast && (
        <div className={`ml-toast ml-toast--${toast.kind}`} role="status" aria-live="polite">
          {toast.text}
        </div>
      )}
    </div>
  );
}

/** Modal for choosing one (or many) files from the library, with upload. */
export function MediaPicker({ kind = 'image', multiple = false, media, onMediaChange, onPick, onClose }) {
  const { items, controls } = useFiltered(media, kind);
  const [selected, setSelected] = useState([]);
  const [mismatch, setMismatch] = useState('');
  const toggle = (m) => {
    if (!multiple) return onPick([m]);
    setSelected((s) => (s.some((x) => x.id === m.id) ? s.filter((x) => x.id !== m.id) : [...s, m]));
  };
  return (
    <div className="a-modal" role="dialog" aria-modal="true" aria-label="Choose from media library" onClick={onClose}>
      <div className="a-modal__panel" onClick={(e) => e.stopPropagation()}>
        <div className="a-modal__head">
          <h2>Choose {kind === 'video' ? 'a video' : kind === 'document' ? 'a file' : multiple ? 'photos' : 'an image'}</h2>
          <button type="button" className="a-btn a-btn--ghost" onClick={onClose}>
            Close
          </button>
        </div>
        <Uploader
          kind={kind}
          onUploaded={(added) => {
            onMediaChange([...added, ...media]);
            const fit = added.filter((m) => kind === 'any' || m.kind === kind);
            const wrong = added.filter((m) => !fit.includes(m));
            setMismatch(
              wrong.length
                ? `${wrong.map((m) => m.name).join(', ')} ${wrong.length > 1 ? 'are' : 'is'} a ${wrong[0].kind}, not ${kind === 'image' ? 'an image' : `a ${kind}`}. It was added to the media library — use the matching field (e.g. “Hero video”) to place it.`
                : '',
            );
            if (!multiple && fit[0]) onPick([fit[0]]);
            else setSelected((s) => [...s, ...fit]);
          }}
        />
        {mismatch && <p className="a-alert a-alert--warn">{mismatch}</p>}
        {controls}
        <ul className="a-media-grid a-media-grid--pick">
          {items.map((m) => {
            const on = selected.some((x) => x.id === m.id);
            return (
              <li key={m.id}>
                <button type="button" className={`a-pick ${on ? 'is-on' : ''}`} onClick={() => toggle(m)} aria-pressed={multiple ? on : undefined}>
                  <Thumb m={m} />
                  <span>{m.name}</span>
                </button>
              </li>
            );
          })}
          {items.length === 0 && <li className="a-hint">No matching files. Upload one above.</li>}
        </ul>
        {multiple && (
          <div className="a-modal__foot">
            <span>{selected.length} selected</span>
            <button type="button" className="a-btn" disabled={!selected.length} onClick={() => onPick(selected)}>
              Add selected
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
