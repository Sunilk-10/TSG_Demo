import { useState } from 'react';
import { Checkbox, ImageField, Repeater, StringList, Switch, TextArea, TextInput } from './fields.jsx';
import { SPORTS_DEFAULTS, sportSlug } from '../data/sports.js';

const META_TITLE_MAX = 45; // + " | Times Scholars Gurukul" (25) ≈ 70, what Google shows
const META_DESC_MAX = 160;

function Count({ value, max }) {
  const n = (value || '').length;
  return (
    <span style={{ color: n > max ? '#b42318' : '#56645c', fontWeight: n > max ? 700 : 400 }}>
      {n}/{max} characters{n > max ? ' — a little long for Google' : ''}
    </span>
  );
}

/** Admin › Sports pages: one page per sport under Co-Academics › Sports. */
export default function SportsPanel({ draft, update, media, onMediaChange }) {
  const S = { ...SPORTS_DEFAULTS, ...(draft.sports || {}) };
  const items = Array.isArray(S.items) ? S.items : [];
  const mp = { media, onMediaChange };
  const [open, setOpen] = useState(0);
  const setItems = (next) => update(['sports'], { ...S, items: next });
  const setSport = (i, next) => setItems(items.map((it, k) => (k === i ? next : it)));
  const sport = items[open];

  const slugs = items.map((it) => sportSlug(it.slug || it.name));
  const dupes = slugs.filter((s, i) => s && slugs.indexOf(s) !== i);

  const addSport = () => {
    const next = [
      ...items,
      { slug: '', name: 'New sport', show: true, tagline: '', intro: '', metaTitle: '', metaDescription: '', highlights: [], blocks: [], photos: [] },
    ];
    setItems(next);
    setOpen(next.length - 1);
  };
  const removeSport = (i) => {
    if (!window.confirm(`Delete the “${items[i].name}” page?`)) return;
    setItems(items.filter((_, k) => k !== i));
    setOpen(0);
  };
  const move = (i, d) => {
    const j = i + d;
    if (j < 0 || j >= items.length) return;
    const next = [...items];
    [next[i], next[j]] = [next[j], next[i]];
    setItems(next);
    setOpen(j);
  };

  return (
    <div className="a-stack">
      <section className="a-box">
        <h2>Sports pages</h2>
        <p className="a-hint">
          Each sport has its own page at <code>/co-academics/sports/&lt;name&gt;</code>. On the Sports page, the sport buttons (Karate, Football…) link to these pages automatically —
          every sport switched on here is shown as a button. Photos slide in the framed “Life at TSG” style (speed and frame colour are set in the “Life at TSG” tab).
        </p>
        {dupes.length > 0 && <p className="a-alert a-alert--warn">Two sports share the same web address ({[...new Set(dupes)].join(', ')}). Give each one a different name or address.</p>}
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 12 }}>
          {items.map((it, i) => (
            <button
              key={i}
              type="button"
              className={`a-btn ${i === open ? '' : 'a-btn--ghost'}`}
              onClick={() => setOpen(i)}
              style={{ opacity: it.show === false ? 0.55 : 1 }}
              title={it.show === false ? 'Hidden from the website' : undefined}
            >
              {it.name || 'Untitled'}
              {it.show === false ? ' (hidden)' : ''}
            </button>
          ))}
          <button type="button" className="a-btn a-btn--ghost" onClick={addSport}>
            + Add sport
          </button>
        </div>
      </section>

      {sport && (
        <>
          <section className="a-box">
            <div className="a-row">
              <h2>{sport.name || 'Untitled sport'}</h2>
              <span className="a-row__actions">
                <button type="button" className="a-btn a-btn--ghost" onClick={() => move(open, -1)} disabled={open === 0}>
                  ← Earlier
                </button>
                <button type="button" className="a-btn a-btn--ghost" onClick={() => move(open, 1)} disabled={open === items.length - 1}>
                  Later →
                </button>
                <button type="button" className="a-btn a-btn--ghost a-danger-text" onClick={() => removeSport(open)}>
                  Delete page
                </button>
              </span>
            </div>
            <div className="a-field">
              <Switch label="Show this sport on the website" checked={sport.show !== false} onChange={(v) => setSport(open, { ...sport, show: v })} />
            </div>
            <div className="a-grid">
              <TextInput label="Sport name" value={sport.name} onChange={(v) => setSport(open, { ...sport, name: v })} hint="Shown on the button, the page heading and in Google." />
              <TextInput
                label="Web address"
                value={sport.slug}
                onChange={(v) => setSport(open, { ...sport, slug: v.toLowerCase().replace(/[^a-z0-9-]+/g, '-') })}
                placeholder={sportSlug(sport.name)}
                hint={`Page: /co-academics/sports/${sportSlug(sport.slug || sport.name) || '…'} — leave empty to use the name. Changing it changes the link.`}
              />
              <TextInput label="Tagline" value={sport.tagline} onChange={(v) => setSport(open, { ...sport, tagline: v })} wide hint="One line under the heading at the top of the page." />
              <TextArea label="Introduction" value={sport.intro} onChange={(v) => setSport(open, { ...sport, intro: v })} rows={3} />
              <StringList key={`hl-${open}`} label="What students gain (chips)" value={sport.highlights || []} onChange={(v) => setSport(open, { ...sport, highlights: v })} />
            </div>
          </section>

          <section className="a-box">
            <h2>Google / SEO</h2>
            <p className="a-hint">How this page appears in Google search results and when shared on WhatsApp or Facebook. Include the sport, “school” and “Bhubaneswar”. “| Times Scholars Gurukul” is added automatically.</p>
            <div className="a-grid">
              <TextInput
                label="Search title"
                value={sport.metaTitle}
                onChange={(v) => setSport(open, { ...sport, metaTitle: v })}
                placeholder={`${sport.name} — Sports at TSG`}
                wide
                hint={<Count value={sport.metaTitle} max={META_TITLE_MAX} />}
              />
              <TextArea
                label="Search description"
                value={sport.metaDescription}
                onChange={(v) => setSport(open, { ...sport, metaDescription: v })}
                rows={2}
                hint={<Count value={sport.metaDescription} max={META_DESC_MAX} />}
              />
            </div>
            <div className="a-seo-preview" style={{ marginTop: 12, padding: '12px 14px', border: '1px solid #e2e4dc', borderRadius: 8, background: '#fff', maxWidth: 640 }}>
              <div style={{ color: '#1a0dab', fontSize: 18, lineHeight: 1.3 }}>
                {(sport.metaTitle || `${sport.name} — Sports at TSG`) + ' | Times Scholars Gurukul'}
              </div>
              <div style={{ color: '#006621', fontSize: 13, margin: '2px 0' }}>www.tsggurukul.com/co-academics/sports/{sportSlug(sport.slug || sport.name)}</div>
              <div style={{ color: '#4d5156', fontSize: 13, lineHeight: 1.45 }}>{sport.metaDescription || sport.tagline}</div>
            </div>
          </section>

          <section className="a-box">
            <Repeater
              key={`bl-${open}`}
              label="Content sections"
              items={sport.blocks || []}
              onChange={(v) => setSport(open, { ...sport, blocks: v })}
              newItem={() => ({ heading: '', text: '' })}
              itemTitle={(b) => `${b.heading || 'New section'}${b.pending ? '  · to be confirmed' : ''}`}
              addLabel="Add section"
              render={(b, setB) => (
                <>
                  <TextInput label="Heading" value={b.heading} onChange={(v) => setB({ ...b, heading: v })} />
                  <TextArea label="Text" value={b.text} onChange={(v) => setB({ ...b, text: v })} rows={3} />
                  <div className="a-field">
                    <Checkbox label="Mark as “details to be confirmed”" checked={!!b.pending} onChange={(v) => setB({ ...b, pending: v })} />
                  </div>
                </>
              )}
            />
          </section>

          <section className="a-box">
            {!(sport.photos || []).some((p) => p.photo) && (
              <p className="a-alert a-alert--info">
                No photos added yet — the page shows gallery photos whose caption mentions “{sport.name}”. If there are none, the photo slider is hidden.
              </p>
            )}
            <Repeater
              key={`ph-${open}`}
              label={`Photos (${(sport.photos || []).filter((p) => p.photo && p.show !== false).length} shown)`}
              items={sport.photos || []}
              onChange={(v) => setSport(open, { ...sport, photos: v })}
              newItem={() => ({ id: `sp-${Date.now().toString(36)}`, photo: '', caption: '', show: true })}
              itemTitle={(p) => `${p.caption || 'Photo'}${p.show === false ? '  · hidden' : ''}${!p.photo ? '  · no photo yet' : ''}`}
              addLabel="Add photo"
              render={(p, setP) => (
                <>
                  <TextInput label="Caption" value={p.caption} onChange={(v) => setP({ ...p, caption: v })} hint="Shown on the photo. Also used as the image description for Google and screen readers." />
                  <div className="a-field">
                    <Checkbox label="Show on the website" checked={p.show !== false} onChange={(v) => setP({ ...p, show: v })} />
                  </div>
                  <ImageField label="Photo" value={p.photo} onChange={(v) => setP({ ...p, photo: v })} {...mp} />
                </>
              )}
            />
          </section>
        </>
      )}
    </div>
  );
}
