import { Checkbox, Repeater, StringList, Switch, TextArea, TextInput } from './fields.jsx';
import { feePeriods, inr, toNumber } from '../data/fees.js';

const digits = (v) => String(v || '').replace(/[^\d]/g, '');

/** Amount input: digits only, shows the formatted value beside it. */
function Amount({ label, value, onChange }) {
  const n = toNumber(value);
  return (
    <div className="a-field">
      <label>
        {label}
        <input
          type="text"
          inputMode="numeric"
          placeholder="Not offered"
          value={value ?? ''}
          onChange={(e) => onChange(digits(e.target.value))}
          className="a-amount"
        />
      </label>
      <span className="a-hint">{n == null ? 'Leave empty if not offered' : inr(n)}</span>
    </div>
  );
}

export default function FeesPanel({ draft, update }) {
  const f = draft.fees;
  const set = (k) => (v) => update(['fees', k], v);
  const campuses = f.campuses || [];
  const discount = toNumber(f.yearlyDiscountPercent) || 0;

  const amountGrid = (row, setRow, labelSuffix = '') => (
    <div className="a-amount-grid">
      {campuses.map((c) => (
        <Amount
          key={c.id}
          label={`${c.name}${labelSuffix}`}
          value={row.amounts?.[c.id]}
          onChange={(v) => setRow({ ...row, amounts: { ...(row.amounts || {}), [c.id]: v } })}
        />
      ))}
    </div>
  );

  return (
    <div className="a-stack">
      <section className="a-box">
        <div className="a-row">
          <h2>Fee Details page</h2>
          <span className="a-row__actions">
            <Switch label="Page" checked={f.show !== false} onChange={set('show')} onText="PUBLISHED" offText="HIDDEN" />
          </span>
        </div>
        <p className="a-hint">
          When hidden, visitors to <a href="/admissions/fees" target="_blank" rel="noreferrer">/admissions/fees ↗</a> see “Fee details will be published soon”.
        </p>
        <div className="a-grid">
          <TextInput label="Academic year" value={f.session} onChange={set('session')} placeholder="2026–27" />
          <TextInput label="Page title" value={f.title} onChange={set('title')} />
          <TextArea label="Introduction" value={f.intro} onChange={set('intro')} rows={2} />
          <TextInput
            label="Discount for paying the full year at once (%)"
            value={f.yearlyDiscountPercent}
            onChange={(v) => update(['fees', 'yearlyDiscountPercent'], v.replace(/[^\d.]/g, ''))}
            hint="Set to 0 to remove the discount column and line."
          />
        </div>
      </section>

      <section className="a-box">
        <Repeater
          label="Campuses"
          items={campuses}
          onChange={set('campuses')}
          newItem={() => ({ id: `campus-${Date.now().toString(36)}`, name: '', show: true })}
          itemTitle={(c) => `${c.name || 'New campus'}${c.show === false ? '  · hidden' : ''}`}
          addLabel="Add campus"
          render={(c, setC) => (
            <>
              <TextInput label="Campus name" value={c.name} onChange={(v) => setC({ ...c, name: v })} />
              <div className="a-field">
                <Checkbox label="Show on the website" checked={c.show !== false} onChange={(v) => setC({ ...c, show: v })} />
              </div>
            </>
          )}
        />
        <p className="a-hint">The first visible campus is selected by default. Removing a campus also removes its amounts.</p>
      </section>

      <section className="a-box">
        <Repeater
          label="One-time fees"
          items={f.oneTime || []}
          onChange={set('oneTime')}
          newItem={() => ({ label: '', note: 'Non-refundable', amounts: {} })}
          itemTitle={(r) => r.label || 'New fee'}
          addLabel="Add one-time fee"
          render={(r, setR) => (
            <>
              <TextInput label="Fee name" value={r.label} onChange={(v) => setR({ ...r, label: v })} />
              <TextInput label="Note" value={r.note} onChange={(v) => setR({ ...r, note: v })} placeholder="Non-refundable / Refundable" />
              <div className="a-field a-field--wide">{amountGrid(r, setR)}</div>
            </>
          )}
        />
      </section>

      <section className="a-box">
        <Repeater
          label="Class-wise monthly fees"
          items={f.classFees || []}
          onChange={set('classFees')}
          newItem={() => ({ label: '', amounts: {} })}
          itemTitle={(r) => r.label || 'New class group'}
          addLabel="Add class group"
          render={(r, setR) => (
            <>
              <TextInput label="Class / class group" value={r.label} onChange={(v) => setR({ ...r, label: v })} wide />
              <div className="a-field a-field--wide">
                {amountGrid(r, setR, ' — monthly')}
                <ul className="a-preview">
                  {campuses.map((c) => {
                    const p = feePeriods(r.amounts?.[c.id], discount);
                    return (
                      <li key={c.id}>
                        <strong>{c.name}:</strong>{' '}
                        {p
                          ? `${inr(p.monthly)} / month · ${inr(p.quarterly)} / quarter · ${inr(p.yearly)} / year${p.yearlyDiscounted ? ` (${inr(p.yearlyDiscounted)} if paid in full)` : ''}`
                          : 'Not offered'}
                      </li>
                    );
                  })}
                </ul>
              </div>
            </>
          )}
        />
        <p className="a-hint">Enter the monthly fee only — quarterly (×3) and yearly (×12) are calculated automatically.</p>
      </section>

      <section className="a-box">
        <StringList label="Payment schedule & rules" value={f.rules || []} onChange={set('rules')} hint="One rule per line. The full-year discount line is added automatically." />
        <Repeater
          label="Payment options"
          items={f.paymentModes || []}
          onChange={set('paymentModes')}
          newItem={() => ({ title: '', text: '' })}
          itemTitle={(m) => m.title || 'New option'}
          addLabel="Add payment option"
          render={(m, setM) => (
            <>
              <TextInput label="Title" value={m.title} onChange={(v) => setM({ ...m, title: v })} />
              <TextArea label="Details" value={m.text} onChange={(v) => setM({ ...m, text: v })} rows={2} wide={false} />
            </>
          )}
        />
      </section>

      <section className="a-box">
        <Repeater
          label="Optional additional coaching"
          items={f.extras || []}
          onChange={set('extras')}
          newItem={() => ({ label: '', provider: '', amount: '', note: 'Optional' })}
          itemTitle={(x) => `${x.label || 'New item'}${toNumber(x.amount) != null ? ` — ${inr(toNumber(x.amount))}` : ''}`}
          addLabel="Add coaching / extra"
          render={(x, setX) => (
            <>
              <TextInput label="Name" value={x.label} onChange={(v) => setX({ ...x, label: v })} />
              <TextInput label="Provider" value={x.provider} onChange={(v) => setX({ ...x, provider: v })} />
              <Amount label="Amount (₹)" value={x.amount} onChange={(v) => setX({ ...x, amount: v })} />
              <TextInput label="Note" value={x.note} onChange={(v) => setX({ ...x, note: v })} placeholder="e.g. Optional, per year" />
            </>
          )}
        />
        <StringList label="Paid separately (not included in fees)" value={f.separateCosts || []} onChange={set('separateCosts')} />
      </section>

      <section className="a-box">
        <StringList label="Refunds, withdrawal & other conditions" value={f.conditions || []} onChange={set('conditions')} hint="One condition per line." />
        <TextArea label="Note at the bottom of the page" value={f.disclaimer} onChange={set('disclaimer')} rows={2} />
      </section>
    </div>
  );
}
