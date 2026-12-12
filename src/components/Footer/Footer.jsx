import { Link } from 'react-router-dom';
import Logo from '../Logo/Logo.jsx';
import { useContent, childPath, fullAddress } from '../../content/ContentContext.jsx';

export default function Footer() {
  const { school, sections } = useContent();
  const academics = sections.find((s) => s.id === 'academics');
  const year = new Date().getFullYear();
  const phones = school.phones || [];
  return (
    <footer className="site-footer">
      <div className="wrap site-footer__grid">
        <div className="site-footer__brand">
          <Link to="/" className="brand brand--light">
            <Logo light />
            <span className="brand__name">
              TIMES SCHOLARS
              <br />
              GURUKUL
            </span>
          </Link>
          <p>
            A {school.board} residential school and a unit of the {school.trust}.
          </p>
          <address>
            {fullAddress(school)}
            <br />
            {phones.map((p, i) => (
              <span key={p}>
                <a href={`tel:+91${p}`}>+91 {p}</a>
                {i < phones.length - 1 ? ' · ' : ''}
              </span>
            ))}
            <br />
            <a href={`mailto:${school.email}`}>{school.email}</a>
          </address>
        </div>

        <div>
          <h2 className="site-footer__heading">Explore</h2>
          <ul>
            {sections.filter((s) => s.show !== false).map((s) => (
              <li key={s.id}>
                <Link to={s.path}>{s.title}</Link>
              </li>
            ))}
            <li>
              <Link to="/gallery">Gallery</Link>
            </li>
            <li>
              <Link to="/contact">Contact us</Link>
            </li>
            <li>
              <Link to="/careers">Careers</Link>
            </li>
          </ul>
        </div>

        {academics && (
          <div>
            <h2 className="site-footer__heading">Academics</h2>
            <ul>
              {academics.children.filter((c) => c.show !== false).map((c) => (
                <li key={c.slug}>
                  <Link to={childPath(academics, c)}>{c.title}</Link>
                </li>
              ))}
            </ul>
          </div>
        )}

        <div>
          <h2 className="site-footer__heading">Admissions</h2>
          <ul>
            <li><Link to="/admissions">Admission process</Link></li>
            <li><Link to="/admissions#eligibility">Eligibility</Link></li>
            <li><Link to="/admissions#documents">Required documents</Link></li>
            <li><Link to="/admissions/fees">Fee details</Link></li>
            <li><Link to="/admissions#faq">FAQs</Link></li>
            <li><Link to="/admissions#enquiry">Enquiry form</Link></li>
            {school.cbtPortalUrl && (
              <li>
                {school.cbtEnabled !== false ? (
                  <a href={school.cbtPortalUrl} target="_blank" rel="noopener noreferrer">
                    Online Entrance Test (CBT) ↗
                  </a>
                ) : (
                  <Link to="/admissions#cbt">Online Entrance Test (closed)</Link>
                )}
              </li>
            )}
            {school.registrationUrl && (
              <li>
                <a href={school.registrationUrl} target="_blank" rel="noopener noreferrer">
                  Online registration ↗
                </a>
              </li>
            )}
          </ul>
          <h2 className="site-footer__heading site-footer__heading--spaced">Follow us</h2>
          <ul className="site-footer__social">
            {(school.social || []).map((s) => (
              <li key={s.label + s.url}>
                <a href={s.url} target="_blank" rel="noopener noreferrer">
                  {s.label}
                </a>
              </li>
            ))}
          </ul>
        </div>
      </div>
      <div className="wrap site-footer__base">
        <p>
          © {year} {school.displayName} · {school.trust}
        </p>
        <p>
          <Link to="/privacy-policy">Privacy policy</Link>
        </p>
      </div>
    </footer>
  );
}
