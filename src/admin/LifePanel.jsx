import { Checkbox, Field, ImageField, Repeater, Switch, TextInput } from './fields.jsx';
import { LIFE_DEFAULTS, LIFE_FRAMES } from '../data/life.js';

const isVideo = (u) => /\.(mp4|webm|m4v|mov)(\?|#|$)/i.test(u || '');

/** Admin › Life at TSG: the sliding framed photo section on the home page. */
export default function LifePanel({ draft, update, media, onMediaChange }) {
  const L = { ...LIFE_DEFAULTS, ...(draft.life || {}) };
  const items = Array.isArray(L.items) ? L.items : [];
  const mp = { media, onMediaChange };
  const set = (key, value) => update(['life'], { ...L, [key]: value });
  const galleryPhotos = (draft.gallery?.items || []).filter((g) => g.src && !isVideo(g.src));

  const copyFromGallery = () => {
    if (items.length && !window.confirm('Replace the current cards with photos from the gallery?')) return;
    set(
      'items',
      galleryPhotos.slice(0, 12).map((g, i) => ({ id: `life-${Date.now().toString(36)}-${i}`, photo: g.src, caption: g.caption || '', show: true })),
    );
  };

  return (
    <div className="a-stack">
      <section className="a-box">
        <h2>Section heading (home page)</h2>
        <div className="a-field">
          <Switch label="Show this section on the home page" checked={L.show !== false} onChange={(v) => set('show', v)} />
        </div>
        <div className="a-grid">
          <TextInput label="Title" value={L.title} onChange={(v) => set('title', v)} placeholder="Life at TSG" />
          <TextInput label="Campus line" value={L.subtitle} onChange={(v) => set('subtitle', v)} placeholder="Bhubaneswar Campus" />
          <Field label="Frame colour">
            {(id) => (
              <select id={id} value={L.frame || 'sky'} onChange={(e) => set('frame', e.target.value)}>
                {LIFE_FRAMES.map((f) => (
                  <option key={f.id} value={f.id}>
                    {f.label}
                  </option>
                ))}
              </select>
            )}
          </Field>
          <TextInput label="Link text under the slider" value={L.linkLabel} onChange={(v) => set('linkLabel', v)} hint="Opens the full gallery page. Leave empty to hide the link." />
        </div>
        <div className="a-grid">
          <div className="a-field">
            <Switch label="Photos move automatically" checked={L.autoplay !== false} onChange={(v) => set('autoplay', v)} />
          </div>
          <Field label="Slide speed" hint="Used on the home page and on every gallery page.">
            {(id) => (
              <select id={id} value={L.speed || 'normal'} onChange={(e) => set('speed', e.target.value)}>
                <option value="slow">Slow</option>
                <option value="normal">Normal (default)</option>
                <option value="fast">Fast</option>
              </select>
            )}
          </Field>
        </div>
        <p className="a-hint">Photos move continuously from right to left and slow down when a visitor points at them. Visitors can also drag or swipe, or click a dot to jump to a photo. Cards alternate tall and short automatically.</p>
      </section>

      <section className="a-box">
        <h2>Gallery pages</h2>
        <div className="a-field">
          <Switch label="Use this framed sliding design on all gallery pages" checked={L.galleryDesign !== false} onChange={(v) => set('galleryDesign', v)} />
        </div>
        <p className="a-hint">
          Applies to the Gallery page and every category under the Gallery menu. Each category becomes its own sliding row titled with the category name, with the campus line, frame colour and slide timing set above. Photos, captions and category names are edited in the “Gallery” tab. Switch off to go back to the plain photo grid.
        </p>
      </section>

      <section className="a-box">
        <h2>Home page photo cards</h2>
        {items.length === 0 ? (
          <p className="a-alert a-alert--info">
            No cards added yet — the home page is showing the first {Math.min(12, galleryPhotos.length)} gallery photos with their captions. Add cards below, or copy the gallery photos here to edit them.
          </p>
        ) : null}
        <p>
          <button type="button" className="a-btn a-btn--ghost" onClick={copyFromGallery} disabled={!galleryPhotos.length}>
            Copy photos from the gallery
          </button>
        </p>
        <Repeater
          label={`Photo cards (${items.filter((it) => it.show !== false && it.photo).length} shown)`}
          items={items}
          onChange={(v) => set('items', v)}
          newItem={() => ({ id: `life-${Date.now().toString(36)}`, photo: '', caption: '', show: true })}
          itemTitle={(it) => `${it.caption || 'New photo'}${it.show === false ? '  · hidden' : ''}${!it.photo ? '  · no photo yet' : ''}`}
          addLabel="Add photo card"
          render={(it, setIt) => (
            <>
              <TextInput label="Caption" value={it.caption} onChange={(v) => setIt({ ...it, caption: v })} placeholder="e.g. Classrooms inspiring curiosity" hint="Shown in capitals over the bottom of the photo. Keep it to a few words." />
              <div className="a-field">
                <Checkbox label="Show on the website" checked={it.show !== false} onChange={(v) => setIt({ ...it, show: v })} />
              </div>
              <ImageField label="Photo" value={it.photo} onChange={(v) => setIt({ ...it, photo: v })} hint="Landscape or portrait both work — the photo is cropped to fit its frame." {...mp} />
            </>
          )}
        />
      </section>
    </div>
  );
}
