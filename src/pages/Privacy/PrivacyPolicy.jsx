import PageBanner from '../../components/PageBanner/PageBanner.jsx';
import Pending from '../../components/Pending/Pending.jsx';
import useSeo from '../../hooks/useSeo.js';
import { useContent } from '../../content/ContentContext.jsx';

/** Privacy policy — text edited in Admin › Pages › Privacy policy. */
export default function PrivacyPolicy() {
  const { school, privacy } = useContent();
  const P = privacy || {};
  useSeo({ title: P.title || 'Privacy policy', description: 'How Times Scholars Gurukul handles personal information shared through this website.' });
  const paras = (t) =>
    String(t || '')
      .split(/\n\s*\n/)
      .map((x) => x.trim())
      .filter(Boolean);
  return (
    <>
      <PageBanner eyebrow="Legal" title={P.title || 'Privacy policy'} crumbs={[{ label: P.title || 'Privacy policy' }]} />
      <section className="section">
        <div className="wrap prose">
          {P.draft !== false && <Pending>Draft — awaiting approval of the school’s official privacy policy</Pending>}
          {P.updated && <p className="note">Last updated: {P.updated}</p>}
          {paras(P.intro).map((t) => (
            <p key={t}>{t}</p>
          ))}
          {(P.sections || []).map((s, i) => (
            <div key={i}>
              {s.heading && <h2>{s.heading}</h2>}
              {paras(s.text).map((t) => (
                <p key={t}>{t}</p>
              ))}
            </div>
          ))}
          <h2>Contact</h2>
          <p>
            Questions about your data can be sent to <a href={`mailto:${school.email}`}>{school.email}</a>.
          </p>
        </div>
      </section>
    </>
  );
}
