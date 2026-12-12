import { useRef, useState } from 'react';
import { api } from './api.js';
import { MediaPicker } from './MediaLibrary.jsx';
import { TextInput } from './fields.jsx';
import { AdjustAsCopy } from './PhotoEditor.jsx';
import './PagePhotos.css';

/**
 * "Photos on this page" — add as many photos as you like to one page with the + tile.
 * They appear on the website as a sliding photo row (same design as Life at TSG).
 *
 * props: page (section or sub-page object), path (content path of that page), update, media, onMediaChange
 * Stored as page.photos = [{ id, photo, caption, show }] and page.photosTitle.
 */
export default function PagePhotos({ page, path, update, media, onMediaChange }) {
  const [picking, setPicking] = useState(false);
  const [adjusting, setAdjusting] = useState(-1); // index of the photo being adjusted
  const [uploading, setUploading] = useState(''); // progress text
  const [upError, setUpError] = useState('');
  const fileRef = useRef(null);

  // + opens the computer's file explorer; the chosen photos are uploaded and added to this page
  const openFiles = () => {
    if (!fileRef.current) return;
    fileRef.current.value = '';
    fileRef.current.click();
  };
  const uploadFiles = async (files) => {
    const list = [...files].filter((f) => f.type.startsWith('image/'));
    if (!list.length) return;
    setUpError('');
    const added = [];
    const failed = [];
    for (let i = 0; i < list.length; i++) {
      setUploading(`Uploading ${i + 1} of ${list.length}: ${list[i].name}`);
      try {
        added.push(await api.upload(list[i]));
      } catch (e) {
        failed.push(`${list[i].name} (${e.message})`);
      }
    }
    setUploading('');
    if (added.length) {
      onMediaChange?.([...added, ...(media || [])]);
      const stamp = Date.now().toString(36);
      set([...photos, ...added.map((m) => ({ id: `ph-${m.id}-${stamp}`, photo: m.url, caption: '', show: true }))]);
    }
    if (failed.length) setUpError(`Not uploaded: ${failed.join(', ')}`);
  };
  const photos = page.photos || [];
  const shown = photos.filter((p) => p.photo && p.show !== false).length;
  const firstShown = photos.findIndex((p) => p.photo && p.show !== false); // this one is the page banner
  const set = (next) => update([...path, 'photos'], next);
  const setOne = (i, patch) => set(photos.map((p, j) => (j === i ? { ...p, ...patch } : p)));
  const move = (i, d) => {
    const j = i + d;
    if (j < 0 || j >= photos.length) return;
    const next = [...photos];
    [next[i], next[j]] = [next[j], next[i]];
    set(next);
  };
  const remove = (i) => {
    if (window.confirm('Remove this photo from the page? (It stays in the media library.)')) set(photos.filter((_, j) => j !== i));
  };

  return (
    <section className="a-box pp">
      <div className="pp__head">
        <div>
          <h3>Photos on this page</h3>
          <p className="a-hint">
            Click <strong>+</strong> to choose photos from your computer (select many at once) — after adding, click <strong>Save changes</strong>. The <strong>first photo</strong> is also the big banner at the top of the page — use ← → to choose it, and ✂ Adjust › <em>Fit to page banner</em> to crop it perfectly. They slide across the page in the framed photo style; visitors can click a photo to
            see it full size. {photos.length ? `${shown} of ${photos.length} shown.` : 'No photos yet — the photo row is hidden until you add some.'}
          </p>
        </div>
        <span className="pp__headbtns">
          <button type="button" className="a-btn pp__addbtn" onClick={openFiles} disabled={!!uploading}>
            <span aria-hidden="true">＋</span> Upload from computer
          </button>
          <button type="button" className="a-btn a-btn--ghost" onClick={() => setPicking(true)} disabled={!!uploading}>
            🖼 From media library
          </button>
        </span>
        <input ref={fileRef} type="file" multiple accept="image/*" hidden onChange={(e) => e.target.files.length && uploadFiles(e.target.files)} />
      </div>

      <div className="pp__title">
        <TextInput
          label="Heading above the photos"
          value={page.photosTitle}
          placeholder={`${page.title} in pictures`}
          onChange={(v) => update([...path, 'photosTitle'], v)}
          hint="Leave empty to use the placeholder text."
        />
      </div>

      {uploading && <p className="a-status pp__status">⏳ {uploading}</p>}
      {upError && <p className="a-alert a-alert--warn">{upError}</p>}

      <ul className="pp__grid">
        {photos.map((p, i) => (
          <li key={p.id || i} className={`pp__item ${p.show === false ? 'is-hidden' : ''}`}>
            <div className="pp__thumb">
              {p.photo ? <img src={p.photo} alt="" loading="lazy" /> : <span>No photo</span>}
              {p.photo && (
                <button type="button" className="pp__adjust" onClick={() => setAdjusting(i)} title="Crop, zoom, rotate, brightness…">
                  ✂ Adjust
                </button>
              )}
              <span className="pp__num">{i + 1}</span>
              {i === firstShown && <span className="pp__bannerbadge" title="The first photo is also the big banner at the top of the page">★ Banner</span>}
              {p.show === false && <span className="pp__badge">Hidden</span>}
            </div>
            <input
              type="text"
              className="pp__caption"
              value={p.caption || ''}
              placeholder="Caption (optional)"
              aria-label={`Caption for photo ${i + 1}`}
              onChange={(e) => setOne(i, { caption: e.target.value })}
            />
            <div className="pp__tools">
              <button type="button" onClick={() => move(i, -1)} disabled={i === 0} title="Move left" aria-label="Move left">
                ←
              </button>
              <button type="button" onClick={() => move(i, 1)} disabled={i === photos.length - 1} title="Move right" aria-label="Move right">
                →
              </button>
              <button type="button" onClick={() => setOne(i, { show: p.show === false })} title={p.show === false ? 'Show on the page' : 'Hide from the page'}>
                {p.show === false ? 'Show' : 'Hide'}
              </button>
              <button type="button" className="pp__remove" onClick={() => remove(i)} title="Remove from this page" aria-label="Remove">
                ✕
              </button>
            </div>
          </li>
        ))}
        <li>
          <div className="pp__pluswrap">
            <button type="button" className="pp__plus" onClick={openFiles} disabled={!!uploading} aria-label="Upload photos from your computer to this page">
              <span className="pp__plusicon" aria-hidden="true">+</span>
              <span>{uploading ? 'Uploading…' : 'Add photos'}</span>
              <small>opens your computer’s files — hold Ctrl to select many</small>
            </button>
            <button type="button" className="pp__plusalt" onClick={() => setPicking(true)} disabled={!!uploading}>
              or pick from the media library
            </button>
          </div>
        </li>
      </ul>

      {adjusting >= 0 && photos[adjusting]?.photo && (
        <AdjustAsCopy
          src={photos[adjusting].photo}
          name={(media || []).find((m) => m.url === photos[adjusting].photo)?.name}
          media={media}
          onMediaChange={onMediaChange}
          initialRatio={adjusting === firstShown ? 'banner' : undefined}
          onClose={() => setAdjusting(-1)}
          onDone={(item) => {
            setOne(adjusting, { photo: item.url });
            setAdjusting(-1);
          }}
        />
      )}
      {picking && (
        <MediaPicker
          multiple
          kind="image"
          media={media}
          onMediaChange={onMediaChange}
          onClose={() => setPicking(false)}
          onPick={(picked) => {
            const stamp = Date.now().toString(36);
            set([...photos, ...picked.map((m) => ({ id: `ph-${m.id}-${stamp}`, photo: m.url, caption: m.alt || '', show: true }))]);
            setPicking(false);
          }}
        />
      )}
    </section>
  );
}
