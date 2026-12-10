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
import { AdmissionsPanel, Dashboard, GalleryPanel, HomePanel, ImagesPanel, LeadershipPanel, PagesPanel, SchoolPanel } from './panels.jsx';
import { useContentStatus } from '../content/ContentContext.jsx';
import useSeo from '../hooks/useSeo.js';
import './admin.css';

const TABS = [
  ['dashboard', 'Dashboard'],
  ['media', 'Media library'],
  ['images', 'Images'],
  ['home', 'Home page'],
  ['pride', 'Pride (results)'],
  ['leaders', 'Leadership messages'],
  ['life', 'Life at TSG'],
  ['pages', 'Pages'],
  ['sports', 'Sports pages'],
  ['gallery', 'Gallery'],
  ['admissions', 'Admissions'],
  ['enquiries', 'Admission enquiries'],
  ['reminders', '⏰ Reminders'], // REMINDERS
  ['fees', 'Fees'],
  ['contact', 'Contact page'],
  ['feedback', 'Feedback & grievances'],
  ['careers', 'Careers'],
  ['applications', 'Job applications'],
  ['school', 'School info'],
];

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
    const c = await api.content();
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
      const saved = await api.saveContent(draft);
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
          TSG <span>Admin</span>
        </div>
        <nav aria-label="Admin sections">
          {TABS.map(([id, label]) => (
            <button key={id} type="button" className={tab === id ? 'is-on' : ''} onClick={() => { setTab(id); setNavOpen(false); }}>
              {label}
              {id === 'applications' && newApps > 0 && <span className="a-navbadge" aria-label={`${newApps} new`}>{newApps}</span>}
              {id === 'enquiries' && newEnq > 0 && <span className="a-navbadge" aria-label={`${newEnq} new`}>{newEnq}</span>}
              {id === 'feedback' && newFb > 0 && <span className="a-navbadge" aria-label={`${newFb} new`}>{newFb}</span>}
            </button>
          ))}
        </nav>
        <div className="a-side__foot">
          <a href="/" target="_blank" rel="noreferrer">View website ↗</a>
          <button type="button" onClick={() => { setToken(''); setAuthed(false); }}>
            Sign out
          </button>
        </div>
      </aside>

      <div className="a-main">
        <header className="a-top">
          <button type="button" className="a-burger" onClick={() => setNavOpen((o) => !o)} aria-label="Menu">☰</button>
          <h1>{TABS.find(([id]) => id === tab)[1]}</h1>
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
          {tab === 'media' && <MediaLibrary media={media} onMediaChange={onMediaChange} draft={draft} dirty={dirty} reloadContent={reloadContent} openTab={setTab} />}
          {tab === 'images' && <ImagesPanel {...props} />}
          {tab === 'home' && <HomePanel {...props} />}
          {tab === 'pride' && <PridePanel {...props} />}
          {tab === 'life' && <LifePanel {...props} />}
          {tab === 'leaders' && <LeadershipPanel {...props} />}
          {tab === 'pages' && <PagesPanel {...props} />}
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
