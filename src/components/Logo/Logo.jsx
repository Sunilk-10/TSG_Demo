import { useContent } from '../../content/ContentContext.jsx';

/** Renders the official logo once set in the admin panel; otherwise a clearly marked placeholder. */
export default function Logo({ light = false }) {
  const { media } = useContent();
  if (media.logo) {
    return <img src={media.logo} alt="" className={`logo-img ${light ? 'logo-img--light' : ''}`} width="56" height="56" />;
  }
  return (
    <span className={`logo-placeholder ${light ? 'logo-placeholder--light' : ''}`} aria-hidden="true">
      TSG
      <small>logo</small>
    </span>
  );
}
