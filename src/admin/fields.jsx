import { useId, useRef, useState } from 'react';
import { MediaPicker } from './MediaLibrary.jsx';
import { api } from './api.js';
import { AdjustAsCopy } from './PhotoEditor.jsx';

export function Field({ label, hint, children, wide }) {
  const id = useId();
  return (
    <div className={`a-field ${wide ? 'a-field--wide' : ''}`}>
      <label htmlFor={id}>{label}</label>
      {typeof children === 'function' ? children(id) : children}
      {hint && <p className="a-hint">{hint}</p>}
    </div>
  );
}

export function TextInput({ label, value, onChange, hint, wide, placeholder, type = 'text' }) {
  return (
    <Field label={label} hint={hint} wide={wide}>
      {(id) => <input id={id} type={type} value={value ?? ''} placeholder={placeholder} onChange={(e) => onChange(e.target.value)} />}
    </Field>
  );
}

export function TextArea({ label, value, onChange, hint, rows = 3, wide = true }) {
  return (
    <Field label={label} hint={hint} wide={wide}>
      {(id) => <textarea id={id} rows={rows} value={value ?? ''} onChange={(e) => onChange(e.target.value)} />}
    </Field>
  );
}

/** Large on/off switch. */
export function Switch({ label, checked, onChange, onText = 'ON', offText = 'OFF' }) {
  return (
    <button type="button" role="switch" aria-checked={!!checked} className={`a-switch ${checked ? 'is-on' : ''}`} onClick={() => onChange(!checked)}>
      <span className="a-switch__track" aria-hidden="true">
        <span className="a-switch__thumb" />
      </span>
      <span className="a-switch__label">
        {label}: <strong>{checked ? onText : offText}</strong>
      </span>
    </button>
  );
}

export function Checkbox({ label, checked, onChange }) {
  return (
    <label className="a-check">
      <input type="checkbox" checked={!!checked} onChange={(e) => onChange(e.target.checked)} />
      {label}
    </label>
  );
}

/** Edit a list of strings, one per line. */
export function StringList({ label, value = [], onChange, hint }) {
  const [text, setText] = useState(value.join('\n'));
  return (
    <Field label={label} hint={hint || 'One item per line'} wide>
      {(id) => (
        <textarea
          id={id}
          rows={Math.min(10, Math.max(3, value.length + 1))}
          value={text}
          onChange={(e) => {
            setText(e.target.value);
            onChange(e.target.value.split('\n').map((s) => s.trim()).filter(Boolean));
          }}
        />
      )}
    </Field>
  );
}

/** Repeating group of objects with add / remove / reorder. */
export function Repeater({ label, items = [], onChange, render, newItem, itemTitle, addLabel = 'Add item' }) {
  const move = (i, d) => {
    const j = i + d;
    if (j < 0 || j >= items.length) return;
    const next = [...items];
    [next[i], next[j]] = [next[j], next[i]];
    onChange(next);
  };
  return (
    <fieldset className="a-repeater">
      <legend>{label}</legend>
      {items.length === 0 && <p className="a-hint">Nothing here yet.</p>}
      {items.map((item, i) => (
        <div key={i} className="a-repeater__item">
          <div className="a-repeater__bar">
            <strong>{itemTitle ? itemTitle(item, i) : `#${i + 1}`}</strong>
            <span>
              <button type="button" onClick={() => move(i, -1)} disabled={i === 0} aria-label="Move up">↑</button>
              <button type="button" onClick={() => move(i, 1)} disabled={i === items.length - 1} aria-label="Move down">↓</button>
              <button
                type="button"
                className="a-danger-text"
                onClick={() => onChange(items.filter((_, k) => k !== i))}
                aria-label="Remove"
              >
                Remove
              </button>
            </span>
          </div>
          <div className="a-grid">{render(item, (next) => onChange(items.map((it, k) => (k === i ? next : it))), i)}</div>
        </div>
      ))}
      <button type="button" className="a-btn a-btn--ghost" onClick={() => onChange([...items, newItem()])}>
        + {addLabel}
      </button>
    </fieldset>
  );
}

/** Thumbnail + choose-from-library / upload / clear. */
const kindOfUrl = (u) => (/\.(mp4|webm|m4v|mov)(\?|#|$)/i.test(u || '') ? 'video' : /\.pdf(\?|#|$)/i.test(u || '') ? 'document' : 'image');

export function ImageField({ label, value, onChange, hint, kind = 'image', media, onMediaChange }) {
  const [open, setOpen] = useState(false);
  const [adjust, setAdjust] = useState(false);
  const [busy, setBusy] = useState('');
  const [err, setErr] = useState('');
  const fileRef = useRef(null);
  const accept = kind === 'video' ? 'video/mp4,video/webm' : kind === 'document' ? 'application/pdf,.pdf' : 'image/*';
  // Choose / Change opens the computer's file explorer; the file is uploaded to the media library and used here
  const openFiles = () => {
    if (!fileRef.current) return;
    fileRef.current.value = '';
    fileRef.current.click();
  };
  const uploadFile = async (file) => {
    if (!file) return;
    setErr('');
    setBusy(`Uploading ${file.name}…`);
    try {
      const item = await api.upload(file);
      onMediaChange?.([item, ...(media || [])]);
      onChange(item.url);
    } catch (e) {
      setErr(`Upload failed: ${e.message}`);
    } finally {
      setBusy('');
    }
  };
  const valueKind = value ? kindOfUrl(value) : kind;
  const isVideo = valueKind === 'video';
  const mismatch = value && valueKind !== kind;
  return (
    <div className="a-field a-imagefield">
      <span className="a-label">{label}</span>
      <div className="a-imagefield__row">
        <div className="a-thumb">
          {value ? (
            isVideo ? <video src={value} muted preload="metadata" /> : valueKind === 'document' ? <span>PDF</span> : <img src={value} alt="" />
          ) : (
            <span>No {isVideo ? 'video' : kind === 'document' ? 'file' : 'image'}</span>
          )}
        </div>
        <div className="a-imagefield__actions">
          <input ref={fileRef} type="file" accept={accept} hidden onChange={(e) => uploadFile(e.target.files[0])} />
          <button type="button" className="a-btn a-btn--small" onClick={openFiles} disabled={!!busy} title="Opens your computer's files">
            {busy ? 'Uploading…' : value ? '📁 Change' : '📁 Choose'}
          </button>
          <button type="button" className="a-btn a-btn--small a-btn--ghost" onClick={() => setOpen(true)} disabled={!!busy} title="Pick a file that is already uploaded">
            🖼 Library
          </button>
          {value && valueKind === 'image' && (
            <button type="button" className="a-btn a-btn--small a-btn--ghost" onClick={() => setAdjust(true)} title="Crop, zoom, rotate, brightness…">
              ✂ Adjust
            </button>
          )}
          {value && (
            <button type="button" className="a-btn a-btn--small a-btn--ghost" onClick={() => onChange('')}>
              Clear
            </button>
          )}
          {value && <code className="a-url">{value}</code>}
        </div>
      </div>
      {mismatch && (
        <p className="a-alert a-alert--warn">
          This field expects {kind === 'image' ? 'an image' : `a ${kind}`}, but a {valueKind} is selected. Click Clear and choose the right file.
        </p>
      )}
      {busy && <p className="a-hint">⏳ {busy}</p>}
      {err && <p className="a-alert a-alert--warn">{err}</p>}
      {hint && <p className="a-hint">{hint}</p>}
      {adjust && (
        <AdjustAsCopy
          src={value}
          initialRatio={/banner|hero/i.test(String(label)) ? 'banner' : undefined}
          name={(media || []).find((m) => m.url === value)?.name}
          media={media}
          onMediaChange={onMediaChange}
          onClose={() => setAdjust(false)}
          onDone={(item) => {
            onChange(item.url);
            setAdjust(false);
          }}
        />
      )}
      {open && (
        <MediaPicker
          kind={kind}
          media={media}
          onMediaChange={onMediaChange}
          onClose={() => setOpen(false)}
          onPick={(items) => {
            onChange(items[0]?.url || '');
            setOpen(false);
          }}
        />
      )}
    </div>
  );
}
