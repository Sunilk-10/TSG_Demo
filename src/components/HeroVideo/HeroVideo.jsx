import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useContent } from '../../content/ContentContext.jsx';
import { usePrefersReducedMotion } from '../../hooks/useMediaQuery.js';

const saveData = () => typeof navigator !== 'undefined' && navigator.connection?.saveData;
const isVideoUrl = (u) => /\.(mp4|webm|m4v|mov)(\?|#|$)/i.test(u || '');

export default function HeroVideo() {
  const { media: MEDIA, home } = useContent();
  const rawPoster = MEDIA.heroPoster || '';
  // Be forgiving: a video placed in the "hero photo" slot is played as the hero video.
  const mp4 = MEDIA.heroVideo?.mp4 || (/\.(mp4|m4v|mov)(\?|#|$)/i.test(rawPoster) ? rawPoster : '');
  const webm = MEDIA.heroVideo?.webm || (/\.webm(\?|#|$)/i.test(rawPoster) ? rawPoster : '');
  const poster = isVideoUrl(rawPoster) ? '' : rawPoster;
  const titleLines = String(home.heroTitle || '').split(/\n/);
  const hasVideo = Boolean(mp4 || webm);
  const reduced = usePrefersReducedMotion();
  const ref = useRef(null);
  const [playing, setPlaying] = useState(false);
  const [muted, setMuted] = useState(true);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const v = ref.current;
    if (!v || !hasVideo) return;
    setFailed(false);
    // React does not reliably reflect `muted`; browsers only autoplay muted video.
    v.muted = true;
    v.defaultMuted = true;
    v.setAttribute('muted', '');
    v.load(); // pick up new <source> elements when the video is changed in /admin
    if (reduced || saveData()) {
      setPlaying(false);
      return;
    }
    v.play()
      .then(() => setPlaying(true))
      .catch(() => setPlaying(false));
  }, [hasVideo, mp4, webm, reduced]);

  const togglePlay = () => {
    const v = ref.current;
    if (!v) return;
    if (v.paused) v.play().then(() => setPlaying(true)).catch(() => {});
    else {
      v.pause();
      setPlaying(false);
    }
  };

  const toggleMute = () => {
    const v = ref.current;
    if (!v) return;
    v.muted = !v.muted;
    setMuted(v.muted);
  };

  return (
    <section className="hero" aria-label="Welcome">
      {hasVideo ? (
        <video
          ref={ref}
          className="hero__media"
          muted
          autoPlay={!reduced && !saveData()}
          loop
          playsInline
          preload={saveData() ? 'none' : 'auto'}
          onPlaying={() => setPlaying(true)}
          onPause={() => setPlaying(false)}
          poster={poster || undefined}
          onError={() => setFailed(true)}
          aria-label="Video tour of the Times Scholars Gurukul campus"
        >
          {webm && <source src={webm} type="video/webm" />}
          {mp4 && <source src={mp4} type="video/mp4" onError={() => !webm && setFailed(true)} />}
        </video>
      ) : poster ? (
        <img className="hero__media" src={poster} alt="" />
      ) : (
        <div className="hero__media hero__media--placeholder" aria-hidden="true" />
      )}

      <div className="wrap hero__content">
        {home.heroEyebrow && <p className="eyebrow eyebrow--light">{home.heroEyebrow}</p>}
        <h1 className="hero__title">
          {titleLines.map((line, i) => (
            <span key={i}>
              {i > 0 && <br />}
              {line}
            </span>
          ))}
        </h1>
        {home.heroLead && <p className="hero__lead">{home.heroLead}</p>}
        <div className="hero__actions">
          <Link to="/admissions" className="btn btn--light">
            Explore Admissions <span aria-hidden="true">→</span>
          </Link>
          <Link to="/why-tsg" className="btn btn--ghost-light">
            Discover TSG
          </Link>
        </div>
      </div>

      {hasVideo && failed && (
        <span className="hero__notice hero__notice--left" role="status">
          This video can’t be played by the browser. Please upload an H.264 MP4 (or WebM) version.
        </span>
      )}
      {hasVideo ? (
        <div className="hero__controls">
          <button type="button" onClick={togglePlay} aria-label={playing ? 'Pause video' : 'Play video'}>
            {playing ? (
              <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true"><path d="M4 3h3v10H4zM9 3h3v10H9z" fill="currentColor" /></svg>
            ) : (
              <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true"><path d="M4 2.5l9 5.5-9 5.5z" fill="currentColor" /></svg>
            )}
          </button>
          <button type="button" onClick={toggleMute} aria-label={muted ? 'Unmute video' : 'Mute video'}>
            {muted ? (
              <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true"><path d="M2 6h3l4-3v10l-4-3H2zM11 5.5l4 5M15 5.5l-4 5" fill="none" stroke="currentColor" strokeWidth="1.4" /></svg>
            ) : (
              <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true"><path d="M2 6h3l4-3v10l-4-3H2zM11.5 5a4 4 0 010 6M13.5 3.5a6.5 6.5 0 010 9" fill="none" stroke="currentColor" strokeWidth="1.4" /></svg>
            )}
          </button>
        </div>
      ) : (
        !poster && <span className="hero__notice">Campus video tour — awaiting approved footage</span>
      )}
    </section>
  );
}
