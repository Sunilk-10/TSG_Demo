import { Link } from 'react-router-dom';
import useSeo from '../../hooks/useSeo.js';
import { useContent } from '../../content/ContentContext.jsx';

export default function NotFound() {
  const { sections: SECTIONS } = useContent();
  useSeo({ title: 'Page not found', description: 'The page you were looking for could not be found.' });
  return (
    <section className="section not-found">
      <div className="wrap">
        <p className="eyebrow">Error 404</p>
        <h1>We couldn’t find that page</h1>
        <p className="lead">The page may have moved, or the address may be mistyped. Try one of these instead:</p>
        <ul className="related-list">
          <li>
            <Link to="/">
              <strong>Home</strong>
              <span>Start from the beginning</span>
            </Link>
          </li>
          {SECTIONS.map((s) => (
            <li key={s.id}>
              <Link to={s.path}>
                <strong>{s.title}</strong>
                <span>{s.tagline}</span>
              </Link>
            </li>
          ))}
          <li>
            <Link to="/admissions">
              <strong>Admissions</strong>
              <span>Process, eligibility and enquiries</span>
            </Link>
          </li>
        </ul>
      </div>
    </section>
  );
}
