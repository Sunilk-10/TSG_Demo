import { useCallback, useEffect, useMemo, useState } from 'react';
import { api, getToken, setToken, setIn } from './api.js';
import MediaLibrary from './MediaLibrary.jsx';
import FeesPanel from './FeesPanel.jsx';
import PridePanel from './PridePanel.jsx';
import LifePanel from './LifePanel.jsx';
import SportsPanel from './SportsPanel.jsx';
import { CareersPanel, ContactPanel } from './ContactPanels.jsx';
import ApplicationsPanel from './ApplicationsPanel.jsx';
import EnquiriesPanel from './EnquiriesPanel.jsx';
import { RemindersPanel } from './ReminderSettings.jsx'; // REMINDERS
import FeedbackPanel from './FeedbackPanel.jsx';
import { AdmissionsPanel, ClubsPanel, Dashboard, GalleryPanel, HomePanel, ImagesPanel, LeadershipPanel, PagesPanel, SchoolPanel } from './panels.jsx';
import { useContentStatus } from '../content/ContentContext.jsx';
import useSeo from '../hooks/useSeo.js';
import { withDefaults } from '../data/defaults.js';
import './admin.css';
import './admin-theme.css';

// [id, label, icon, group] — the sidebar is grouped; the order here is the order shown.
const TABS = [
  ['dashboard', 'Dashboard', '📊', 'Overview'],
  ['pages', 'Pages', '🗂️', 'Website content'],
  ['home', 'Home page', '🏠', 'Website content'],
  ['media', 'Media library', '🖼️', 'Website content'],
  ['images', 'Images', '🧩', 'Website content'],
  ['pride', 'Pride (results)', '🏆', 'Website content'],
  ['leaders', 'Leadership messages', '💬', 'Website content'],
  ['life', 'Life at TSG', '📸', 'Website content'],
  ['clubs', 'Student Clubs', '🎯', 'Website content'],
  ['sports', 'Sports pages', '⚽', 'Website content'],
  ['gallery', 'Gallery', '🎞️', 'Website content'],
  ['admissions', 'Admissions', '📝', 'Admissions'],
  ['enquiries', 'Admission enquiries', '📥', 'Admissions'],
  ['reminders', 'Reminders', '⏰', 'Admissions'], // REMINDERS
  ['fees', 'Fees', '💰', 'Admissions'],
  ['contact', 'Contact page', '📞', 'People & messages'],
  ['feedback', 'Feedback & grievances', '🗣️', 'People & messages'],
  ['careers', 'Careers', '💼', 'People & messages'],
  ['applications', 'Job applications', '📄', 'People & messages'],
  ['school', 'School info', '🏫', 'Settings'],
];
const TAB_GROUPS = [...new Set(TABS.map((t) => t[3]))];

function Login({ onLogin }) {
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      const res = await api.login(password);
      setToken(res.token);
      onLogin(res);
    } catch (err) {
      setError(err.status === 404 ? 'The admin server is not running. Start the site with "npm run dev".' : err.message);
    } finally {
      setBusy(false);
    }
  };
  return (
    <div className="a-login">
      <form onSubmit={submit} className="a-login__card">
        <p className="a-login__brand">TIMES SCHOLARS GURUKUL</p>
        <h1>Admin panel</h1>
        <label htmlFor="admin-pw">Password</label>
        <input id="admin-pw" type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} autoFocus />
        {error && <p className="a-error" role="alert">{error}</p>}
        <button type="submit" className="a-btn" disabled={busy || !password}>
          {busy ? 'Signing in…' : 'Sign in'}
        </button>
        <a href="/" className="a-link">← Back to website</a>
      </form>
    </div>
  );
}

export default function AdminApp() {
  useSeo({ title: 'Admin', description: 'Website administration' });
  const { reload: reloadSite } = useContentStatus();
  const [authed, setAuthed] = useState(Boolean(getToken()));
  const [defaultPassword, setDefaultPassword] = useState(false);
  const [tab, setTab] = useState('dashboard');
  const [draft, setDraft] = useState(null);
  const [savedJson, setSavedJson] = useState('');
  const [media, setMedia] = useState([]);
  const [status, setStatus] = useState({ type: '', text: '' });
  const [navOpen, setNavOpen] = useState(false);
  const [navFind, setNavFind] = useState('');
  const [newApps, setNewApps] = useState(0);
  const [newEnq, setNewEnq] = useState(0);
  const [newFb, setNewFb] = useState(0);

  // Keep robots away from the admin
  useEffect(() => {
    const m = document.createElement('meta');
    m.name = 'robots';
    m.content = 'noindex, nofollow';
    document.head.appendChild(m);
    return () => m.remove();
  }, []);

  const handleAuthError = useCallback((err) => {
    if (err?.status === 401) {
      setToken('');
      setAuthed(false);
    }
    setStatus({ type: 'error', text: err.message });
  }, []);

  const loadContent = useCallback(async () => {
    const c = withDefaults(await api.content()); // also fills in sections added after the content was saved (e.g. Student Clubs)
    setDraft(c);
    setSavedJson(JSON.stringify(c));
  }, []);

  useEffect(() => {
    if (!authed) return;
    Promise.all([loadContent(), api.media().then(setMedia)]).catch(handleAuthError);
    api
      .applications()
      .then((list) => setNewApps(list.filter((a) => a.status === 'new').length))
      .catch(() => {});
    api
      .enquiries()
      .then((list) => setNewEnq(list.filter((e) => e.status === 'new').length))
      .catch(() => {});
    api
      .feedback()
      .then((list) => setNewFb(list.filter((e) => e.status === 'new').length))
      .catch(() => {});
  }, [authed, loadContent, handleAuthError]);

  const dirty = useMemo(() => draft && JSON.stringify(draft) !== savedJson, [draft, savedJson]);

  useEffect(() => {
    const warn = (e) => {
      if (dirty) {
        e.preventDefault();
        e.returnValue = '';
      }
    };
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [dirty]);

  const update = useCallback((path, value) => setDraft((d) => setIn(d, path, value)), []);

  const save = async () => {
    setStatus({ type: 'busy', text: 'Saving…' });
    try {
      const saved = withDefaults(await api.saveContent(draft));
      setDraft(saved);
      setSavedJson(JSON.stringify(saved));
      setStatus({ type: 'ok', text: 'Saved — changes are live on the website.' });
      reloadSite();
    } catch (err) {
      handleAuthError(err);
    }
  };

  const discard = () => {
    if (!window.confirm('Discard all unsaved changes?')) return;
    setDraft(JSON.parse(savedJson));
    setStatus({ type: '', text: '' });
  };

  // Ctrl+S / Cmd+S saves from any page of the admin panel
  useEffect(() => {
    const onKey = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
        e.preventDefault();
        if (dirty && status.type !== 'busy') save();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  const reloadContent = useCallback(async () => {
    await loadContent();
    reloadSite();
  }, [loadContent, reloadSite]);

  const onMediaChange = useCallback((next) => setMedia(next), []);

  if (!authed)
    return (
      <Login
        onLogin={(res) => {
          setDefaultPassword(res.defaultPassword);
          setAuthed(true);
        }}
      />
    );
  if (!draft) return <div className="a-loading">Loading content…</div>;

  const props = { draft, update, media, onMediaChange };

  return (
    <div className="a-shell">
      <aside className={`a-side ${navOpen ? 'is-open' : ''}`}>
        <div className="a-side__brand">
          {draft?.media?.logo ? <img src={draft.media.logo} alt="" className="a-side__logo" /> : <span className="a-side__mark">TSG</span>}
          <span className="a-side__title">
            <b>
              TSG <span>Admin</span>
            </b>
            <small>Website control panel</small>
          </span>
        </div>
        <div className="a-side__find">
          <input type="search" value={navFind} onChange={(e) => setNavFind(e.target.value)} placeholder="Find a menu…" aria-label="Find a menu item" />
        </div>
        <nav aria-label="Admin sections">
          {TAB_GROUPS.map((g) => {
            const q = navFind.trim().toLowerCase();
            const list = TABS.filter((t) => t[3] === g && (!q || t[1].toLowerCase().includes(q)));
            if (!list.length) return null;
            return (
              <div key={g} className="a-side__group">
                <p className="a-side__grouptitle">{g}</p>
                {list.map(([id, label, icon]) => {
                  const count = id === 'applications' ? newApps : id === 'enquiries' ? newEnq : id === 'feedback' ? newFb : 0;
                  return (
                    <button
                      key={id}
                      type="button"
                      className={tab === id ? 'is-on' : ''}
                      onClick={() => {
                        setTab(id);
                        setNavOpen(false);
                        setNavFind('');
                      }}
                    >
                      <span className="a-side__icon" aria-hidden="true">
                        {icon}
                      </span>
                      <span className="a-side__label">{label}</span>
                      {count > 0 && (
                        <span className="a-navbadge" aria-label={`${count} new`}>
                          {count}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            );
          })}
        </nav>
        <div className="a-side__foot">
          <a href="/" target="_blank" rel="noreferrer">
            <span className="a-side__icon" aria-hidden="true">🌐</span> View website ↗
          </a>
          <button type="button" onClick={() => { setToken(''); setAuthed(false); }}>
            <span className="a-side__icon" aria-hidden="true">⎋</span> Sign out
          </button>
        </div>
      </aside>

      <div className="a-main">
        <header className="a-top">
          <button type="button" className="a-burger" onClick={() => setNavOpen((o) => !o)} aria-label="Menu">☰</button>
          <div className="a-top__title">
            <span className="a-top__icon" aria-hidden="true">
              {TABS.find(([id]) => id === tab)[2]}
            </span>
            <div>
              <p className="a-top__crumb">{TABS.find(([id]) => id === tab)[3]}</p>
              <h1>{TABS.find(([id]) => id === tab)[1]}</h1>
            </div>
          </div>
          <div className="a-top__actions">
            {status.text && !(status.type === 'ok' && dirty) && <span className={`a-savestate a-savestate--${status.type}`}>{status.text}</span>}
            {dirty && status.type !== 'busy' && status.type !== 'error' && <span className="a-savestate a-savestate--dirty">Unsaved changes</span>}
            <button type="button" className="a-btn a-btn--ghost" onClick={discard} disabled={!dirty}>
              Discard
            </button>
            <button
              type="button"
              className={`a-btn a-savebtn ${dirty ? 'is-dirty' : 'is-clean'}`}
              onClick={save}
              disabled={!dirty || status.type === 'busy'}
              title={dirty ? 'Save changes (Ctrl+S)' : 'Nothing to save — all changes are saved'}
            >
              {status.type === 'busy' ? 'Saving…' : dirty ? '💾 Save changes' : '✓ Saved'}
            </button>
          </div>
        </header>
        {/* Save bar: slides up on every page as soon as something is changed */}
        {dirty && (
          <div className="a-savebar" role="region" aria-label="Unsaved changes">
            <span className="a-savebar__text">
              <span className="a-savebar__dot" aria-hidden="true" />
              You have unsaved changes
              <small>Save to publish them on the website · Ctrl+S</small>
            </span>
            <span className="a-savebar__actions">
              <button type="button" className="a-btn a-btn--ghost" onClick={discard} disabled={status.type === 'busy'}>
                Discard
              </button>
              <button type="button" className="a-btn a-savebar__save" onClick={save} disabled={status.type === 'busy'}>
                {status.type === 'busy' ? 'Saving…' : '💾 Save changes'}
              </button>
            </span>
          </div>
        )}
        <main className={`a-content ${dirty ? 'has-savebar' : ''}`}>
          {tab === 'dashboard' && <Dashboard {...props} reloadContent={reloadContent} dirty={dirty} defaultPassword={defaultPassword} newApplications={newApps} newEnquiries={newEnq} newFeedback={newFb} openTab={setTab} />}
          {tab === 'media' && <MediaLibrary media={media} onMediaChange={onMediaChange} draft={draft} update={update} dirty={dirty} reloadContent={reloadContent} openTab={setTab} />}
          {tab === 'images' && <ImagesPanel {...props} />}
          {tab === 'home' && <HomePanel {...props} />}
          {tab === 'pride' && <PridePanel {...props} />}
          {tab === 'life' && <LifePanel {...props} />}
          {tab === 'leaders' && <LeadershipPanel {...props} />}
          {tab === 'pages' && <PagesPanel {...props} openTab={setTab} dirty={dirty} />}
          {tab === 'clubs' && <ClubsPanel {...props} openTab={setTab} dirty={dirty} />}
          {tab === 'sports' && <SportsPanel {...props} />}
          {tab === 'gallery' && <GalleryPanel {...props} />}
          {tab === 'admissions' && <AdmissionsPanel {...props} dirty={dirty} newEnquiries={newEnq} openTab={setTab} />}
          {tab === 'enquiries' && <EnquiriesPanel onCountChange={setNewEnq} openTab={setTab} />}
          {tab === 'reminders' && <RemindersPanel />} {/* REMINDERS */}
          {tab === 'fees' && <FeesPanel {...props} />}
          {tab === 'contact' && <ContactPanel {...props} dirty={dirty} newFeedback={newFb} openTab={setTab} />}
          {tab === 'feedback' && <FeedbackPanel onCountChange={setNewFb} openTab={setTab} />}
          {tab === 'careers' && <CareersPanel {...props} newApplications={newApps} dirty={dirty} />}
          {tab === 'applications' && <ApplicationsPanel onCountChange={setNewApps} />}
          {tab === 'school' && <SchoolPanel {...props} dirty={dirty} />}
        </main>
      </div>
    </div>
  );
}
