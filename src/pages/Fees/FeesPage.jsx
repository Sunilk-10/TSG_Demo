import { useState } from 'react';
import { Link } from 'react-router-dom';
import PageBanner from '../../components/PageBanner/PageBanner.jsx';
import CtaBand from '../../components/CtaBand/CtaBand.jsx';
import useSeo from '../../hooks/useSeo.js';
import { useContent, useImg } from '../../content/ContentContext.jsx';
import { feePeriods, inr, toNumber } from '../../data/fees.js';

export default function FeesPage() {
  const { fees, school } = useContent();
  const img = useImg();
  const campuses = (fees.campuses || []).filter((c) => c.show !== false);
  const [campusId, setCampusId] = useState(campuses[0]?.id);
  const campus = campuses.find((c) => c.id === campusId) || campuses[0];
  const discount = toNumber(fees.yearlyDiscountPercent) || 0;

  useSeo({
    title: `Fee Details ${fees.session || ''}`.trim(),
    description: `Fee structure ${fees.session || ''} at Times Scholars Gurukul — registration, admission and caution money, monthly, quarterly and yearly fees by class, and payment options.`,
  });

  const onTabKey = (e, i) => {
    if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
    const next = campuses[(i + (e.key === 'ArrowRight' ? 1 : -1) + campuses.length) % campuses.length];
    setCampusId(next.id);
    document.getElementById(`campus-tab-${next.id}`)?.focus();
  };

  if (fees.show === false || !campus) {
    return (
      <>
        <PageBanner eyebrow="Admissions" title="Fee Details" crumbs={[{ label: 'Admissions', to: '/admissions' }, { label: 'Fee Details' }]} />
        <section className="section">
          <div className="wrap">
            <p className="lead">Fee details will be published here soon. Please contact the admissions office.</p>
            {school.phones?.[0] && (
              <a className="btn btn--primary" href={`tel:+91${school.phones[0]}`}>
                Call +91 {school.phones[0]}
              </a>
            )}
          </div>
        </section>
      </>
    );
  }

  const oneTime = (fees.oneTime || []).filter((f) => f.label);
  const rows = (fees.classFees || []).filter((r) => r.label);

  return (
    <>
      <PageBanner
        eyebrow={`Admissions · Academic year ${fees.session}`}
        title={fees.title || 'Fee Details'}
        lead={fees.intro}
        image={img('fees')}
        crumbs={[{ label: 'Admissions', to: '/admissions' }, { label: 'Fee Details' }]}
      />

      {/* Campus selector */}
      {campuses.length > 1 && (
        <div className="fee-tabs-bar">
          <div className="wrap">
            <div className="fee-tabs" role="tablist" aria-label="Choose a campus">
              {campuses.map((c, i) => (
                <button
                  key={c.id}
                  id={`campus-tab-${c.id}`}
                  type="button"
                  role="tab"
                  aria-selected={c.id === campus.id}
                  aria-controls="fee-panel"
                  tabIndex={c.id === campus.id ? 0 : -1}
                  className="fee-tab"
                  onClick={() => setCampusId(c.id)}
                  onKeyDown={(e) => onTabKey(e, i)}
                >
                  {c.name}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      <div id="fee-panel" role={campuses.length > 1 ? 'tabpanel' : undefined} aria-labelledby={campuses.length > 1 ? `campus-tab-${campus.id}` : undefined}>
        {/* One-time fees */}
        {oneTime.length > 0 && (
          <section className="section section--tight">
            <div className="wrap">
              <div className="section-head">
                <div>
                  <p className="eyebrow">{campus.name}</p>
                  <h2>One-time fees</h2>
                </div>
              </div>
              <div className="fee-onetime">
                {oneTime.map((f) => {
                  const amt = toNumber(f.amounts?.[campus.id]);
                  return (
                    <div key={f.label} className={`fee-stat ${amt == null ? 'is-na' : ''}`}>
                      <span className="fee-stat__label">{f.label}</span>
                      <strong>{amt == null ? 'Not applicable' : inr(amt)}</strong>
                      {f.note && amt != null && <small className={/^refundable/i.test(f.note) ? 'is-refund' : ''}>{f.note}</small>}
                    </div>
                  );
                })}
              </div>
            </div>
          </section>
        )}

        {/* Class-wise fees */}
        {rows.length > 0 && (
          <section className="section section--tight section--soft">
            <div className="wrap">
              <div className="section-head">
                <div>
                  <p className="eyebrow">Residential schooling</p>
                  <h2>Class-wise fees</h2>
                  <p className="section-head__text">
                    Quarterly is three months’ fees; yearly is twelve.
                    {discount > 0 && ` Pay the full year at once and get a ${discount}% discount.`}
                  </p>
                </div>
              </div>
              <div className="fee-table-wrap">
                <table className="fee-table">
                  <caption className="visually-hidden">
                    Fees by class at {campus.name}, academic year {fees.session}
                  </caption>
                  <thead>
                    <tr>
                      <th scope="col">Class</th>
                      <th scope="col">Monthly</th>
                      <th scope="col">Quarterly</th>
                      <th scope="col">Yearly</th>
                      {discount > 0 && <th scope="col">Yearly, paid in full (−{discount}%)</th>}
                    </tr>
                  </thead>
                  <tbody>
                    {rows.map((r) => {
                      const p = feePeriods(r.amounts?.[campus.id], discount);
                      return (
                        <tr key={r.label} className={p ? '' : 'is-na'}>
                          <th scope="row">{r.label}</th>
                          {p ? (
                            <>
                              <td data-label="Monthly">{inr(p.monthly)}</td>
                              <td data-label="Quarterly">{inr(p.quarterly)}</td>
                              <td data-label="Yearly">{inr(p.yearly)}</td>
                              {discount > 0 && (
                                <td data-label={`Yearly, paid in full (−${discount}%)`} className="fee-table__save">
                                  {inr(p.yearlyDiscounted)}
                                </td>
                              )}
                            </>
                          ) : (
                            <td colSpan={discount > 0 ? 4 : 3} className="fee-table__na">
                              Not offered at this campus
                            </td>
                          )}
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          </section>
        )}
      </div>

      {/* Payment */}
      <section className="section section--tight">
        <div className="wrap fee-two-col">
          {fees.rules?.length > 0 && (
            <div>
              <p className="eyebrow">When to pay</p>
              <h2>Payment schedule</h2>
              <ul className="tick-list">
                {fees.rules.map((r) => (
                  <li key={r}>{r}</li>
                ))}
                {discount > 0 && <li>A {discount}% discount applies when the full year’s fee is paid at once.</li>}
              </ul>
            </div>
          )}
          {fees.paymentModes?.length > 0 && (
            <div>
              <p className="eyebrow">How to pay</p>
              <h2>Payment options</h2>
              <ol className="fee-modes">
                {fees.paymentModes.map((m) => (
                  <li key={m.title}>
                    <strong>{m.title}</strong>
                    <span>{m.text}</span>
                  </li>
                ))}
              </ol>
            </div>
          )}
        </div>
      </section>

      {/* Extras + separate costs */}
      {(fees.extras?.length > 0 || fees.separateCosts?.length > 0) && (
        <section className="section section--tight section--soft">
          <div className="wrap fee-two-col">
            {fees.extras?.length > 0 && (
              <div>
                <p className="eyebrow">Optional</p>
                <h2>Additional coaching</h2>
                <div className="fee-extras">
                  {fees.extras.map((x) => (
                    <div key={x.label} className="info-card">
                      <h3>{x.label}</h3>
                      {x.provider && <p>{x.provider}</p>}
                      <strong className="fee-extras__amt">{inr(toNumber(x.amount))}</strong>
                      {x.note && <small>{x.note}</small>}
                    </div>
                  ))}
                </div>
              </div>
            )}
            {fees.separateCosts?.length > 0 && (
              <div>
                <p className="eyebrow">Not included</p>
                <h2>Paid separately</h2>
                <p>The following are charged separately from the fees above:</p>
                <ul className="pill-list">
                  {fees.separateCosts.map((c) => (
                    <li key={c}>{c}</li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </section>
      )}

      {/* Conditions */}
      {(fees.conditions?.length > 0 || fees.disclaimer) && (
        <section className="section section--tight">
          <div className="wrap">
            <div className="section-head">
              <div>
                <p className="eyebrow">Terms</p>
                <h2>Refunds, withdrawal and other conditions</h2>
              </div>
            </div>
            <ul className="fee-terms">
              {(fees.conditions || []).map((c) => (
                <li key={c}>{c}</li>
              ))}
            </ul>
            {fees.disclaimer && <p className="note">{fees.disclaimer}</p>}
            <p className="fee-back">
              <Link to="/admissions" className="text-link">
                ← Back to Admissions
              </Link>
            </p>
          </div>
        </section>
      )}

      <CtaBand title="Questions about fees?" text="Our admissions office will be glad to help with fees, payment options and scholarships." />
    </>
  );
}
