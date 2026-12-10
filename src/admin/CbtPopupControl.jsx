import { ImageField, Switch } from './fields.jsx';
import { CBT_POPUP_DEFAULTS } from '../data/cbtPopup.js';

const SIZES = [
  ['Small', 45],
  ['Medium', 60],
  ['Large', 80],
  ['Largest', 100],
];
const PREVIEW_W = 240;
const PREVIEW_H = 135;
const previewScreen = (w, h) => ({
  width: w,
  height: h,
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  overflow: 'hidden',
  borderRadius: 6,
  border: '3px solid #2c3a33',
  background: 'linear-gradient(#5b6b63, #3d4a44)',
});

/** "Home page pop-up" settings — shown inside the Online Entrance Test (CBT) box. */
export default function CbtPopupControl({ draft, update, media, onMediaChange }) {
  const p = { ...CBT_POPUP_DEFAULTS, ...(draft.cbtPopup || {}) };
  const set = (k, v) => update(['cbtPopup'], { ...p, [k]: v });
  const cbtOn = draft.school?.cbtEnabled !== false;
  const hasUrl = Boolean(draft.school?.cbtPortalUrl);
  const live = p.enabled !== false && cbtOn && hasUrl && (p.landscape || p.portrait);
  const mp = { media, onMediaChange };
  const size = Math.min(100, Math.max(40, Number(p.size) || CBT_POPUP_DEFAULTS.size));
  const scale = size / 100;

  return (
    <div className="a-cbtpopup" style={{ marginTop: 18, paddingTop: 16, borderTop: '1px solid #e2e4dc' }}>
      <div className="a-row" style={{ marginBottom: 6 }}>
        <h3 style={{ margin: 0 }}>Home page pop-up</h3>
        <span className="a-row__actions">
          <Switch label="Pop-up" checked={p.enabled !== false} onChange={(v) => set('enabled', v)} onText="ON" offText="OFF" />
        </span>
      </div>
      <p className={live ? 'a-status' : 'a-hint'} style={{ marginTop: 0 }}>
        {live
          ? '✓ Visitors see the test banners as a pop-up when they open the home page. Clicking a banner opens the CBT registration portal.'
          : p.enabled === false
            ? 'The pop-up is switched off.'
            : !cbtOn
              ? 'Hidden because the Online Entrance Test is CLOSED — it appears automatically when you switch the test to OPEN.'
              : !hasUrl
                ? 'Hidden because no CBT portal URL is set (School info).'
                : 'Add at least one banner image below.'}
      </p>
      <div className="a-grid">
        <ImageField
          label="Tall banner (shown on all screens — the only one on phones)"
          value={p.portrait}
          onChange={(v) => set('portrait', v)}
          hint="Portrait image, e.g. 1128 × 1300 px."
          {...mp}
        />
        <ImageField
          label="Wide banner (shown next to it on computers)"
          value={p.landscape}
          onChange={(v) => set('landscape', v)}
          hint="Landscape image, e.g. 1600 × 1200 px. Leave empty to show only the tall banner."
          {...mp}
        />
      </div>
      <div className="a-field">
        <span className="a-label">Pop-up size — {size}%</span>
        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 8 }}>
          {SIZES.map(([label, v]) => (
            <button
              key={label}
              type="button"
              className={`a-btn ${size === v ? '' : 'a-btn--ghost'}`}
              aria-pressed={size === v}
              onClick={() => set('size', v)}
            >
              {label}
            </button>
          ))}
          <input
            type="range"
            min="40"
            max="100"
            step="5"
            value={size}
            onChange={(e) => set('size', Number(e.target.value))}
            aria-label="Pop-up size in percent"
            style={{ flex: '1 1 180px', minWidth: 160 }}
          />
        </div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 18, alignItems: 'flex-end', marginTop: 12 }}>
          <figure style={{ margin: 0 }}>
            <div style={previewScreen(PREVIEW_W, PREVIEW_H)}>
              <div style={{ display: 'flex', gap: 4, alignItems: 'center' }}>
                {p.portrait && <img src={p.portrait} alt="" style={{ height: PREVIEW_H * 0.6 * scale, borderRadius: 2 }} />}
                {p.landscape && <img src={p.landscape} alt="" style={{ height: PREVIEW_H * 0.6 * scale, borderRadius: 2 }} />}
              </div>
            </div>
            <figcaption className="a-hint" style={{ margin: '4px 0 0' }}>
              Preview on a laptop screen
            </figcaption>
          </figure>
          <figure style={{ margin: 0 }}>
            <div style={previewScreen(78, PREVIEW_H)}>
              {(p.portrait || p.landscape) && (
                <img src={p.portrait || p.landscape} alt="" style={{ width: 78 * Math.min(0.88, Math.max(0.62, 0.88 * (0.45 + scale * 0.55))), borderRadius: 2 }} />
              )}
            </div>
            <figcaption className="a-hint" style={{ margin: '4px 0 0' }}>
              On a phone
            </figcaption>
          </figure>
        </div>
        <small className="a-hint">The size adjusts to each visitor’s screen. On phones it never gets smaller than about two-thirds of the screen width, so the text stays readable.</small>
      </div>
      <div className="a-grid">
        <div className="a-field">
          <label htmlFor="cbt-pop-freq">How often</label>
          <select id="cbt-pop-freq" value={p.frequency} onChange={(e) => set('frequency', e.target.value)}>
            <option value="session">Once per visit (until the visitor closes the browser tab)</option>
            <option value="always">Every time the home page opens</option>
          </select>
        </div>
        <div className="a-field">
          <label htmlFor="cbt-pop-delay">Appears after</label>
          <select id="cbt-pop-delay" value={String(p.delay)} onChange={(e) => set('delay', Number(e.target.value))}>
            {[0, 1, 2, 3, 5].map((s) => (
              <option key={s} value={s}>
                {s === 0 ? 'Straight away' : `${s} second${s > 1 ? 's' : ''}`} (after the opening animation)
              </option>
            ))}
          </select>
        </div>
      </div>
      <p className="a-hint" style={{ marginBottom: 0 }}>
        Banners link to: <strong>{draft.school?.cbtPortalUrl || '(no portal URL set)'}</strong>. Visitors can close the pop-up with the × button, the Esc key or by clicking
        outside it. Uploading new banners shows the pop-up again to visitors who closed the old one.
      </p>
    </div>
  );
}
