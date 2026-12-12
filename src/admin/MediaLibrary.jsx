import { useEffect, useMemo, useRef, useState } from 'react';
import { api, formatBytes, setIn } from './api.js';
import { groupOrder, buildUsageMap } from './mediaUsage.js';
import { SPORTS_DEFAULTS } from '../data/sports.js';
import PhotoEditor from './PhotoEditor.jsx';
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

/**
 * "Used on" page filter — a dropdown that lists the menu sections; the pages of a section
 * only appear when you click the arrow next to it.
 */
function PageFilter({ tree, value, onChange, counts }) {
  const [open, setOpen] = useState(false);
  const [expanded, setExpanded] = useState(() => new Set());
  const box = useRef(null);

  // close when clicking outside or pressing Esc
  useEffect(() => {
    if (!open) return undefined;
    const onDown = (e) => box.current && !box.current.contains(e.target) && setOpen(false);
    const onKey = (e) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  // when opening, unfold only the section of the page that is selected
  const toggleOpen = () => {
    if (!open) {
      const g = value.startsWith('p:') ? value.slice(2).split('|')[0] : value.startsWith('g:') ? value.slice(2) : '';
      setExpanded(new Set(g ? [g] : []));
    }
    setOpen((o) => !o);
  };
  const toggleSection = (name) =>
    setExpanded((s) => {
      const n = new Set(s);
      if (n.has(name)) n.delete(name);
      else n.add(name);
      return n;
    });
  const pick = (v) => {
    onChange(v);
    setOpen(false);
  };

  let label = 'All files';
  if (value === 'used') label = 'Used on the website';
  else if (value === 'unused') label = 'Not used anywhere';
  else if (value.startsWith('g:')) label = `${value.slice(2)} — all pages`;
  else if (value.startsWith('p:')) {
    const [g, pg] = value.slice(2).split('|');
    label = `${g} ➜ ${pg}`;
  }

  return (
    <div className="ml-pf" ref={box}>
      <button type="button" className={`ml-pf__button ${open ? 'is-open' : ''}`} onClick={toggleOpen} aria-haspopup="true" aria-expanded={open}>
        <span className="ml-pf__label">Used on: {label}</span>
        <span className="ml-pf__chev" aria-hidden="true">▾</span>
      </button>
      {open && (
        <div className="ml-pf__panel" role="menu">
          {[
            ['all', 'All files', counts.all],
            ['used', 'Used on the website', counts.inUse],
            ['unused', 'Not used anywhere', counts.unused],
          ].map(([v, text, n]) => (
            <button key={v} type="button" role="menuitem" className={`ml-pf__row ${value === v ? 'is-on' : ''}`} onClick={() => pick(v)}>
              <span>{text}</span>
              <em>{n}</em>
            </button>
          ))}
          <div className="ml-pf__title">Pages of the website</div>
          {tree.map((g) => {
            const isOpen = expanded.has(g.name);
            return (
              <div key={g.name} className={`ml-pf__section ${isOpen ? 'is-expanded' : ''}`}>
                <div className="ml-pf__sectionrow">
                  <button
                    type="button"
                    className="ml-pf__arrow"
                    onClick={() => toggleSection(g.name)}
                    aria-expanded={isOpen}
                    aria-label={`${isOpen ? 'Hide' : 'Show'} pages under ${g.name}`}
                  >
                    ▸
                  </button>
                  <button
                    type="button"
                    role="menuitem"
                    className={`ml-pf__row ml-pf__row--section ${value === `g:${g.name}` ? 'is-on' : ''}`}
                    onClick={() => (g.pages.length > 1 ? toggleSection(g.name) : pick(`g:${g.name}`))}
                  >
                    <span>{g.name}</span>
                    <em>{g.count}</em>
                  </button>
                </div>
                {isOpen && (
                  <div className="ml-pf__pages">
                    <button type="button" role="menuitem" className={`ml-pf__row ml-pf__row--page ${value === `g:${g.name}` ? 'is-on' : ''}`} onClick={() => pick(`g:${g.name}`)}>
                      <span>All {g.name === 'Every page' ? 'site-wide' : g.name} photos</span>
                      <em>{g.count}</em>
                    </button>
                    {g.pages.map((pg) => {
                      const v = `p:${g.name}|${pg.page}`;
                      return (
                        <button key={pg.page} type="button" role="menuitem" className={`ml-pf__row ml-pf__row--page ${value === v ? 'is-on' : ''}`} onClick={() => pick(v)}>
                          <span>➜ {pg.page}</span>
                          <em>{pg.count}</em>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

/** Media library — the hub for every photo, video and PDF on the website. */
/** Every page that can hold several photos: section overviews, their pages, and gallery categories. */
function photoTargets(draft) {
  const list = [];
  (draft?.sections || []).forEach((s, i) => {
    list.push({ key: `${s.title}|${s.title} overview`, group: s.title, page: `${s.title} overview`, type: 'photos', path: ['sections', i] });
    (s.children || []).forEach((ch, j) => {
      list.push({ key: `${s.title}|${ch.title}`, group: s.title, page: ch.title, type: 'photos', path: ['sections', i, 'children', j] });
      // sport pages (Karate, Football…) right under Sports — same names as the "Used on" filter
      if (ch.slug === 'sports')
        (draft?.sports?.items || SPORTS_DEFAULTS.items || []).forEach((sp, k) =>
          list.push({ key: `${s.title}|Sports › ${sp.name || 'Sport'}`, group: s.title, page: `Sports › ${sp.name || 'Sport'}`, type: 'sport', index: k }),
        );
    });
  });
  (draft?.gallery?.categories || []).forEach((c) =>
    list.push({ key: `Gallery|${c.label}`, group: 'Gallery', page: c.label, type: 'gallery', category: c.id }),
  );
  return list;
}
const getIn = (o, path) => path.reduce((x, k) => (x == null ? x : x[k]), o);

/** Small dialog: choose the section and page the new photos are for. */
function AddTargetDialog({ targets, initialGroup, onNext, onClose }) {
  const groups = [...new Set(targets.map((t) => t.group))];
  const [group, setGroup] = useState(initialGroup && groups.includes(initialGroup) ? initialGroup : groups[0]);
  const pages = targets.filter((t) => t.group === group);
  const [key, setKey] = useState(pages[0]?.key);
  const pick = targets.find((t) => t.key === key && t.group === group) || pages[0];
  return (
    <div className="a-modal" role="dialog" aria-modal="true" aria-label="Add photos to a page" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="a-modal__panel ml-addtarget">
        <div className="a-modal__head">
          <h3>Add photos to a page</h3>
          <button type="button" className="a-btn a-btn--ghost" onClick={onClose}>
            Close
          </button>
        </div>
        <p className="a-hint">Choose the section and the page, then upload photos from your computer (you can select many at once) or pick them from the media library.</p>
        <label className="ml-addtarget__field">
          <span>Section</span>
          <select
            value={group}
            onChange={(e) => {
              setGroup(e.target.value);
              setKey(targets.find((t) => t.group === e.target.value)?.key);
            }}
          >
            {groups.map((g) => (
              <option key={g} value={g}>
                {g}
              </option>
            ))}
          </select>
        </label>
        <label className="ml-addtarget__field">
          <span>Page</span>
          <select value={pick?.key} onChange={(e) => setKey(e.target.value)}>
            {pages.map((t) => (
              <option key={t.key} value={t.key}>
                ➜ {t.page}
              </option>
            ))}
          </select>
        </label>
        <div className="a-modal__foot">
          <button type="button" className="a-btn a-btn--ghost" onClick={onClose}>
            Cancel
          </button>
          <button type="button" className="a-btn a-btn--ghost" onClick={() => pick && onNext(pick, 'library')}>
            🖼 From media library
          </button>
          <button type="button" className="a-btn" onClick={() => pick && onNext(pick, 'upload')}>
            📁 Upload from computer
          </button>
        </div>
      </div>
    </div>
  );
}

export default function MediaLibrary({ media, onMediaChange, draft, update, dirty = false, reloadContent, openTab }) {
  const usage = useMemo(() => buildUsageMap(draft), [draft]);
  const usesOf = (m) => usage.get(m.url) || [];
  const [query, setQuery] = useState('');
  const [kind, setKind] = useState('all');
  const [where, setWhere] = useState('all'); // all | used | unused | g:<group> | p:<group>|<page>
  const [sort, setSort] = useState('new');
  const [busy, setBusy] = useState(''); // id being changed
  const [toast, setToast] = useState(null);
  const [details, setDetails] = useState(null); // id with details open
  const fileRef = useRef(null);
  const target = useRef(null);
  const targets = useMemo(() => photoTargets(draft), [draft]);
  const [choosing, setChoosing] = useState(false); // page chooser open
  const [adding, setAdding] = useState(null); // target page while the photo picker is open
  // the page selected in "Used on", if photos can be added to it
  const selectedTarget = where.startsWith('p:') ? targets.find((t) => t.key === where.slice(2)) : null;
  const selectedGroup = where.startsWith('g:') ? where.slice(2) : where.startsWith('p:') ? where.slice(2).split('|')[0] : '';

  const addInput = useRef(null);
  const addFor = useRef(null); // page the chosen files are for
  const [adding2, setAdding2] = useState(''); // progress text while uploading / publishing

  // + : open the computer's file chooser for the selected page (or ask which page first)
  const startUpload = (t) => {
    addFor.current = t;
    if (addInput.current) {
      addInput.current.value = '';
      addInput.current.click();
    }
  };
  const startAdd = () => (selectedTarget ? startUpload(selectedTarget) : setChoosing(true));
  const startLibrary = () => (selectedTarget ? setAdding(selectedTarget) : setChoosing(true));

  // Put the photos on the page and publish straight away
  const addPhotos = async (t, picked) => {
    if (!picked.length) return;
    if (dirty && !window.confirm('You also have other unsaved changes. Adding these photos will save those changes too. Continue?')) return;
    const stamp = Date.now().toString(36);
    let next;
    if (t.type === 'sport') {
      const S = { ...SPORTS_DEFAULTS, ...(draft.sports || {}) };
      const items = (S.items || []).map((sp, k) =>
        k === t.index
          ? { ...sp, photos: [...(sp.photos || []), ...picked.map((m) => ({ id: `sp-${m.id}-${stamp}`, photo: m.url, caption: m.alt || '', show: true }))] }
          : sp,
      );
      next = setIn(draft, ['sports'], { ...S, items });
    } else if (t.type === 'gallery') {
      next = setIn(draft, ['gallery', 'items'], [
        ...(draft.gallery?.items || []),
        ...picked.map((m) => ({ id: `g-${m.id}-${stamp}`, category: t.category, src: m.url, alt: m.alt || m.name, caption: m.alt || m.name })),
      ]);
    } else {
      next = setIn(draft, [...t.path, 'photos'], [
        ...(getIn(draft, [...t.path, 'photos']) || []),
        ...picked.map((m) => ({ id: `ph-${m.id}-${stamp}`, photo: m.url, caption: m.alt || '', show: true })),
      ]);
    }
    setAdding(null);
    setAdding2('Putting the photos on the page…');
    try {
      await api.saveContent(next);
      await reloadContent?.();
      setWhere(`p:${t.key}`);
      flash('ok', `✓ ${picked.length} photo${picked.length > 1 ? 's' : ''} added to “${t.page}” — now live on the website.`);
    } catch (e) {
      flash('error', `Photos not added: ${e.message}`);
    } finally {
      setAdding2('');
    }
  };

  const uploadAndAdd = async (files) => {
    const t = addFor.current;
    const list = [...files].filter((f) => f.type.startsWith('image/'));
    if (!t || !list.length) return;
    const added = [];
    const failed = [];
    for (let i = 0; i < list.length; i++) {
      setAdding2(`Uploading ${i + 1} of ${list.length}: ${list[i].name}`);
      try {
        added.push(await api.upload(list[i]));
      } catch (e) {
        failed.push(`${list[i].name} (${e.message})`);
      }
    }
    setAdding2('');
    if (added.length) {
      onMediaChange([...added, ...media]);
      await addPhotos(t, added);
    }
    if (failed.length) flash('error', `Not uploaded: ${failed.join(', ')}`);
  };
  const timer = useRef(0);

  const flash = (kindOf, text) => {
    clearTimeout(timer.current);
    setToast({ kind: kindOf, text });
    timer.current = setTimeout(() => setToast(null), kindOf === 'ok' ? 4000 : 7000);
  };

  // Page tree for the "Used on" filter: each menu section with its pages under it, in menu order
  const tree = useMemo(() => {
    const byGroup = new Map();
    for (const [url, uses] of usage) {
      for (const u of uses) {
        if (!byGroup.has(u.group)) byGroup.set(u.group, { files: new Set(), pages: new Map() });
        const g = byGroup.get(u.group);
        g.files.add(url);
        if (!g.pages.has(u.pageName)) g.pages.set(u.pageName, new Set());
        g.pages.get(u.pageName).add(url);
      }
    }
    // every page of the website is listed — also pages that have no photos yet — in menu order
    const pageOrder = new Map();
    photoTargets(draft).forEach((t, n) => {
      if (!byGroup.has(t.group)) byGroup.set(t.group, { files: new Set(), pages: new Map() });
      const g = byGroup.get(t.group);
      if (!g.pages.has(t.page)) g.pages.set(t.page, new Set());
      pageOrder.set(`${t.group}|${t.page}`, n);
    });
    const isMain = (pg) => Number(/( overview| main page|^Home page)$/.test(pg));
    const order = groupOrder(draft);
    const rank = (name) => (order.indexOf(name) === -1 ? order.length : order.indexOf(name));
    return [...byGroup.entries()]
      .sort((a, b) => rank(a[0]) - rank(b[0]) || a[0].localeCompare(b[0]))
      .map(([name, g]) => ({
        name,
        count: g.files.size,
        pages: [...g.pages.entries()]
          .map(([page, files]) => ({ page, count: files.size, at: pageOrder.get(`${name}|${page}`) ?? 9999 }))
          .sort((a, b) => isMain(b.page) - isMain(a.page) || a.at - b.at || a.page.localeCompare(b.page)),
      }));
  }, [usage, draft]);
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
      if (where === 'used' && !uses.length) return false;
      if (where.startsWith('g:') && !uses.some((u) => u.group === where.slice(2))) return false;
      if (where.startsWith('p:')) {
        const [g, pg] = where.slice(2).split('|');
        if (!uses.some((u) => u.group === g && u.pageName === pg)) return false;
      }
      if (q && !`${m.name} ${m.alt} ${m.group} ${uses.map((u) => u.label).join(' ')}`.toLowerCase().includes(q)) return false;
      return true;
    });
    if (sort === 'name') list.sort((a, b) => a.name.localeCompare(b.name));
    else if (sort === 'used') list.sort((a, b) => (usage.get(b.url)?.length || 0) - (usage.get(a.url)?.length || 0));
    else list.sort((a, b) => new Date(b.replacedAt || b.createdAt || 0) - new Date(a.replacedAt || a.createdAt || 0));
    return list;
  }, [media, usage, kind, where, query, sort]);

  /* ---- actions ---- */
  const [editing, setEditing] = useState(null); // media item being adjusted
  const startAdjust = (m) => {
    if (dirty) {
      flash('error', 'You have unsaved changes. Click “Save changes” (or “Discard”) at the top first, then adjust the photo.');
      return;
    }
    setEditing(m);
  };
  const saveAdjusted = async (m, file) => {
    const r = await api.replaceMedia(m.id, file);
    onMediaChange(media.map((x) => (x.id === m.id ? r.item : x)));
    await reloadContent?.();
    setEditing(null);
    flash('ok', `✓ Photo adjusted${r.replaced ? ` — updated in ${r.replaced} place${r.replaced > 1 ? 's' : ''} on the website` : ''}.`);
  };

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
        <button type="button" className={`ml-stat ${where !== 'all' && where !== 'unused' ? 'is-on' : ''}`} onClick={() => setWhere('used')}>
          <strong>{counts.inUse}</strong> used on the website
        </button>
        <button type="button" className={`ml-stat ml-stat--warn ${where === 'unused' ? 'is-on' : ''}`} onClick={() => setWhere('unused')}>
          <strong>{counts.unused}</strong> not used anywhere
        </button>
      </div>

      <Uploader onUploaded={(added) => onMediaChange([...added, ...media])} />

      <div className="a-filters ml-filters">
        <input type="search" placeholder="Search by name, description or page…" value={query} onChange={(e) => setQuery(e.target.value)} aria-label="Search media" />
        <PageFilter tree={tree} value={where} onChange={setWhere} counts={counts} />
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
        {update && (
          <li className="ml-plus">
            <input ref={addInput} type="file" multiple accept="image/*" hidden onChange={(e) => e.target.files.length && uploadAndAdd(e.target.files)} />
            <button type="button" className="ml-plus__main" onClick={startAdd} disabled={!!adding2}>
              <span className="ml-plus__icon" aria-hidden="true">
                +
              </span>
              <strong>{selectedTarget ? `Add photos to “${selectedTarget.page}”` : 'Add photos to a page'}</strong>
              <small>
                {adding2 ||
                  (selectedTarget
                    ? `${selectedTarget.group} ➜ ${selectedTarget.page} · opens your computer's files — select one or many`
                    : 'Choose the page, then select photos from your computer')}
              </small>
            </button>
            <button type="button" className="ml-plus__alt" onClick={startLibrary} disabled={!!adding2}>
              or pick from the media library
            </button>
          </li>
        )}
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
                  {m.kind === 'image' && (
                    <button type="button" className="ml-btn" onClick={() => startAdjust(m)} disabled={isBusy} title="Crop, zoom, rotate, brightness…">
                      <span aria-hidden="true">✂</span> Adjust
                    </button>
                  )}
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
        {items.length === 0 && <li className="a-hint">No files match. Try “All files”, or click + to add photos to this page.</li>}
      </ul>

      {editing && (
        <PhotoEditor
          src={editing.url}
          name={editing.name}
          saveLabel={usesOf(editing).length ? `Save — updates ${usesOf(editing).length} place${usesOf(editing).length > 1 ? 's' : ''}` : 'Save adjusted photo'}
          note={
            usesOf(editing).length
              ? `The adjusted photo replaces “${editing.name}” everywhere it is used: ${usesOf(editing).slice(0, 3).map((u) => u.label).join(', ')}${usesOf(editing).length > 3 ? '…' : ''}`
              : 'The adjusted photo replaces this file in the media library.'
          }
          onClose={() => setEditing(null)}
          onSave={(file) => saveAdjusted(editing, file)}
        />
      )}
      {choosing && (
        <AddTargetDialog
          targets={targets}
          initialGroup={selectedGroup}
          onClose={() => setChoosing(false)}
          onNext={(t, how) => {
            setChoosing(false);
            if (how === 'upload') startUpload(t);
            else setAdding(t);
          }}
        />
      )}
      {adding && (
        <MediaPicker multiple kind="image" media={media} onMediaChange={onMediaChange} onClose={() => setAdding(null)} onPick={(picked) => addPhotos(adding, picked)} />
      )}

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
