import { Link } from 'react-router-dom';
import MediaFrame from '../MediaFrame/MediaFrame.jsx';

export default function LinkCard({ to, title, text, image, label, meta }) {
  return (
    <article className="link-card">
      <Link to={to} className="link-card__link">
        <MediaFrame src={image} alt="" label={label || title} ratio="4 / 3" />
        <div className="link-card__body">
          {meta && <p className="link-card__meta">{meta}</p>}
          <h3>{title}</h3>
          {text && <p>{text}</p>}
          <span className="link-card__more">
            Explore <span aria-hidden="true">→</span>
          </span>
        </div>
      </Link>
    </article>
  );
}
