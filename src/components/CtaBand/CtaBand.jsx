import { Link } from 'react-router-dom';
import { useContent } from '../../content/ContentContext.jsx';

export default function CtaBand({
  eyebrow = 'Admissions',
  title = 'Begin your journey with TSG',
  text,
  primary = { label: 'Admission enquiry', to: '/admissions#enquiry' },
  secondary = { label: 'Admission process', to: '/admissions' },
}) {
  const { school } = useContent();
  const body = text ?? `Admissions for the ${school.admissionSession} session are open for Classes VI, VII, VIII, IX and XI.`;
  return (
    <section className="cta-band">
      <div className="wrap cta-band__inner">
        <div>
          <p className="eyebrow eyebrow--light">{eyebrow}</p>
          <h2>{title}</h2>
          <p>{body}</p>
        </div>
        <div className="cta-band__actions">
          <Link to={primary.to} className="btn btn--light">
            {primary.label} <span aria-hidden="true">→</span>
          </Link>
          {secondary && (
            <Link to={secondary.to} className="btn btn--ghost-light">
              {secondary.label}
            </Link>
          )}
        </div>
      </div>
    </section>
  );
}
