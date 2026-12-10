/**
 * Image with fixed aspect ratio and lazy loading.
 * When no approved photo is supplied it renders a labelled placeholder (never a stock image).
 */
export default function MediaFrame({ src, alt = '', label, ratio = '4 / 3', className = '', eager = false }) {
  return (
    <div className={`media-frame ${className}`} style={{ aspectRatio: ratio }}>
      {src ? (
        <img src={src} alt={alt} loading={eager ? 'eager' : 'lazy'} decoding="async" />
      ) : (
        <div className="media-frame__placeholder" role="img" aria-label={`${label || alt || 'School'} photograph placeholder`}>
          <svg viewBox="0 0 24 24" width="28" height="28" aria-hidden="true">
            <path d="M3 6h4l2-2h6l2 2h4v13H3z M12 9a4 4 0 100 8 4 4 0 000-8z" fill="none" stroke="currentColor" strokeWidth="1.2" />
          </svg>
          <span>{label || 'Approved school photograph'}</span>
        </div>
      )}
    </div>
  );
}
