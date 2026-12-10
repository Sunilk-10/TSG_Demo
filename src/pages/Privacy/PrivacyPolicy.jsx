import PageBanner from '../../components/PageBanner/PageBanner.jsx';
import Pending from '../../components/Pending/Pending.jsx';
import useSeo from '../../hooks/useSeo.js';
import { useContent } from '../../content/ContentContext.jsx';

export default function PrivacyPolicy() {
  const { school: SCHOOL } = useContent();
  useSeo({ title: 'Privacy policy', description: 'How Times Scholars Gurukul handles personal information shared through this website.' });
  return (
    <>
      <PageBanner eyebrow="Legal" title="Privacy policy" crumbs={[{ label: 'Privacy policy' }]} />
      <section className="section">
        <div className="wrap prose">
          <Pending>Draft — awaiting approval of the school’s official privacy policy</Pending>
          <p>
            This placeholder summarises how enquiry details are intended to be used. Replace it with the school’s approved
            policy (the current website publishes one at{' '}
            <a href={`${SCHOOL.officialSite}/pages/privacy-policy`} target="_blank" rel="noopener noreferrer">
              tsggurukul.com/pages/privacy-policy
            </a>
            ) before launch.
          </p>
          <h2>Information we collect</h2>
          <p>
            When you submit the admission enquiry form we ask for the parent or guardian’s name, the student’s name, the
            class applied for, a contact number, an email address and an optional message.
          </p>
          <h2>Job applications</h2>
          <p>
            When you apply for a job we collect your name, contact details, the position, your experience, your cover letter and
            your CV. These are stored securely, are seen only by the school’s recruitment staff, and are used only to assess your
            application.
          </p>
          <h2>Feedback and grievances</h2>
          <p>
            When you send feedback or a grievance from the Contact page we collect your name, email address, an optional phone
            number, optional student details and your message. It is emailed only to the staff who handle feedback or grievances,
            kept confidential, and used only to review and respond to what you raised.
          </p>
          <h2>How it is used</h2>
          <p>
            Enquiry details are stored securely, seen only by the school’s admissions staff, and used only to respond to your
            enquiry. If enabled, you receive a confirmation email. Details are not sold or shared for marketing.
          </p>
          <h2>Contact</h2>
          <p>
            Questions about your data can be sent to <a href={`mailto:${SCHOOL.email}`}>{SCHOOL.email}</a>.
          </p>
        </div>
      </section>
    </>
  );
}
