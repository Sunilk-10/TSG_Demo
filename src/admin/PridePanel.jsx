import { Checkbox, Field, ImageField, Repeater, Switch, TextArea, TextInput } from './fields.jsx';
import { PRIDE_DEFAULTS, PRIDE_THEMES, themeById } from '../data/pride.js';

/** Admin › Pride (results): the moving toppers belt on the home page. */
export default function PridePanel({ draft, update, media, onMediaChange }) {
  // Older content files may not have this block yet — start from the defaults.
  const P = { ...PRIDE_DEFAULTS, ...(draft.pride || {}) };
  const items = Array.isArray(P.items) ? P.items : [];
  const mp = { media, onMediaChange };
  const set = (key, value) => update(['pride'], { ...P, [key]: value });
  const sampleCount = items.filter((it) => it.name === 'Student Name').length;

  return (
    <div className="a-stack">
      <section className="a-box">
        <h2>Section heading (home page)</h2>
        <div className="a-field">
          <Switch label="Show this section on the home page" checked={P.show !== false} onChange={(v) => set('show', v)} />
        </div>
        <div className="a-grid">
          <TextInput label="Small heading" value={P.titleTop} onChange={(v) => set('titleTop', v)} placeholder="The Pride of" />
          <TextInput label="Title" value={P.title} onChange={(v) => set('title', v)} placeholder="Times Scholars Gurukul" />
          <TextInput label="Result label" value={P.resultLabel} onChange={(v) => set('resultLabel', v)} placeholder="CBSE Class X Result" hint="e.g. CBSE Class X Result, CBSE Class XII Result" />
          <TextInput label="Result year" value={P.year} onChange={(v) => set('year', v)} placeholder="2025-26" hint="Shown in the red badge next to the result label." />
          <TextArea label="Subtitle" value={P.subtitle} onChange={(v) => set('subtitle', v)} rows={2} />
          <Field label="Scrolling speed">
            {(id) => (
              <select id={id} value={P.speed || 'normal'} onChange={(e) => set('speed', e.target.value)}>
                <option value="slow">Slow</option>
                <option value="normal">Normal</option>
                <option value="fast">Fast</option>
              </select>
            )}
          </Field>
        </div>
        <p className="a-hint">The cards move continuously from right to left and pause when a visitor points at them. Use ↑ ↓ to change the order.</p>
      </section>

      <section className="a-box">
        {sampleCount > 0 && (
          <p className="a-alert a-alert--warn">
            {sampleCount} card{sampleCount > 1 ? 's still show' : ' still shows'} the sample name “Student Name” and a sample score. Replace them with the real toppers before publishing.
          </p>
        )}
        <Repeater
          label={`Student cards (${items.filter((it) => it.show !== false).length} shown)`}
          items={items}
          onChange={(v) => set('items', v)}
          newItem={() => ({
            id: `pride-${Date.now().toString(36)}`,
            name: '',
            score: '',
            photo: '',
            theme: PRIDE_THEMES[items.length % PRIDE_THEMES.length].id,
            show: true,
          })}
          itemTitle={(it) => `${it.name || 'New student'}${it.score ? ` — ${it.score}` : ''}${it.show === false ? '  · hidden' : ''}`}
          addLabel="Add student card"
          render={(it, setIt) => {
            const t = themeById(it.theme);
            return (
              <>
                <TextInput label="Student name" value={it.name} onChange={(v) => setIt({ ...it, name: v })} />
                <TextInput label="Percentage / rank" value={it.score} onChange={(v) => setIt({ ...it, score: v })} placeholder="e.g. 98% or Rank 1" hint="Short is best — this is printed large behind the photo." />
                <Field label="Card colour">
                  {(id) => (
                    <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
                      <span
                        aria-hidden="true"
                        style={{
                          flex: 'none',
                          width: 42,
                          height: 42,
                          borderRadius: 10,
                          background: `linear-gradient(160deg, ${t.bg1}, ${t.bg2})`,
                          boxShadow: 'inset 0 0 0 1px rgba(236,204,140,.7)',
                          display: 'grid',
                          placeItems: 'center',
                          color: t.score,
                          fontWeight: 700,
                          fontSize: 13,
                        }}
                      >
                        %
                      </span>
                      <select id={id} value={t.id} onChange={(e) => setIt({ ...it, theme: e.target.value })} style={{ flex: 1 }}>
                        {PRIDE_THEMES.map((th) => (
                          <option key={th.id} value={th.id}>
                            {th.label}
                          </option>
                        ))}
                      </select>
                    </div>
                  )}
                </Field>
                <div className="a-field">
                  <Checkbox label="Show on the website" checked={it.show !== false} onChange={(v) => setIt({ ...it, show: v })} />
                </div>
                <ImageField
                  label="Photo"
                  value={it.photo}
                  onChange={(v) => setIt({ ...it, photo: v })}
                  hint="Upload only the student’s portrait — not a designed poster or a photo with text on it. A photo with the background removed (transparent PNG) looks most premium."
                  {...mp}
                />
                <Field label="Photo style" hint="Automatic: a transparent PNG stands on the card in front of the score; a normal photo is placed in a gold arch frame below the score.">
                  {(id) => (
                    <select id={id} value={it.photoStyle || 'auto'} onChange={(e) => setIt({ ...it, photoStyle: e.target.value })}>
                      <option value="auto">Automatic (recommended)</option>
                      <option value="cutout">Cut-out — background removed</option>
                      <option value="framed">Framed — normal photo</option>
                    </select>
                  )}
                </Field>
              </>
            );
          }}
        />
      </section>
    </div>
  );
}
