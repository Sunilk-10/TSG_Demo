// Contact page and Careers page defaults — from https://www.tsggurukul.com/contact-us and /career.
// After first run these are edited in Admin › Contact page and Admin › Careers.

export const CONTACT_DEFAULTS = {
  title: 'Contact Us',
  intro: 'We would love to hear from you. Reach the right team directly, or visit us on campus in Khandagiri, Bhubaneswar.',
  officeHours: '', // e.g. 'Monday – Saturday, 9:00 am – 5:00 pm' (not published on the old site)
  admissionPhones: ['9438782020', '7326014177', '9777033020', '8249316216', '9040090653'],
  departments: [
    { label: 'Admissions', email: 'admissions@netgurukul.in', text: 'Admission process, eligibility, entrance test and campus visits.' },
    { label: 'Careers', email: 'career@netgurukul.in', text: 'Job applications and recruitment.' },
    { label: 'General enquiries', email: 'info@netgurukul.in', text: 'Any other questions about the school.' },
  ],
  feedback: [
    { label: 'Feedback', email: 'feedbacks@netgurukul.in', text: 'Suggestions and feedback for the school.' },
    { label: 'Grievances', email: 'grievances@netgurukul.in', text: 'Concerns or complaints — handled confidentially.' },
  ],
  // Online feedback & grievance form (Contact page › #feedback). The sending account is set in .env — see README › Email.
  feedbackForm: {
    enabled: true,
    notifyEnabled: true,
    feedbackEmails: ['feedbacks@netgurukul.in'],
    grievanceEmails: ['feedbacks@netgurukul.in'],
    confirmParent: true,
    confirmMessage:
      'Thank you for writing to Times Scholars Gurukul. Your message has reached the school and will be reviewed by the concerned team. Grievances are handled confidentially, and we will contact you if we need more details. Please keep your reference number for any follow-up.',
  },
  map: { lat: '20.28525221290001', lng: '85.74595552503088', label: 'TSG Gurukul School, Bhubaneswar' },
};

export const JOB_CATEGORIES = ['Academic', 'Administration', 'Accounts & Legal', 'Student Welfare', 'Hostel & Kitchen', 'Support Staff'];

const job = (id, title, category, posts, experience, qualification, details = '') => ({
  id,
  title,
  category,
  posts,
  experience,
  qualification,
  details,
  show: true,
});

export const CAREERS_DEFAULTS = {
  hiring: true,
  title: 'Careers at TSG',
  intro:
    'Join the Times Scholars Gurukul family. We are looking for passionate educators and professionals for teaching, administration, operations, student welfare, hostel and kitchen roles.',
  closedMessage: 'There are no open positions right now. You are welcome to email your CV for future openings.',
  applyEmail: 'career@netgurukul.in',
  enquiryPhone: '9438782020',
  image: '', // photo beside the career enquiries block (falls back to the Careers banner / campus photo)
  acceptOnline: true, // show the online application form
  // Email notifications (sending account is configured in .env — see README › Email)
  notifyEnabled: true,
  notifyEmails: ['career@netgurukul.in'],
  confirmApplicant: true,
  confirmMessage:
    'Thank you for applying to Times Scholars Gurukul. Our HR team will review your application and contact you if you are shortlisted. Please keep your reference number for any future correspondence.',
  salaryNote: 'Salary: as per industry standards, negotiable.',
  locations: ['Bhubaneswar (Gothapatna / Balakati)', 'Puri (Balanga)', 'Kalahandi (Kesinga)'],
  howToApply: [
    'Apply online with your CV (PDF), or email it to the careers address mentioning the position in the subject line.',
    'Apply within 7 days of the advertisement.',
    'Shortlisted candidates will be contacted for an interview.',
    'Bring your updated CV and copies of your certificates to the interview.',
  ],
  jobs: [
    job('academic-head', 'Academic Head', 'Academic', '1', '8+ years', 'Master’s in Education (M.Ed. preferred)', '8–10 years of teaching experience, including 3+ years in academic leadership.'),
    job('academic-coordinator', 'Academic Coordinator', 'Academic', '1', '5+ years', 'Postgraduate in Education (B.Ed./M.Ed. preferred)', '5 years of teaching, including 2+ years in coordination.'),
    job('hod', 'Heads of Department', 'Academic', '10', '8+ years', 'Master’s in the subject; B.Ed. mandatory', 'English, Maths, Science, Social Science, Computer Science, Commerce, Physical Education. 8–10 years of teaching with 3–5 years in leadership.'),
    job('ntt', 'NTT (Nursery Teacher)', 'Academic', '1', '1+ year', 'NTT diploma', 'Female candidates only.'),
    job('prt', 'PRT (Primary Teacher)', 'Academic', '1', '3+ years', 'Graduate with B.Ed.', 'English, Maths, EVS and other primary subjects.'),
    job('tgt', 'TGT (Trained Graduate Teacher)', 'Academic', '1', '5+ years', 'Graduate with B.Ed.', 'Maths, Science, Social Studies, English, Hindi, Sanskrit, French.'),
    job('pgt', 'PGT (Post Graduate Teacher)', 'Academic', '1', '5+ years', 'Postgraduate with B.Ed.', 'Science, Commerce, Humanities.'),
    job('admin-head', 'Administrative Head', 'Administration', '1', '5+ years', 'Graduate / PG in Management or Administration', '5–10 years in school administration.'),
    job('operations-head', 'Operations Head', 'Administration', '1', '8+ years', 'Graduate / PG in Management', '8–10 years in operations; CBSE/ICSE/IB/IGCSE school experience is an advantage.'),
    job('manager-operations', 'Manager (Operations)', 'Administration', '1', '1+ year', 'Bachelor’s in Business Administration or Management (Master’s preferred)'),
    job('marketing-head', 'Marketing Head', 'Administration', '1', '1+ year', 'Bachelor’s in Marketing or Business (MBA preferred)', 'Experience leading marketing.'),
    job('hr', 'HR Executive', 'Administration', '1', '1+ year', 'Bachelor’s / Master’s in HR or Business Administration', 'Familiar with HR software and MS Office.'),
    job('accounts-manager', 'Accounts Manager', 'Accounts & Legal', '1', '5+ years', 'Bachelor’s / Master’s in Commerce or Accounting', 'Proficient in Tally and Excel.'),
    job('accounts-executive', 'Accounts Executive', 'Accounts & Legal', '1', '2+ years', 'Bachelor’s in Commerce or Accounting', '2–3 years of experience; Tally.'),
    job('legal-advisor', 'Legal Advisor', 'Accounts & Legal', '1', '10+ years', 'LLB (LLM preferred)', 'Knowledge of labour, education and contract law.'),
    job('welfare-officer', 'Student Welfare Officer', 'Student Welfare', '1', '1+ year', 'Degree in Social Work, Psychology, Education or related field', 'Counselling experience.'),
    job('senior-counselor', 'Senior Counsellor', 'Student Welfare', '1', '5+ years', 'Master’s in Psychology or Counselling', '5 years as a school counsellor.'),
    job('canteen-manager', 'Canteen Manager', 'Hostel & Kitchen', '1', '3+ years', 'Graduate (Hotel Management preferred)', '3–5 years in food service.'),
    job('cook', 'Cook', 'Hostel & Kitchen', '1', '1+ year', 'Experience preparing healthy meals', 'Institutional kitchen experience preferred.'),
    job('hostel-supervisor', 'Hostel Supervisor', 'Hostel & Kitchen', '1', '3+ years', 'Any graduate degree', '3–5 years in a residential school.'),
    job('hostel-warden', 'Hostel Warden', 'Hostel & Kitchen', '1', '1+ year', 'Graduate preferred', 'Warden experience desirable.'),
    job('office-attendant', 'Office Attendant', 'Support Staff', '1', '1+ year', 'Minimum 10th pass', 'Office support, cleaning and gate duty.'),
  ],
};

export const mapEmbedUrl = (map) =>
  map?.lat && map?.lng ? `https://www.google.com/maps?q=${encodeURIComponent(`${map.lat},${map.lng}`)}&z=16&output=embed` : '';
export const mapDirectionsUrl = (map) =>
  map?.lat && map?.lng ? `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(`${map.lat},${map.lng}`)}` : '';
