import { Link } from 'react-router-dom';
import { useContent } from '../../content/ContentContext.jsx';
import LanguageSwitch from '../LanguageSwitch/LanguageSwitch.jsx';

export default function TopStrip() {
  const { school } = useContent();
  const phone = school.phones?.[0];
  return (
    <div className="top-strip">
      <div className="wrap top-strip__inner">
        <p className="top-strip__info">
          <span>{school.board} Residential School · Bhubaneswar</span>
          {phone && (
            <a href={`tel:+91${phone}`} className="top-strip__hide-sm">
              +91 {phone}
            </a>
          )}
          {school.email && (
            <a href={`mailto:${school.email}`} className="top-strip__hide-sm">
              {school.email}
            </a>
          )}
        </p>
        {/* Shown only while the test is switched ON in Admin (Dashboard › Online Entrance Test) */}
        {school.cbtPortalUrl && school.cbtEnabled !== false && (
          <a href={school.cbtPortalUrl} className="top-strip__cbt" target="_blank" rel="noopener noreferrer">
            Online Entrance Test ↗
          </a>
        )}
        <Link to="/admissions" className="top-strip__cta">
          Admissions {school.admissionSession} open <span aria-hidden="true">→</span>
        </Link>
        <LanguageSwitch />
      </div>
    </div>
  );
}
