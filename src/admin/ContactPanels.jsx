import { Checkbox, ImageField, Repeater, StringList, Switch, TextArea, TextInput } from './fields.jsx';
import MailSettings from './MailSettings.jsx';
import { JOB_CATEGORIES, mapEmbedUrl } from '../data/contact.js';

export function ContactPanel({ draft, update, dirty, newFeedback = 0, openTab }) {
  const c = draft.contact;
  const set = (k) => (v) => update(['contact', k], v);
  const fb = c.feedbackForm || {};
  const setFb = (k) => (v) => update(['contact', 'feedbackForm', k], v);
  const embed = mapEmbedUrl(c.map);
  return (
    <div className="a-stack">
      {newFeedback > 0 && (
        <p className="a-alert a-alert--info">
          <strong>{newFeedback} new feedback / grievance message{newFeedback > 1 ? 's' : ''}</strong> waiting.{' '}
          <button type="button" className="a-link" onClick={() => openTab?.('feedback')}>
            Open feedback &amp; grievances →
          </button>
        </p>
      )}
      <section className="a-box">
        <h2>Contact page</h2>
        <p className="a-hint">
          Address, main phone numbers, email, WhatsApp and social links come from <strong>School info</strong>. View the page:{' '}
          <a href="/contact" target="_blank" rel="noreferrer">/contact ↗</a>
        </p>
        <div className="a-grid">
          <TextInput label="Page title" value={c.title} onChange={set('title')} />
          <TextInput label="Office hours (optional)" value={c.officeHours} onChange={set('officeHours')} placeholder="Monday – Saturday, 9:00 am – 5:00 pm" />
          <TextArea label="Introduction" value={c.intro} onChange={set('intro')} rows={2} />
        </div>
        <StringList label="Admission phone numbers" value={c.admissionPhones || []} onChange={set('admissionPhones')} hint="One number per line, without +91. Shown on the Admissions card." />
      </section>

      <section className="a-box">
        <Repeater
          label="Departments"
          items={c.departments || []}
          onChange={set('departments')}
          newItem={() => ({ label: '', email: '', text: '' })}
          itemTitle={(d) => `${d.label || 'New department'}${d.email ? ` — ${d.email}` : ''}`}
          addLabel="Add department"
          render={(d, setD) => (
            <>
              <TextInput label="Name" value={d.label} onChange={(v) => setD({ ...d, label: v })} />
              <TextInput label="Email" value={d.email} onChange={(v) => setD({ ...d, email: v })} type="email" />
              <TextArea label="Short description" value={d.text} onChange={(v) => setD({ ...d, text: v })} rows={2} />
            </>
          )}
        />
        <p className="a-hint">A department named “Admissions” also shows the admission phone numbers and a link to the enquiry form; “Careers” links to the Careers page.</p>
      </section>

      <section className="a-box">
        <h2>Feedback &amp; grievance form</h2>
        <Switch label="Show the online form on the Contact page" checked={fb.enabled !== false} onChange={setFb('enabled')} onText="ON" offText="OFF" />
        <p className="a-hint">
          Parents choose <strong>Feedback</strong> or <strong>Grievance</strong>, fill in their details and message, and it is emailed to the addresses below. Every message is also saved under{' '}
          <button type="button" className="a-link" onClick={() => openTab?.('feedback')}>Feedback &amp; grievances</button>. When OFF, only the email addresses are shown.{' '}
          <a href="/contact#feedback" target="_blank" rel="noreferrer">View the form ↗</a>
        </p>
      </section>

      {fb.enabled !== false && (
        <MailSettings
          account="feedback"
          title="Feedback & grievance form — email notifications"
          staffLabel="Email the school about new messages"
          staffHint="Sends the parent’s details and message. Replying goes straight to the parent."
          staffOn={fb.notifyEnabled !== false}
          onStaffOn={setFb('notifyEnabled')}
          recipients={fb.feedbackEmails}
          onRecipients={setFb('feedbackEmails')}
          recipientsLabel="Feedback goes to"
          recipientsHint="One email address per line — e.g. feedbacks@netgurukul.in."
          confirmLabel="Confirmation email to the parent"
          confirmHint="Includes a copy of their message and a reference number."
          confirmOn={fb.confirmParent !== false}
          onConfirmOn={setFb('confirmParent')}
          confirmMessage={fb.confirmMessage}
          onConfirmMessage={setFb('confirmMessage')}
          dirty={dirty}
        >
          <StringList
            label="Grievances go to"
            value={fb.grievanceEmails || []}
            onChange={setFb('grievanceEmails')}
            hint="One email address per line — e.g. grievances@netgurukul.in. Keep this list small: grievances can be sensitive. The first address is the reply address in the parent’s confirmation."
          />
        </MailSettings>
      )}

      <section className="a-box">
        <Repeater
          label="Feedback & grievance contacts (shown beside the form)"
          items={c.feedback || []}
          onChange={set('feedback')}
          newItem={() => ({ label: '', email: '', text: '' })}
          itemTitle={(d) => `${d.label || 'New item'}${d.email ? ` — ${d.email}` : ''}`}
          addLabel="Add contact"
          render={(d, setD) => (
            <>
              <TextInput label="Name" value={d.label} onChange={(v) => setD({ ...d, label: v })} />
              <TextInput label="Email" value={d.email} onChange={(v) => setD({ ...d, email: v })} type="email" />
              <TextArea label="Short description" value={d.text} onChange={(v) => setD({ ...d, text: v })} rows={2} />
            </>
          )}
        />
      </section>

      <section className="a-box">
        <h2>Map</h2>
        <div className="a-grid a-grid--3">
          <TextInput label="Latitude" value={c.map?.lat} onChange={(v) => update(['contact', 'map', 'lat'], v.trim())} />
          <TextInput label="Longitude" value={c.map?.lng} onChange={(v) => update(['contact', 'map', 'lng'], v.trim())} />
          <TextInput label="Map label" value={c.map?.label} onChange={(v) => update(['contact', 'map', 'label'], v)} />
        </div>
        <p className="a-hint">Tip: in Google Maps, right-click the school’s location and click the numbers at the top of the menu to copy them. Clear both to hide the map.</p>
        {embed && (
          <div className="a-map-preview">
            <iframe title="Map preview" src={embed} loading="lazy" />
          </div>
        )}
      </section>
    </div>
  );
}

export function CareersPanel({ draft, update, media, onMediaChange, newApplications = 0, dirty }) {
  const c = draft.careers;
  const set = (k) => (v) => update(['careers', k], v);
  const jobs = c.jobs || [];
  const visible = jobs.filter((j) => j.show !== false).length;
  return (
    <div className="a-stack">
      <section className={`a-box a-cbt ${c.hiring !== false ? 'is-on' : 'is-off'}`}>
        <div className="a-row">
          <h2>Careers page</h2>
          <span className="a-row__actions">
            <Switch label="Hiring" checked={c.hiring !== false} onChange={set('hiring')} onText="OPEN" offText="CLOSED" />
          </span>
        </div>
        <p className="a-hint">
          {c.hiring !== false
            ? `${visible} of ${jobs.length} positions are shown on the website.`
            : 'Job listings are hidden. Visitors see the message below and can email a CV for future openings.'}{' '}
          <a href="/careers" target="_blank" rel="noreferrer">View page ↗</a>
        </p>
        <div className="a-grid">
          <TextInput label="Page title" value={c.title} onChange={set('title')} />
          <TextInput label="Careers email (shown on the page)" value={c.applyEmail} onChange={set('applyEmail')} type="email" />
          <TextInput label="HR phone (without +91)" value={c.enquiryPhone} onChange={set('enquiryPhone')} />
          <TextArea label="Introduction" value={c.intro} onChange={set('intro')} rows={2} />
          <TextInput label="Salary note" value={c.salaryNote} onChange={set('salaryNote')} wide />
          <TextArea label="Message when not hiring" value={c.closedMessage} onChange={set('closedMessage')} rows={2} />
        </div>
        <div className="a-grid" style={{ marginTop: '1rem' }}>
          <ImageField label="Photo beside “Career enquiries”" value={c.image} onChange={set('image')} media={media} onMediaChange={onMediaChange} hint="Leave empty to use the Careers banner photo." />
          <div className="a-field">
            <Switch label="Online application form" checked={c.acceptOnline !== false} onChange={set('acceptOnline')} onText="ON" offText="OFF" />
            <p className="a-hint">
              {c.acceptOnline !== false
                ? `Applicants upload their CV on the website. ${newApplications ? `${newApplications} new application(s) waiting — see “Job applications”.` : 'Review them under “Job applications”.'}`
                : 'Form hidden — positions show an “Apply by email” button instead.'}
            </p>
          </div>
        </div>
        <StringList label="How to apply (steps)" value={c.howToApply || []} onChange={set('howToApply')} />
        <StringList label="Posting locations" value={c.locations || []} onChange={set('locations')} />
      </section>

      <MailSettings
        account="careers"
        title="Email notifications — job applications"
        staffLabel="Alert HR about new applications"
        staffHint="Sends the applicant’s details with the CV attached. Replying goes straight to the applicant."
        staffOn={c.notifyEnabled !== false}
        onStaffOn={set('notifyEnabled')}
        recipients={c.notifyEmails}
        onRecipients={set('notifyEmails')}
        recipientsHint="One email address per line — e.g. career@netgurukul.in, principal’s address."
        confirmLabel="Confirmation email to applicant"
        confirmHint="Includes the position and reference number. Replies go to the careers email."
        confirmOn={c.confirmApplicant !== false}
        onConfirmOn={set('confirmApplicant')}
        confirmMessage={c.confirmMessage}
        onConfirmMessage={set('confirmMessage')}
        dirty={dirty}
      />

      <section className="a-box">
        <Repeater
          label={`Positions (${jobs.length})`}
          items={jobs}
          onChange={set('jobs')}
          newItem={() => ({ id: `job-${Date.now().toString(36)}`, title: '', category: JOB_CATEGORIES[0], posts: '1', experience: '', qualification: '', details: '', show: true })}
          itemTitle={(j) => `${j.title || 'New position'}${j.category ? ` · ${j.category}` : ''}${j.show === false ? '  · hidden' : ''}`}
          addLabel="Add position"
          render={(j, setJ) => (
            <>
              <TextInput label="Job title" value={j.title} onChange={(v) => setJ({ ...j, title: v })} />
              <div className="a-field">
                <label>
                  Department
                  <select value={j.category} onChange={(e) => setJ({ ...j, category: e.target.value })}>
                    {[...new Set([...JOB_CATEGORIES, j.category].filter(Boolean))].map((o) => (
                      <option key={o} value={o}>
                        {o}
                      </option>
                    ))}
                  </select>
                </label>
              </div>
              <TextInput label="Number of positions" value={j.posts} onChange={(v) => setJ({ ...j, posts: v.replace(/[^\d]/g, '') })} />
              <TextInput label="Experience" value={j.experience} onChange={(v) => setJ({ ...j, experience: v })} placeholder="e.g. 5+ years" />
              <TextInput label="Qualification" value={j.qualification} onChange={(v) => setJ({ ...j, qualification: v })} wide />
              <TextArea label="Details (subjects, requirements)" value={j.details} onChange={(v) => setJ({ ...j, details: v })} rows={2} />
              <div className="a-field">
                <Checkbox label="Show on the website" checked={j.show !== false} onChange={(v) => setJ({ ...j, show: v })} />
              </div>
            </>
          )}
        />
        <p className="a-hint">Untick “Show on the website” to hide a filled position without deleting it.</p>
      </section>
    </div>
  );
}
