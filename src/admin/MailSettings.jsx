import { useEffect, useState } from 'react';
import { StringList, Switch, TextArea } from './fields.jsx';
import { api } from './api.js';

/**
 * Shared "Email notifications" block (used for job applications, admission enquiries and feedback).
 * The sending account lives in .env; this edits who receives alerts, the confirmation email and lets you send a test.
 */
export default function MailSettings({
  account,
  title = 'Email notifications',
  staffLabel,
  staffHint,
  staffOn,
  onStaffOn,
  recipients,
  onRecipients,
  recipientsHint,
  recipientsLabel = 'Send alerts to',
  children,
  confirmLabel,
  confirmHint,
  confirmOn,
  onConfirmOn,
  confirmMessage,
  onConfirmMessage,
  dirty,
}) {
  const [status, setStatus] = useState(null);
  const [to, setTo] = useState('');
  const [test, setTest] = useState({ state: 'idle', text: '' });

  useEffect(() => {
    api.mailStatus(account).then(setStatus).catch(() => setStatus({ configured: false }));
  }, []);
  useEffect(() => {
    if (!to && recipients?.[0]) setTo(recipients[0]);
  }, [recipients]); // eslint-disable-line react-hooks/exhaustive-deps

  const sendTest = async () => {
    setTest({ state: 'busy', text: 'Sending…' });
    try {
      await api.testMail(to, account);
      setTest({ state: 'ok', text: `Test email sent to ${to}. Check the inbox (and spam folder).` });
    } catch (e) {
      setTest({ state: 'error', text: e.message });
    }
  };

  return (
    <section className="a-box">
      <h2>{title}</h2>
      {status &&
        (status.configured ? (
          <p className="a-alert a-alert--info">
            ✔ Email sending is set up — these emails are sent from <strong>{status.fromName} &lt;{status.from}&gt;</strong> via {status.host}.
            {status.account === 'shared' && status.envKeys && (
              <>
                {' '}
                (Using the shared account — add <code>{status.envKeys.user}</code> and <code>{status.envKeys.pass}</code> to <code>.env</code> to send this form from its own mailbox.)
              </>
            )}
          </p>
        ) : (
          <div className="a-alert a-alert--warn">
            <strong>Email sending is not set up yet</strong> — submissions are still saved in the admin panel, but no emails are sent.
            <ol className="a-steps">
              <li>Sign in to the Google Workspace account that should send the emails.</li>
              <li>
                Turn on 2-Step Verification, then open{' '}
                <a href="https://myaccount.google.com/apppasswords" target="_blank" rel="noreferrer">
                  myaccount.google.com/apppasswords
                </a>{' '}
                and create an app password named “TSG website”.
              </li>
              <li>
                In the project’s <code>.env</code> file set <code>{status?.envKeys?.user || 'SMTP_USER'}=</code> that address and{' '}
                <code>{status?.envKeys?.pass || 'SMTP_PASS'}=</code> the app password.
              </li>
              <li>Restart the server once, come back here and press “Send test email”.</li>
            </ol>
          </div>
        ))}

      <div className="a-grid">
        <div className="a-field">
          <Switch label={staffLabel} checked={staffOn} onChange={onStaffOn} onText="ON" offText="OFF" />
          {staffHint && <p className="a-hint">{staffHint}</p>}
        </div>
        <div className="a-field">
          <Switch label={confirmLabel} checked={confirmOn} onChange={onConfirmOn} onText="ON" offText="OFF" />
          {confirmHint && <p className="a-hint">{confirmHint}</p>}
        </div>
      </div>
      {staffOn && <StringList label={recipientsLabel} value={recipients || []} onChange={onRecipients} hint={recipientsHint || 'One email address per line.'} />}
      {staffOn && children}
      {confirmOn && <TextArea label="Message in the confirmation email" value={confirmMessage} onChange={onConfirmMessage} rows={3} />}

      <div className="a-testmail">
        <label htmlFor={`testmail-${title}`}>Send a test email to</label>
        <div>
          <input id={`testmail-${title}`} type="email" value={to} onChange={(e) => setTo(e.target.value)} placeholder="name@example.com" />
          <button type="button" className="a-btn" onClick={sendTest} disabled={!status?.configured || test.state === 'busy' || !to}>
            {test.state === 'busy' ? 'Sending…' : 'Send test email'}
          </button>
        </div>
        {test.text && <p className={test.state === 'error' ? 'a-error' : 'a-status'}>{test.text}</p>}
        {dirty && <p className="a-hint">Remember to press “Save changes” so new recipients and settings take effect.</p>}
      </div>
    </section>
  );
}
