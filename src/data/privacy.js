// Privacy policy page (edited in Admin › Pages › Privacy policy).
export const PRIVACY_DEFAULTS = {
  title: 'Privacy policy',
  updated: '',
  draft: true, // shows the "Draft — awaiting approval" badge until the school approves the policy
  intro:
    'This page explains how Times Scholars Gurukul uses the personal information you share through this website. Replace this draft with the school’s approved policy before launch.',
  sections: [
    {
      heading: 'Information we collect',
      text: 'When you submit the admission enquiry form we ask for the parent or guardian’s name, the student’s name, the class applied for, a contact number, an email address and an optional message.',
    },
    {
      heading: 'Job applications',
      text: 'When you apply for a job we collect your name, contact details, the position, your experience, your cover letter and your CV. These are stored securely, are seen only by the school’s recruitment staff, and are used only to assess your application.',
    },
    {
      heading: 'Feedback and grievances',
      text: 'When you send feedback or a grievance from the Contact page we collect your name, email address, an optional phone number, optional student details and your message. It is emailed only to the staff who handle feedback or grievances, kept confidential, and used only to review and respond to what you raised.',
    },
    {
      heading: 'How it is used',
      text: 'Enquiry details are stored securely, seen only by the school’s admissions staff, and used only to respond to your enquiry. If enabled, you receive a confirmation email. Details are not sold or shared for marketing.',
    },
  ],
};
