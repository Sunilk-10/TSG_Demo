import { useEffect, useState } from 'react';
import { api } from './api.js';
import { Checkbox, ImageField, Repeater, StringList, Switch, TextArea, TextInput } from './fields.jsx';
import { MediaPicker } from './MediaLibrary.jsx';
import PagePhotos from './PagePhotos.jsx';
import SportsPanel from './SportsPanel.jsx';
import { SPORTS_DEFAULTS } from '../data/sports.js';
import { CLUB_GROUPS } from '../data/clubs.js';
import MailSettings from './MailSettings.jsx';
import CbtPopupControl from './CbtPopupControl.jsx';
import { SLOT_LABELS } from './slotLabels.js';
import FeesPanel from './FeesPanel.jsx';
import PridePanel from './PridePanel.jsx';
import LifePanel from './LifePanel.jsx';
import { CareersPanel, ContactPanel } from './ContactPanels.jsx';
import { PRIVACY_DEFAULTS } from '../data/privacy.js';

export { SLOT_LABELS };

/* ---------------- Online entrance test switch (used on Dashboard + School info) ---------------- */

function CbtControl({ draft, update, dirty, media, onMediaChange }) {
  const s = draft.school;
  const on = s.cbtEnabled !== false;
  return (
    <section className={`a-box a-cbt ${on ? 'is-on' : 'is-off'}`}>
      <div className="a-row">
        <h2>Online Entrance Test (CBT)</h2>
        <span className="a-row__actions">
          <Switch label="Status" checked={on} onChange={(v) => update(['school', 'cbtEnabled'], v)} onText="OPEN" offText="CLOSED" />
        </span>
      </div>
      <p className="a-hint">
        {on
          ? 'Visitors see a “Go to the CBT portal” button on the Admissions page, top strip and footer.'
          : 'The portal link is removed from the top bar and hidden elsewhere. Visitors see the message below on the Admissions page instead.'}
      </p>
      {!on && (
        <TextArea
          label="Message shown to visitors while the test is closed"
          value={s.cbtClosedMessage}
          onChange={(v) => update(['school', 'cbtClosedMessage'], v)}
          rows={3}
        />
      )}
      {!s.cbtPortalUrl && <p className="a-alert a-alert--warn">No portal URL is set (School info), so nothing is shown either way.</p>}
      {dirty && <p className="a-status">Press “Save changes” (top right) to apply this on the website.</p>}
      <p className="a-hint">
        Note: this controls the links on this website only. Anyone with the direct portal address can still reach tsggurukul.cbtexam.in —
        close registration on the portal itself too.
      </p>
      <CbtPopupControl draft={draft} update={update} media={media} onMediaChange={onMediaChange} />
    </section>
  );
}

/* ---------------- Dashboard ---------------- */

export function Dashboard({ draft, update, media, onMediaChange, reloadContent, dirty, defaultPassword, newApplications = 0, newEnquiries = 0, newFeedback = 0, openTab }) {
  const [imp, setImp] = useState(null);
  const [backups, setBackups] = useState([]);
  const [msg, setMsg] = useState('');

  useEffect(() => {
    api.importStatus().then(setImp).catch(() => {});
    api.backups().then(setBackups).catch(() => {});
  }, []);

  useEffect(() => {
    if (!imp?.running) return undefined;
    const t = setInterval(async () => {
      const s = await api.importStatus();
      setImp(s);
      if (!s.running) {
        onMediaChange(await api.media());
        await reloadContent();
      }
    }, 1500);
    return () => clearInterval(t);
  }, [imp?.running, onMediaChange, reloadContent]);

  const start = async () => {
    if (dirty && !window.confirm('You have unsaved changes. The import updates image slots on the server and will reload content, discarding unsaved edits. Continue?')) return;
    setImp(await api.startImport());
  };

  const restore = async (id) => {
    if (!window.confirm('Restore this backup? Current content is backed up first, so you can undo.')) return;
    await api.restore(id);
    await reloadContent();
    setMsg('Backup restored.');
    setBackups(await api.backups());
  };

  const imported = media.filter((m) => m.source === 'tsggurukul.com').length;
  const slots = Object.entries(draft.media.images);
  const filled = slots.filter(([, v]) => v).length;
  const pending = draft.sections.flatMap((s) => s.children.flatMap((c) => (c.blocks || []).filter((b) => b.pending))).length;

  return (
    <div className="a-stack">
      {defaultPassword && (
        <p className="a-alert a-alert--warn">
          You are using the default admin password. Set <code>ADMIN_PASSWORD</code> in the <code>.env</code> file and restart the server.
        </p>
      )}
      {newEnquiries > 0 && (
        <p className="a-alert a-alert--info">
          <strong>{newEnquiries} new admission enquir{newEnquiries > 1 ? 'ies' : 'y'}</strong> waiting for a reply.{' '}
          <button type="button" className="a-link" onClick={() => openTab?.('enquiries')}>
            Open admission enquiries →
          </button>
        </p>
      )}
      {newFeedback > 0 && (
        <p className="a-alert a-alert--info">
          <strong>{newFeedback} new feedback / grievance message{newFeedback > 1 ? 's' : ''}</strong> waiting.{' '}
          <button type="button" className="a-link" onClick={() => openTab?.('feedback')}>
            Open feedback &amp; grievances →
          </button>
        </p>
      )}
      {newApplications > 0 && (
        <p className="a-alert a-alert--info">
          <strong>{newApplications} new job application{newApplications > 1 ? 's' : ''}</strong> waiting for review.{' '}
          <button type="button" className="a-link" onClick={() => openTab?.('applications')}>
            Open job applications →
          </button>
        </p>
      )}
      <div className="a-cards">
        <div className="a-stat"><strong>{media.length}</strong><span>files in media library</span></div>
        <div className="a-stat"><strong>{imported}</strong><span>imported from tsggurukul.com</span></div>
        <div className="a-stat"><strong>{filled}/{slots.length}</strong><span>page image slots filled</span></div>
        <div className="a-stat"><strong>{draft.gallery.items.filter((i) => i.src).length}</strong><span>gallery photos</span></div>
        <div className="a-stat"><strong>{pending}</strong><span>blocks awaiting approval</span></div>
      </div>

      <CbtControl draft={draft} update={update} dirty={dirty} media={media} onMediaChange={onMediaChange} />

      <section className="a-box">
        <h2>Import photos from tsggurukul.com</h2>
        <p>
          Downloads the school’s photographs from the current website (logo, banners, page photos, photo gallery and achievers)
          into the media library. Files already imported are skipped. Empty image slots and an empty gallery are filled
          automatically — images you have already chosen are never replaced.
        </p>
        {imp?.running ? (
          <p className="a-status">
            Importing… {imp.done} / {imp.total}
            <progress value={imp.done} max={imp.total} />
          </p>
        ) : (
          <button type="button" className="a-btn" onClick={start}>
            {imported ? 'Re-run import (fetch anything missing)' : 'Import photos now'}
          </button>
        )}
        {imp?.finishedAt && !imp.running && (
          <p className="a-hint">
            Last run: {imp.ok} downloaded, {imp.skipped} already present, {imp.failed.length} failed.
          </p>
        )}
        {imp?.failed?.length > 0 && !imp.running && (
          <details>
            <summary>Show failed downloads</summary>
            <ul className="a-small-list">
              {imp.failed.map((f) => (
                <li key={f.url}>
                  {f.url} — {f.error}
                </li>
              ))}
            </ul>
          </details>
        )}
      </section>

      <section className="a-box">
        <h2>Content backups</h2>
        <p className="a-hint">A backup is taken automatically before every save. The 30 most recent are kept.</p>
        {msg && <p className="a-status">{msg}</p>}
        {backups.length === 0 ? (
          <p className="a-hint">No backups yet.</p>
        ) : (
          <ul className="a-small-list">
            {backups.slice(0, 8).map((b) => (
              <li key={b.id}>
                {b.createdAt.replace(/T(\d\d)-(\d\d)-(\d\d).*/, ' $1:$2:$3')}{' '}
                <button type="button" className="a-link" onClick={() => restore(b.id)}>
                  Restore
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

/* ---------------- Images (all slots) ---------------- */

export function ImagesPanel({ draft, update, media, onMediaChange }) {
  const img = (key) => draft.media.images[key] || '';
  const mp = { media, onMediaChange };
  return (
    <div className="a-stack">
      <section className="a-box">
        <h2>Brand &amp; hero</h2>
        <div className="a-grid">
          <ImageField label="School logo" value={draft.media.logo} onChange={(v) => update(['media', 'logo'], v)} hint="Use the official logo only." {...mp} />
          <ImageField
            label="Hero photo (also the video poster)"
            value={draft.media.heroPoster}
            onChange={(v) => {
              // A video picked here belongs in the hero-video slot
              if (/\.webm$/i.test(v)) update(['media', 'heroVideo', 'webm'], v);
              else if (/\.(mp4|m4v|mov)$/i.test(v)) update(['media', 'heroVideo', 'mp4'], v);
              else update(['media', 'heroPoster'], v);
            }}
            hint="A photo shown while the video loads, or on its own if there is no video."
            {...mp}
          />
          <ImageField kind="video" label="Hero video (MP4)" value={draft.media.heroVideo?.mp4} onChange={(v) => update(['media', 'heroVideo', 'mp4'], v)} hint="Muted, looping campus tour. Under 15 MB is ideal." {...mp} />
          <ImageField kind="video" label="Hero video (WebM, optional)" value={draft.media.heroVideo?.webm} onChange={(v) => update(['media', 'heroVideo', 'webm'], v)} {...mp} />
        </div>
      </section>
      <section className="a-box">
        <h2>Page images</h2>
        <p className="a-hint">Each slot is used for that page’s banner and introduction photo, and on the cards that link to it.</p>
        <div className="a-grid a-grid--3">
          {Object.keys(draft.media.images).map((key) => (
            <ImageField key={key} label={SLOT_LABELS[key] || key} value={img(key)} onChange={(v) => update(['media', 'images', key], v)} {...mp} />
          ))}
        </div>
      </section>
    </div>
  );
}

/* ---------------- Home ---------------- */

export function HomePanel({ draft, update }) {
  const h = draft.home;
  const set = (k) => (v) => update(['home', k], v);
  return (
    <div className="a-stack">
      <section className="a-box">
        <h2>Hero</h2>
        <div className="a-grid">
          <TextInput label="Small heading above title" value={h.heroEyebrow} onChange={set('heroEyebrow')} />
          <TextArea label="Main title" value={h.heroTitle} onChange={set('heroTitle')} rows={2} hint="Press Enter for a line break." wide={false} />
          <TextArea label="Supporting text" value={h.heroLead} onChange={set('heroLead')} />
        </div>
        <p className="a-hint">Change the hero photo / video under “Images”.</p>
      </section>
      <section className="a-box">
        <h2>Welcome section</h2>
        <div className="a-grid">
          <TextInput label="Small heading" value={h.welcomeEyebrow} onChange={set('welcomeEyebrow')} />
          <TextInput label="Title" value={h.welcomeTitle} onChange={set('welcomeTitle')} />
          <TextArea label="Lead paragraph" value={h.welcomeLead} onChange={set('welcomeLead')} />
          <TextArea label="Paragraph" value={h.welcomeText} onChange={set('welcomeText')} rows={4} />
        </div>
        <Repeater
          label="At-a-glance figures"
          items={h.stats}
          onChange={set('stats')}
          newItem={() => ({ value: '', label: '' })}
          itemTitle={(s) => s.value || 'New figure'}
          addLabel="Add figure"
          render={(s, setS) => (
            <>
              <TextInput label="Figure" value={s.value} onChange={(v) => setS({ ...s, value: v })} />
              <TextInput label="Label" value={s.label} onChange={(v) => setS({ ...s, label: v })} />
            </>
          )}
        />
      </section>
      <section className="a-box">
        <h2>Photo section (Life at TSG)</h2>
        <p className="a-hint">The sliding photo section near the end of the home page is now edited in its own tab: “Life at TSG”.</p>
      </section>
    </div>
  );
}

/* ---------------- Pages (sections + subpages) ---------------- */

/** Admin › Student Clubs — its own tab (the clubs are edited often). Same editor as Pages, showing only the clubs section. */
export function ClubsPanel(props) {
  if (!props.draft.sections.some((s) => s.id === 'clubs')) {
    return <p className="a-alert a-alert--warn">The TSG Student Clubs section was not found. Restart the website (start-dev.bat) and reload this page.</p>;
  }
  return <PagesPanel {...props} onlySection="clubs" />;
}

/** Every page of the website that is not inside a section — edited with the panels that already exist. */
const OTHER_PAGES = [
  { key: 'home', label: '🏠 Home page', path: '/', crumb: 'Home page — text & sections', render: (p) => <HomePanel {...p} /> },
  { key: 'home-pride', label: 'Pride of TSG (results)', parent: 'home', path: '/', render: (p) => <PridePanel {...p} /> },
  { key: 'home-leaders', label: 'Leadership messages', parent: 'home', path: '/', render: (p) => <LeadershipPanel {...p} /> },
  { key: 'home-life', label: 'Life at TSG photos', parent: 'home', path: '/', render: (p) => <LifePanel {...p} /> },
  { key: 'home-popup', label: 'Admission test & pop-up', parent: 'home', path: '/', render: (p) => <CbtControl {...p} /> },
  { key: 'gallery', label: '🖼 Gallery', path: '/gallery', render: (p) => <GalleryPanel {...p} /> },
  { key: 'admissions', label: '📝 Admissions', path: '/admissions', render: (p) => <AdmissionsPanel {...p} /> },
  { key: 'fees', label: '💰 Fee Details', path: '/admissions/fees', render: (p) => <FeesPanel {...p} /> },
  { key: 'careers', label: '💼 Careers', path: '/careers', render: (p) => <CareersPanel {...p} /> },
  { key: 'contact', label: '📞 Contact', path: '/contact', render: (p) => <ContactPanel {...p} /> },
  { key: 'privacy', label: '🔒 Privacy policy', path: '/privacy-policy', render: (p) => <PrivacyPanel {...p} /> },
  { key: 'school', label: '🏫 School details (header & footer)', path: '/', render: (p) => <SchoolPanel {...p} /> },
  { key: 'images', label: '🗂 All page images', path: '/', render: (p) => <ImagesPanel {...p} /> },
];

export function PagesPanel({ draft, update, media, onMediaChange, onlySection, openTab, dirty }) {
  // Pages shows every section (Student Clubs included); the Student Clubs tab shows only the clubs.
  const visible = draft.sections.map((s, i) => [s, i]).filter(([s]) => (onlySection ? s.id === onlySection : true));
  const [expanded, setExpanded] = useState(true); // is the selected section's page list open?
  const [sIdx, setSIdx] = useState(visible[0]?.[1] ?? 0);
  const [cIdx, setCIdx] = useState(-1); // -1 = overview
  const [spIdx, setSpIdx] = useState(-1); // a sport page under Sports (-1 = the Sports page itself)
  const [other, setOther] = useState(null); // key of an "Other page" being edited
  const [search, setSearch] = useState('');
  const section = draft.sections[sIdx];
  const sports = (draft.sports?.items || SPORTS_DEFAULTS.items || []);
  const addSport = (j) => {
    const S = { ...SPORTS_DEFAULTS, ...(draft.sports || {}) };
    const items = [...(S.items || []), { slug: '', name: 'New sport', show: true, tagline: '', intro: '', metaTitle: '', metaDescription: '', highlights: [], blocks: [], photos: [] }];
    update(['sports'], { ...S, items });
    setCIdx(j);
    setSpIdx(items.length - 1);
  };
  const base = ['sections', sIdx];
  const mp = { media, onMediaChange };
  const slotImage = (key) => draft.media.images[key] || '';

  // ---- clubs: add / remove / reorder (TSG Student Clubs section) ----
  const isClubs = section?.id === 'clubs';
  const addClub = () => {
    const stamp = Date.now().toString(36);
    const slug = `new-club-${stamp}`;
    const next = [
      ...section.children,
      {
        slug,
        title: 'New Club',
        icon: '⭐',
        color: '#244b39',
        group: CLUB_GROUPS[0],
        image: `club-${stamp}`,
        summary: 'A short line about the club.',
        description: '',
        intro: '',
        highlights: [],
        facts: [],
        blocks: [],
        photos: [],
        show: true,
      },
    ];
    update([...base, 'children'], next);
    setCIdx(next.length - 1);
  };
  // ---- any section: add / duplicate a page ----
  const addPage = () => {
    if (isClubs) return addClub();
    const stamp = Date.now().toString(36);
    const next = [
      ...section.children,
      { slug: `new-page-${stamp}`, title: 'New page', image: `page-${stamp}`, summary: 'A short line about this page.', description: '', intro: '', highlights: [], facts: [], blocks: [], photos: [], show: true },
    ];
    update([...base, 'children'], next);
    setCIdx(next.length - 1);
  };
  const duplicatePage = (j) => {
    const src = section.children[j];
    const stamp = Date.now().toString(36);
    const copy = { ...structuredClone(src), slug: `${src.slug}-copy-${stamp}`, title: `${src.title} (copy)`, show: false };
    const next = [...section.children.slice(0, j + 1), copy, ...section.children.slice(j + 1)];
    update([...base, 'children'], next);
    setCIdx(j + 1);
  };
  const moveClub = (j, d) => {
    const k = j + d;
    if (k < 0 || k >= section.children.length) return;
    const next = [...section.children];
    [next[j], next[k]] = [next[k], next[j]];
    update([...base, 'children'], next);
    setCIdx(k);
  };
  const removeClub = (j) => {
    if (section.children[j].slug === 'sports') {
      window.alert('The Sports page holds all the sport pages, so it cannot be deleted. You can hide it instead.');
      return;
    }
    if (!window.confirm(`Delete the “${section.children[j].title}” page? (Its photos stay in the media library.)`)) return;
    update([...base, 'children'], section.children.filter((_, x) => x !== j));
    setCIdx(-1);
  };

  const openSection = (i) => {
    setOther(null);
    setSIdx(i);
    setCIdx(-1);
    setSpIdx(-1);
    setExpanded(true);
  };
  const openPage = (i, j, k = -1) => {
    setOther(null);
    setSIdx(i);
    setCIdx(j);
    setSpIdx(k);
    setExpanded(true);
    setSearch('');
  };
  const openOther = (key) => {
    setOther(key);
    setSearch('');
  };

  // search across every page
  const q = search.trim().toLowerCase();
  const results = !q
    ? []
    : [
        ...visible.flatMap(([s, i]) => [
          ...(s.title.toLowerCase().includes(q) ? [{ label: `${s.title} — overview`, go: () => openPage(i, -1) }] : []),
          ...s.children
            .map((c, j) => [c, j])
            .filter(([c]) => `${c.title} ${c.summary || ''}`.toLowerCase().includes(q))
            .map(([c, j]) => ({ label: `${s.title} › ${c.title}`, go: () => openPage(i, j) })),
          ...(s.children.some((c) => c.slug === 'sports')
            ? sports
                .map((sp, k) => [sp, k])
                .filter(([sp]) => (sp.name || '').toLowerCase().includes(q))
                .map(([sp, k]) => ({ label: `${s.title} › Sports › ${sp.name}`, go: () => openPage(i, s.children.findIndex((c) => c.slug === 'sports'), k) }))
            : []),
        ]),
        ...(onlySection ? [] : OTHER_PAGES.filter((o) => o.label.toLowerCase().includes(q)).map((o) => ({ label: o.label, go: () => openOther(o.key) }))),
      ];
  const otherPage = OTHER_PAGES.find((o) => o.key === other);
  const panelProps = { draft, update, media, onMediaChange, dirty, openTab };
  // clicking a section: opens it; clicking the open section again folds its page list away (and opens it again)
  const toggleSection = (i) => {
    if (other) return openSection(i);
    if (i === sIdx) {
      setExpanded((e) => !e);
      setCIdx(-1);
      setSpIdx(-1);
    } else openSection(i);
  };

  return (
    <>
    {onlySection === 'clubs' && (
      <p className="a-alert a-alert--info">
        Add, edit, reorder or hide clubs here. Click <strong>TSG Student Clubs</strong> on the left for the clubs page itself (banner, introduction, home-page band), or a club
        for its own page. Remember to click <strong>Save changes</strong>.
      </p>
    )}
    {!onlySection && draft.sections.some((s) => s.id === 'clubs') && (
      <p className="a-hint">
        TSG Student Clubs are below and also have their own tab:{' '}
        {openTab ? (
          <button type="button" className="a-link" onClick={() => openTab('clubs')}>
            open Student Clubs →
          </button>
        ) : (
          <strong>Student Clubs</strong>
        )}
      </p>
    )}
    {/* every section always visible at the top */}
    {!onlySection && (
    <div className="a-pages__tabs" role="tablist" aria-label="Website sections">
      {visible.map(([s, i]) => (
        <button key={s.id} type="button" role="tab" aria-selected={i === sIdx} className={i === sIdx ? 'is-on' : ''} onClick={() => openSection(i)}>
          {s.title}
          <span>{s.children.length}</span>
        </button>
      ))}
    </div>
    )}
    <div className="a-pages">
      <nav className="a-pages__nav" aria-label="Pages">
        <input
          type="search"
          className="a-pages__search"
          placeholder="🔍 Find a page…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          aria-label="Find a page"
        />
        {q && (
          <ul className="a-pages__results">
            {results.length ? (
              results.slice(0, 30).map((r) => (
                <li key={r.label}>
                  <button type="button" onClick={r.go}>
                    {r.label}
                  </button>
                </li>
              ))
            ) : (
              <li className="a-hint">No page found.</li>
            )}
          </ul>
        )}
        {!q && !onlySection && <p className="a-pages__group">Website sections</p>}
        {!q && visible.map(([s, i]) => (
          <div key={s.id}>
            <button
              type="button"
              className={`a-pages__sec ${!other && i === sIdx && cIdx === -1 ? 'is-on' : ''} ${!other && i === sIdx && expanded ? 'is-open' : ''}`}
              onClick={() => toggleSection(i)}
              aria-expanded={!other && i === sIdx && expanded}
              style={{ opacity: s.show === false ? 0.55 : 1 }}
            >
              <span className="a-pages__chev" aria-hidden="true">
                ▸
              </span>
              {s.title}
              <span className="a-pages__count">{s.children.length}</span>
            </button>
            {!other && i === sIdx && expanded && (
              <ul>
                {s.children.map((c, j) => (
                  <li key={c.slug}>
                    <button type="button" className={j === cIdx && spIdx === -1 ? 'is-on' : ''} onClick={() => { setCIdx(j); setSpIdx(-1); }} style={{ opacity: c.show === false ? 0.55 : 1 }}>
                      {s.id === 'clubs' && c.icon ? `${c.icon} ` : ''}
                      {c.title}
                      {c.slug === 'sports' && <span className="a-pages__count">{sports.length}</span>}
                    </button>
                    {c.slug === 'sports' && j === cIdx && (
                      <ul className="a-pages__sub">
                        {sports.map((sp, k) => (
                          <li key={k}>
                            <button type="button" className={k === spIdx ? 'is-on' : ''} onClick={() => setSpIdx(k)} style={{ opacity: sp.show === false ? 0.55 : 1 }}>
                              ➜ {sp.name || 'Untitled'}
                            </button>
                          </li>
                        ))}
                        <li>
                          <button type="button" className="a-pages__add" onClick={() => addSport(j)}>
                            + Add sport
                          </button>
                        </li>
                      </ul>
                    )}
                  </li>
                ))}
                <li>
                  <button type="button" className="a-pages__add" onClick={addPage}>
                    {s.id === 'clubs' ? '+ Add club' : '+ Add page'}
                  </button>
                </li>
              </ul>
            )}
          </div>
        ))}
        {!q && !onlySection && (
          <>
            <p className="a-pages__group">Other pages</p>
            {OTHER_PAGES.map((o) => (
              <button
                key={o.key}
                type="button"
                className={`a-pages__other ${o.parent ? 'a-pages__other--sub' : ''} ${other === o.key ? 'is-on' : ''}`}
                onClick={() => openOther(o.key)}
              >
                {o.parent ? '➜ ' : ''}
                {o.label}
              </button>
            ))}
          </>
        )}
      </nav>

      {otherPage ? (
        <div className="a-stack" key={`other-${other}`}>
          <p className="a-crumb">
            Other pages › {otherPage.crumb || `${otherPage.parent ? 'Home page › ' : ''}${otherPage.label.replace(/^[^A-Za-z0-9]+/, '')}`} ·{' '}
            <a href={otherPage.path} target="_blank" rel="noreferrer">
              view ↗
            </a>
          </p>
          {otherPage.render(panelProps)}
        </div>
      ) : (
      <div className="a-stack" key={`${sIdx}-${cIdx}-${spIdx}`}>
        {cIdx === -1 ? (
          <section className="a-box">
            <p className="a-crumb">
              {section.title} › Overview page · <a href={section.path} target="_blank" rel="noreferrer">view ↗</a>
            </p>
            <div className="a-grid">
              <div className="a-field">
                <Checkbox label="Show this section in the website menu and footer" checked={section.show !== false} onChange={(v) => update([...base, 'show'], v)} />
              </div>
              <TextInput label="Menu label" value={section.label} onChange={(v) => update([...base, 'label'], v)} />
              <TextInput label="Page title" value={section.title} onChange={(v) => update([...base, 'title'], v)} />
              <TextInput label="Small heading" value={section.eyebrow} onChange={(v) => update([...base, 'eyebrow'], v)} />
              <TextInput label="Tagline" value={section.tagline} onChange={(v) => update([...base, 'tagline'], v)} />
              <TextArea label="Introduction" value={section.intro} onChange={(v) => update([...base, 'intro'], v)} rows={4} />
              <TextArea label="Note (optional)" value={section.note} onChange={(v) => update([...base, 'note'], v)} rows={2} />
              <TextArea label="Search engine description" value={section.description} onChange={(v) => update([...base, 'description'], v)} rows={2} hint="Shown in Google results. About 150 characters." />
              <ImageField label={`Banner image (${SLOT_LABELS[section.image] || section.image})`} value={slotImage(section.image)} onChange={(v) => update(['media', 'images', section.image], v)} {...mp} />
            </div>
          </section>
        ) : null}
        {cIdx === -1 && isClubs && (
          <section className="a-box">
            <h3>Clubs on the home page</h3>
            <div className="a-grid">
              <div className="a-field">
                <Checkbox label="Show the clubs band on the home page" checked={section.showOnHome !== false} onChange={(v) => update([...base, 'showOnHome'], v)} />
              </div>
              <TextInput label="Small heading" value={section.homeEyebrow} onChange={(v) => update([...base, 'homeEyebrow'], v)} />
              <TextInput label="Title" value={section.homeTitle} onChange={(v) => update([...base, 'homeTitle'], v)} />
              <TextArea label="Text" value={section.homeText} onChange={(v) => update([...base, 'homeText'], v)} rows={2} />
            </div>
            <p className="a-hint">The first 4 clubs (in the order of the list on the left) are shown as cards; the rest appear as small buttons.</p>
            <h3>Box at the bottom of the clubs page</h3>
            <div className="a-grid">
              <TextInput label="Title" value={section.ctaTitle} onChange={(v) => update([...base, 'ctaTitle'], v)} />
              <TextArea label="Text" value={section.ctaText} onChange={(v) => update([...base, 'ctaText'], v)} rows={2} />
            </div>
            <div className="a-sportchips">
              {section.children.map((c, j) => (
                <button key={c.slug} type="button" className="a-btn a-btn--ghost" onClick={() => setCIdx(j)} style={{ opacity: c.show === false ? 0.55 : 1 }}>
                  {c.icon} {c.title} →
                </button>
              ))}
              <button type="button" className="a-btn" onClick={addClub}>
                + Add club
              </button>
            </div>
          </section>
        )}
        {cIdx === -1 ? (
          <PagePhotos page={section} path={base} update={update} {...mp} />
        ) : spIdx >= 0 && section.children[cIdx]?.slug === 'sports' ? (
          <SportsPanel draft={draft} update={update} media={media} onMediaChange={onMediaChange} focus={spIdx} onFocus={setSpIdx} embedded />
        ) : (
          <>
            {section.children[cIdx]?.slug === 'sports' && (
              <section className="a-box">
                <h3>Sport pages under Sports</h3>
                <p className="a-hint">Each sport button on the Sports page opens its own page. Click a sport to edit its text and photos.</p>
                <div className="a-sportchips">
                  {sports.map((sp, k) => (
                    <button key={k} type="button" className="a-btn a-btn--ghost" onClick={() => setSpIdx(k)} style={{ opacity: sp.show === false ? 0.55 : 1 }}>
                      {sp.name || 'Untitled'} →
                    </button>
                  ))}
                  <button type="button" className="a-btn" onClick={() => addSport(cIdx)}>
                    + Add sport
                  </button>
                </div>
              </section>
            )}
            {!isClubs && section.children[cIdx] && (
              <PageSettings
                section={section}
                page={section.children[cIdx]}
                set={(k, v) => update([...base, 'children', cIdx, k], v)}
                onMove={(d) => moveClub(cIdx, d)}
                onDuplicate={() => duplicatePage(cIdx)}
                onRemove={() => removeClub(cIdx)}
                first={cIdx === 0}
                last={cIdx === section.children.length - 1}
              />
            )}
            {isClubs && section.children[cIdx] && (
              <ClubSettings
                club={section.children[cIdx]}
                groups={[...new Set([...CLUB_GROUPS, ...section.children.map((c) => c.group).filter(Boolean)])]}
                set={(k, v) => update([...base, 'children', cIdx, k], v)}
                onMove={(d) => moveClub(cIdx, d)}
                onRemove={() => removeClub(cIdx)}
                first={cIdx === 0}
                last={cIdx === section.children.length - 1}
              />
            )}
            <ChildEditor section={section} child={section.children[cIdx]} path={[...base, 'children', cIdx]} update={update} slotImage={slotImage} mp={mp} />
          </>
        )}
      </div>
      )}
    </div>
    </>
  );
}

/** Settings for any page in a section: show/hide, web address, order, duplicate, delete. */
function PageSettings({ section, page, set, onMove, onDuplicate, onRemove, first, last }) {
  const slugOk = /^[a-z0-9-]+$/.test(page.slug || '');
  const locked = page.slug === 'sports'; // sport pages live under this address
  return (
    <section className="a-box a-pageset">
      <div className="a-club__head">
        <div>
          <h3>Page settings</h3>
          <p className="a-hint">
            {section.title} › {page.title}
            {page.show === false ? ' · hidden' : ''}
          </p>
        </div>
        <span className="a-club__tools">
          <button type="button" className="a-btn a-btn--small a-btn--ghost" onClick={() => onMove(-1)} disabled={first} title="Move up in the menu">
            ↑
          </button>
          <button type="button" className="a-btn a-btn--small a-btn--ghost" onClick={() => onMove(1)} disabled={last} title="Move down in the menu">
            ↓
          </button>
          <button type="button" className="a-btn a-btn--small a-btn--ghost" onClick={onDuplicate} title="Make a hidden copy of this page">
            ⧉ Duplicate
          </button>
          {!locked && (
            <button type="button" className="a-btn a-btn--small a-btn--danger" onClick={onRemove}>
              Delete page
            </button>
          )}
        </span>
      </div>
      <div className="a-grid">
        <div className="a-field">
          <Checkbox label="Show this page on the website (menu, cards and links)" checked={page.show !== false} onChange={(v) => set('show', v)} />
        </div>
        <TextInput
          label="Web address"
          value={page.slug}
          onChange={(v) => !locked && set('slug', v.toLowerCase().replace(/[^a-z0-9-]+/g, '-').replace(/^-+/, ''))}
          hint={
            locked
              ? 'Fixed — the sport pages use this address.'
              : slugOk
                ? `${section.path}/${page.slug} · changing it breaks old links to this page`
                : 'Use small letters, numbers and hyphens only.'
          }
        />
      </div>
    </section>
  );
}

/** Admin › Pages › Privacy policy */
export function PrivacyPanel({ draft, update }) {
  const P = { ...PRIVACY_DEFAULTS, ...(draft.privacy || {}) };
  const set = (k) => (v) => update(['privacy'], { ...P, [k]: v });
  return (
    <div className="a-stack">
      <section className="a-box">
        <h2>Privacy policy page</h2>
        <div className="a-grid">
          <TextInput label="Page title" value={P.title} onChange={set('title')} />
          <TextInput label="Last updated (optional)" value={P.updated} onChange={set('updated')} placeholder="e.g. 1 January 2027" />
          <div className="a-field">
            <Checkbox label="Show the “Draft — awaiting approval” badge" checked={P.draft !== false} onChange={set('draft')} />
          </div>
          <TextArea label="Introduction" value={P.intro} onChange={set('intro')} rows={3} />
        </div>
      </section>
      <section className="a-box">
        <Repeater
          label="Sections of the policy"
          items={P.sections || []}
          onChange={set('sections')}
          newItem={() => ({ heading: '', text: '' })}
          itemTitle={(s) => s.heading || 'New section'}
          addLabel="Add section"
          render={(s, setS) => (
            <>
              <TextInput label="Heading" value={s.heading} onChange={(v) => setS({ ...s, heading: v })} />
              <TextArea label="Text" value={s.text} onChange={(v) => setS({ ...s, text: v })} rows={4} hint="Leave a blank line between paragraphs." />
            </>
          )}
        />
        <p className="a-hint">A “Contact” line with the school email (School details) is always added at the end.</p>
      </section>
    </div>
  );
}

const CLUB_ICONS = ['🤖', '💻', '🔬', '➗', '🎨', '🎵', '🎭', '📷', '🎤', '🌱', '🤝', '📚', '♟️', '🧘', '🚀', '🧪', '🌍', '⚽', '🏆', '🎯', '✍️', '🎬', '🧩', '⭐'];
const CLUB_COLORS = ['#244b39', '#2f6fb3', '#5b4bc4', '#1f8a70', '#c0392b', '#d35400', '#b03a74', '#8e44ad', '#34495e', '#16608a', '#2e8b57', '#b7791f', '#7b5e3b', '#0f8b8d'];

/** Extra settings for a club page: show/hide, icon, colour, group, order, delete. */
function ClubSettings({ club, groups, set, onMove, onRemove, first, last }) {
  const slugOk = /^[a-z0-9-]+$/.test(club.slug || '');
  return (
    <section className="a-box a-club" style={{ '--club': club.color || '#244b39' }}>
      <div className="a-club__head">
        <span className="a-club__preview" aria-hidden="true">
          {club.icon || '★'}
        </span>
        <div>
          <h3>{club.title || 'Club'}</h3>
          <p className="a-hint">{club.group}</p>
        </div>
        <span className="a-club__tools">
          <button type="button" className="a-btn a-btn--small a-btn--ghost" onClick={() => onMove(-1)} disabled={first} title="Move up in the list">
            ↑
          </button>
          <button type="button" className="a-btn a-btn--small a-btn--ghost" onClick={() => onMove(1)} disabled={last} title="Move down in the list">
            ↓
          </button>
          <button type="button" className="a-btn a-btn--small a-btn--danger" onClick={onRemove}>
            Delete club
          </button>
        </span>
      </div>
      <div className="a-grid">
        <div className="a-field">
          <Checkbox label="Show this club on the website" checked={club.show !== false} onChange={(v) => set('show', v)} />
        </div>
        <TextInput
          label="Web address"
          value={club.slug}
          onChange={(v) => set('slug', v.toLowerCase().replace(/[^a-z0-9-]+/g, '-').replace(/^-+/, ''))}
          hint={slugOk ? `/student-clubs/${club.slug}` : 'Use small letters, numbers and hyphens only.'}
        />
        <div className="a-field">
          <span className="a-label">Club group</span>
          <input list="club-groups" className="a-input" value={club.group || ''} onChange={(e) => set('group', e.target.value)} />
          <datalist id="club-groups">
            {groups.map((g) => (
              <option key={g} value={g} />
            ))}
          </datalist>
          <p className="a-hint">Pick one or type a new group — groups become the filter buttons on the clubs page.</p>
        </div>
      </div>
      <div className="a-field">
        <span className="a-label">Icon</span>
        <div className="a-club__icons">
          {CLUB_ICONS.map((ic) => (
            <button key={ic} type="button" className={club.icon === ic ? 'is-on' : ''} onClick={() => set('icon', ic)}>
              {ic}
            </button>
          ))}
          <input className="a-input a-club__own" value={club.icon || ''} onChange={(e) => set('icon', e.target.value.slice(0, 4))} aria-label="Your own icon (emoji)" placeholder="or type" />
        </div>
      </div>
      <div className="a-field">
        <span className="a-label">Club colour</span>
        <div className="a-club__colors">
          {CLUB_COLORS.map((c) => (
            <button key={c} type="button" className={club.color === c ? 'is-on' : ''} style={{ background: c }} onClick={() => set('color', c)} aria-label={`Colour ${c}`} />
          ))}
          <input type="color" value={club.color || '#244b39'} onChange={(e) => set('color', e.target.value)} aria-label="Pick any colour" />
        </div>
      </div>
    </section>
  );
}

function ChildEditor({ section, child, path, update, slotImage, mp }) {
  const set = (k) => (v) => update([...path, k], v);
  return (
    <>
      <section className="a-box">
        <p className="a-crumb">
          {section.title} › {child.title} · <a href={`${section.path}/${child.slug}`} target="_blank" rel="noreferrer">view ↗</a>
        </p>
        <div className="a-grid">
          <TextInput label="Page title" value={child.title} onChange={set('title')} />
          <TextInput label="Summary (cards & banner)" value={child.summary} onChange={set('summary')} />
          <TextArea label="Introduction" value={child.intro} onChange={set('intro')} rows={4} />
          <TextArea label="Search engine description" value={child.description} onChange={set('description')} rows={2} />
          <ImageField label={`Page image (${SLOT_LABELS[child.image] || child.image})`} value={slotImage(child.image)} onChange={(v) => update(['media', 'images', child.image], v)} {...mp} />
        </div>
        {child.slug === 'sports' ? (
          <p className="a-hint">
            The sport buttons on this page (Karate, Football…) come from the sport pages listed under <strong>Sports</strong> on the left — rename, hide, reorder or add a
            sport there and the buttons change automatically.
          </p>
        ) : (
          <StringList label={section.id === 'academics' ? 'Learning objectives' : 'Highlights'} value={child.highlights || []} onChange={set('highlights')} />
        )}
      </section>

      <PagePhotos page={child} path={path} update={update} {...mp} />

      <section className="a-box">
        <Repeater
          label="Key facts"
          items={child.facts || []}
          onChange={set('facts')}
          newItem={() => ['', '']}
          itemTitle={(f) => f[0] || 'New fact'}
          addLabel="Add fact"
          render={(f, setF) => (
            <>
              <TextInput label="Label" value={f[0]} onChange={(v) => setF([v, f[1]])} />
              <TextInput label="Value" value={f[1]} onChange={(v) => setF([f[0], v])} />
            </>
          )}
        />
      </section>

      <section className="a-box">
        <Repeater
          label="Content blocks"
          items={child.blocks || []}
          onChange={set('blocks')}
          newItem={() => ({ heading: '', text: '', pending: false })}
          itemTitle={(b) => `${b.heading || 'New block'}${b.pending ? '  · awaiting approval' : ''}`}
          addLabel="Add block"
          render={(b, setB) => (
            <>
              <TextInput label="Heading" value={b.heading} onChange={(v) => setB({ ...b, heading: v })} />
              <div className="a-field">
                <Checkbox label="Awaiting school approval (shows a badge, listed under “Coming soon”)" checked={b.pending} onChange={(v) => setB({ ...b, pending: v })} />
              </div>
              <TextArea label="Text" value={b.text} onChange={(v) => setB({ ...b, text: v })} rows={3} />
              {!b.pending && <ImageField label="Block image (optional)" value={b.imageUrl} onChange={(v) => setB({ ...b, imageUrl: v })} {...mp} />}
            </>
          )}
        />
      </section>
    </>
  );
}

/* ---------------- Leadership messages ---------------- */

export function LeadershipPanel({ draft, update, media, onMediaChange }) {
  const L = draft.leaders;
  const mp = { media, onMediaChange };
  return (
    <div className="a-stack">
      <section className="a-box">
        <h2>Section heading (home page)</h2>
        <div className="a-grid">
          <TextInput label="Small heading" value={L.eyebrow} onChange={(v) => update(['leaders', 'eyebrow'], v)} />
          <TextInput label="Title" value={L.title} onChange={(v) => update(['leaders', 'title'], v)} />
        </div>
        <p className="a-hint">The first visible person is shown large and stays fixed (e.g. the Chairman). Everyone else shares one card below it: with two or more people, that card flips from one leader to the next every 6 seconds, without stopping (it pauses while a visitor points at it). Use ↑ ↓ to change the order.</p>
      </section>
      <section className="a-box">
        <Repeater
          label="People and messages"
          items={L.items}
          onChange={(v) => update(['leaders', 'items'], v)}
          newItem={() => ({ id: `leader-${Date.now().toString(36)}`, name: '', designation: '', photo: '', message: '', show: true })}
          itemTitle={(l) => `${l.name || 'New person'}${l.designation ? ` — ${l.designation}` : ''}${l.show === false ? '  · hidden' : ''}`}
          addLabel="Add person"
          render={(l, setL) => (
            <>
              <TextInput label="Name" value={l.name} onChange={(v) => setL({ ...l, name: v })} />
              <TextInput label="Designation" value={l.designation} onChange={(v) => setL({ ...l, designation: v })} placeholder="e.g. Director, Principal" />
              <TextArea label="Message" value={l.message} onChange={(v) => setL({ ...l, message: v })} rows={7} hint="Leave a blank line between paragraphs. A person with no message is not shown." />
              <ImageField label="Photo" value={l.photo} onChange={(v) => setL({ ...l, photo: v })} hint="A portrait works best." {...mp} />
              <div className="a-field">
                <Checkbox label="Show on the website" checked={l.show !== false} onChange={(v) => setL({ ...l, show: v })} />
              </div>
            </>
          )}
        />
      </section>
    </div>
  );
}

/* ---------------- Gallery ---------------- */

export function GalleryPanel({ draft, update, media, onMediaChange }) {
  const [picking, setPicking] = useState(false);
  const [filter, setFilter] = useState('all');
  const { categories, items } = draft.gallery;
  const shown = items.map((it, i) => [it, i]).filter(([it]) => filter === 'all' || it.category === filter);
  const setItem = (i, next) => update(['gallery', 'items', i], next);
  const move = (i, d) => {
    const j = i + d;
    if (j < 0 || j >= items.length) return;
    const next = [...items];
    [next[i], next[j]] = [next[j], next[i]];
    update(['gallery', 'items'], next);
  };
  const placeholders = items.filter((i) => !i.src).length;

  return (
    <div className="a-stack">
      <p className="a-alert a-alert--info">
        The gallery pages use the framed “Life at TSG” sliding design — one row per category. Design, frame colour, campus line and slide timing are set in the “Life at TSG” tab.
      </p>
      <section className="a-box">
        <h2>Categories</h2>
        <div className="a-grid a-grid--3">
          {categories.map((c, i) => (
            <TextInput key={c.id} label={`Category ${i + 1}`} value={c.label} onChange={(v) => update(['gallery', 'categories', i, 'label'], v)} />
          ))}
        </div>
      </section>

      <section className="a-box">
        <div className="a-row">
          <h2>Photos ({items.length})</h2>
          <span className="a-row__actions">
            <select value={filter} onChange={(e) => setFilter(e.target.value)} aria-label="Filter by category">
              <option value="all">All categories</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.label}
                </option>
              ))}
            </select>
            {placeholders > 0 && (
              <button type="button" className="a-btn a-btn--ghost" onClick={() => update(['gallery', 'items'], items.filter((i) => i.src))}>
                Remove {placeholders} placeholders
              </button>
            )}
            <button type="button" className="a-btn" onClick={() => setPicking(true)}>
              + Add photos
            </button>
          </span>
        </div>
        <ul className="a-gallery-list">
          {shown.map(([it, i]) => (
            <li key={it.id || i}>
              <div className="a-thumb">{it.src ? <img src={it.src} alt="" /> : <span>Placeholder</span>}</div>
              <div className="a-grid">
                <TextInput label="Caption" value={it.caption} onChange={(v) => setItem(i, { ...it, caption: v })} />
                <div className="a-field">
                  <label htmlFor={`cat-${i}`}>Category</label>
                  <select id={`cat-${i}`} value={it.category} onChange={(e) => setItem(i, { ...it, category: e.target.value })}>
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.label}
                      </option>
                    ))}
                  </select>
                </div>
                <TextInput label="Alt text" value={it.alt} onChange={(v) => setItem(i, { ...it, alt: v })} wide />
              </div>
              <div className="a-gallery-list__actions">
                <button type="button" onClick={() => move(i, -1)} aria-label="Move earlier">↑</button>
                <button type="button" onClick={() => move(i, 1)} aria-label="Move later">↓</button>
                <button type="button" className="a-danger-text" onClick={() => update(['gallery', 'items'], items.filter((_, k) => k !== i))}>
                  Remove
                </button>
              </div>
            </li>
          ))}
        </ul>
      </section>

      {picking && (
        <MediaPicker
          multiple
          media={media}
          onMediaChange={onMediaChange}
          onClose={() => setPicking(false)}
          onPick={(picked) => {
            const cat = filter !== 'all' ? filter : categories[0]?.id;
            update(['gallery', 'items'], [
              ...items,
              ...picked.map((m) => ({ id: `g-${m.id}-${Date.now().toString(36)}`, category: cat, src: m.url, alt: m.alt || m.name, caption: m.name })),
            ]);
            setPicking(false);
          }}
        />
      )}
    </div>
  );
}

/* ---------------- Admissions ---------------- */

export function AdmissionsPanel({ draft, update, dirty, newEnquiries = 0, openTab }) {
  const a = draft.admissions;
  const set = (k) => (v) => update(['admissions', k], v);
  const enq = a.enquiry || {};
  const setEnq = (k) => (v) => update(['admissions', 'enquiry', k], v);
  return (
    <div className="a-stack">
      {newEnquiries > 0 && (
        <p className="a-alert a-alert--info">
          <strong>{newEnquiries} new admission enquir{newEnquiries > 1 ? 'ies' : 'y'}</strong> waiting.{' '}
          <button type="button" className="a-link" onClick={() => openTab?.('enquiries')}>
            Open admission enquiries →
          </button>
        </p>
      )}
      <MailSettings
        account="admissions"
        title="Admission enquiry form — email notifications"
        staffLabel="Alert the admissions office about new enquiries"
        staffHint="Sends the parent’s details and message. Replying goes straight to the parent."
        staffOn={enq.notifyEnabled !== false}
        onStaffOn={setEnq('notifyEnabled')}
        recipients={enq.notifyEmails}
        onRecipients={setEnq('notifyEmails')}
        recipientsHint="One email address per line — e.g. admissions@netgurukul.in. The first address is also used as the reply address for parents."
        confirmLabel="Confirmation email to the parent"
        confirmHint="Includes the student’s name, class and a reference number."
        confirmOn={enq.confirmParent !== false}
        onConfirmOn={setEnq('confirmParent')}
        confirmMessage={enq.confirmMessage}
        onConfirmMessage={setEnq('confirmMessage')}
        dirty={dirty}
      />
      <section className="a-box">
        <Repeater label="Admission steps" items={a.steps} onChange={set('steps')} newItem={() => ({ title: '', text: '' })} itemTitle={(s, i) => `${i + 1}. ${s.title}`} addLabel="Add step"
          render={(s, setS) => (<><TextInput label="Title" value={s.title} onChange={(v) => setS({ ...s, title: v })} /><TextArea label="Text" value={s.text} onChange={(v) => setS({ ...s, text: v })} rows={2} wide={false} /></>)} />
      </section>
      <section className="a-box">
        <Repeater label="Age on entry" items={a.ages} onChange={set('ages')} newItem={() => ['', '']} itemTitle={(r) => r[0] || 'New row'} addLabel="Add class"
          render={(r, setR) => (<><TextInput label="Class" value={r[0]} onChange={(v) => setR([v, r[1]])} /><TextInput label="Minimum age (years)" value={r[1]} onChange={(v) => setR([r[0], v])} /></>)} />
      </section>
      <section className="a-box">
        <Repeater label="Admission criteria" items={a.criteria} onChange={set('criteria')} newItem={() => ({ title: '', text: '' })} itemTitle={(c) => c.title || 'New criterion'} addLabel="Add criterion"
          render={(c, setC) => (<><TextInput label="Title" value={c.title} onChange={(v) => setC({ ...c, title: v })} /><TextArea label="Text" value={c.text} onChange={(v) => setC({ ...c, text: v })} rows={2} wide={false} /></>)} />
      </section>
      <section className="a-box">
        <StringList label="Required documents" value={a.documents} onChange={set('documents')} />
        <StringList label="Classes in the enquiry form" value={a.classOptions} onChange={set('classOptions')} />
      </section>
      <section className="a-box">
        <Repeater label="Frequently asked questions" items={a.faqs} onChange={set('faqs')} newItem={() => ({ q: '', a: '' })} itemTitle={(f) => f.q || 'New question'} addLabel="Add question"
          render={(f, setF) => (<><TextInput label="Question" value={f.q} onChange={(v) => setF({ ...f, q: v })} wide /><TextArea label="Answer" value={f.a} onChange={(v) => setF({ ...f, a: v })} rows={3} /></>)} />
      </section>
    </div>
  );
}

/* ---------------- School info ---------------- */

export function SchoolPanel({ draft, update, media, onMediaChange, dirty }) {
  const s = draft.school;
  const set = (k) => (v) => update(['school', k], v);
  const setAddr = (k) => (v) => update(['school', 'address', k], v);
  return (
    <div className="a-stack">
      <section className="a-box">
        <h2>School</h2>
        <div className="a-grid">
          <TextInput label="Display name" value={s.displayName} onChange={set('displayName')} />
          <TextInput label="Board" value={s.board} onChange={set('board')} />
          <TextInput label="Trust / management" value={s.trust} onChange={set('trust')} />
          <TextInput label="Current admission session" value={s.admissionSession} onChange={set('admissionSession')} placeholder="2027–28" />
        </div>
      </section>
      <section className="a-box">
        <h2>Contact</h2>
        <div className="a-grid">
          <TextInput label="Address line 1" value={s.address?.line1} onChange={setAddr('line1')} />
          <TextInput label="Address line 2" value={s.address?.line2} onChange={setAddr('line2')} />
          <TextInput label="State" value={s.address?.state} onChange={setAddr('state')} />
          <TextInput label="PIN code" value={s.address?.pin} onChange={setAddr('pin')} />
          <TextInput label="Email" type="email" value={s.email} onChange={set('email')} />
          <TextInput label="WhatsApp number (with country code)" value={s.whatsapp} onChange={set('whatsapp')} placeholder="919438782020" />
        </div>
        <StringList label="Phone numbers" value={s.phones || []} onChange={set('phones')} hint="One number per line, without +91" />
      </section>
      <CbtControl draft={draft} update={update} dirty={dirty} media={media} onMediaChange={onMediaChange} />
      <section className="a-box">
        <h2>Links</h2>
        <div className="a-grid">
          <TextInput label="Online registration URL" value={s.registrationUrl} onChange={set('registrationUrl')} wide />
          <TextInput
            label="Online Entrance Test (CBT) portal URL"
            value={s.cbtPortalUrl}
            onChange={set('cbtPortalUrl')}
            hint="Shown on the Admissions page, top strip and footer. Leave empty to hide it."
            wide
          />
          <ImageField kind="document" label="Prospectus (PDF)" value={s.prospectusUrl} onChange={set('prospectusUrl')} media={media} onMediaChange={onMediaChange} />
        </div>
        <Repeater label="Social media" items={s.social || []} onChange={set('social')} newItem={() => ({ label: '', url: '' })} itemTitle={(x) => x.label || 'New link'} addLabel="Add link"
          render={(x, setX) => (<><TextInput label="Name" value={x.label} onChange={(v) => setX({ ...x, label: v })} /><TextInput label="URL" value={x.url} onChange={(v) => setX({ ...x, url: v })} /></>)} />
      </section>
    </div>
  );
}
