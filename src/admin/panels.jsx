import { useEffect, useState } from 'react';
import { api } from './api.js';
import { Checkbox, ImageField, Repeater, StringList, Switch, TextArea, TextInput } from './fields.jsx';
import { MediaPicker } from './MediaLibrary.jsx';
import MailSettings from './MailSettings.jsx';
import CbtPopupControl from './CbtPopupControl.jsx';
import { SLOT_LABELS } from './slotLabels.js';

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

export function PagesPanel({ draft, update, media, onMediaChange }) {
  const [sIdx, setSIdx] = useState(0);
  const [cIdx, setCIdx] = useState(-1); // -1 = overview
  const section = draft.sections[sIdx];
  const base = ['sections', sIdx];
  const mp = { media, onMediaChange };
  const slotImage = (key) => draft.media.images[key] || '';

  return (
    <div className="a-pages">
      <nav className="a-pages__nav" aria-label="Pages">
        {draft.sections.map((s, i) => (
          <div key={s.id}>
            <button type="button" className={i === sIdx && cIdx === -1 ? 'is-on' : ''} onClick={() => { setSIdx(i); setCIdx(-1); }}>
              {s.title}
            </button>
            {i === sIdx && (
              <ul>
                {s.children.map((c, j) => (
                  <li key={c.slug}>
                    <button type="button" className={j === cIdx ? 'is-on' : ''} onClick={() => setCIdx(j)}>
                      {c.title}
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        ))}
      </nav>

      <div className="a-stack" key={`${sIdx}-${cIdx}`}>
        {cIdx === -1 ? (
          <section className="a-box">
            <p className="a-crumb">
              {section.title} › Overview page · <a href={section.path} target="_blank" rel="noreferrer">view ↗</a>
            </p>
            <div className="a-grid">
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
        ) : (
          <ChildEditor section={section} child={section.children[cIdx]} path={[...base, 'children', cIdx]} update={update} slotImage={slotImage} mp={mp} />
        )}
      </div>
    </div>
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
        <StringList label={section.id === 'academics' ? 'Learning objectives' : 'Highlights'} value={child.highlights || []} onChange={set('highlights')} />
      </section>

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
        <p className="a-hint">The first visible person is shown large (e.g. the Chairman); others appear as cards below. With more than 3 visible people, the cards become an automatic, endlessly looping slideshow. Use ↑ ↓ to change the order.</p>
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
