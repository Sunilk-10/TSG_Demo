// Admissions content verified from tsggurukul.com (instructions-for-admission, admission-criteria, homepage).

export const ADMISSION_STEPS = [
  { title: 'Register online', text: 'Complete the online registration form and upload the required documents.' },
  { title: 'Pay the registration fee', text: 'Pay the online registration fee (₹1,000 as listed on the current website).' },
  { title: 'Note your Enquiry Number', text: 'A confirmation email carries your Enquiry Number — quote it in all future correspondence.' },
  { title: 'Interview / assessment', text: 'The school will call to schedule an interview and/or assessment test for your child.' },
  { title: 'Attend with your child', text: 'Attend the interview and/or test together at the scheduled time.' },
  { title: 'Admission decision', text: 'The school will contact you if your child is offered a place.' },
];

export const AGE_ELIGIBILITY = [
  ['Nursery', '3'],
  ['LKG', '4'],
  ['UKG', '5'],
  ['Class I', '6'],
  ['Class II', '7'],
  ['Class III', '8'],
  ['Class IV', '9'],
  ['Class V', '10'],
  ['Class VI', '11'],
  ['Class VII', '12'],
  ['Class VIII', '13'],
  ['Class IX', '14'],
  ['Class X', '15'],
  ['Class XI', '16'],
  ['Class XII', '17'],
];

export const CRITERIA = [
  {
    title: 'Merit and commitment',
    text: 'Applicants should show merit or the potential for it, a commitment to study, willingness to work hard and readiness to take part in activities and residential life.',
  },
  {
    title: 'Entrance test',
    text: 'Covers English, Mathematics, Science and Humanities, with an emphasis on reasoning, critical thinking and general aptitude rather than memorised facts.',
  },
  {
    title: 'Interview',
    text: 'Applicants introduce themselves, talk about their application and share something they are proud of or interested in.',
  },
];

export const DOCUMENTS = [
  'Aadhaar cards of the student and parents / local guardian',
  'Three recent passport-size photographs of the student and two of the parents / guardian (on photo paper)',
  'Latest school report card(s)',
  'Original Transfer Certificate',
  'Birth Certificate',
  'Caste Certificate (if applicable)',
  'U-DISE number and PEN (Permanent Education Number)',
  'Complete vaccination and immunisation record (Foundational Stage)',
];

export const FAQS = [
  {
    q: 'Which classes are open for admission?',
    a: 'For the 2027–28 session, admissions are open for Classes VI, VII, VIII, IX and XI (Science, Commerce or Humanities).',
  },
  {
    q: 'How do I apply?',
    a: 'Register online through the official registration link, upload the required documents and pay the registration fee. The school will then contact you to schedule an interview and/or assessment.',
  },
  {
    q: 'What does the entrance test cover?',
    a: 'English, Mathematics, Science and Humanities, with a focus on reasoning, critical thinking and aptitude.',
  },
  {
    q: 'Is day boarding available?',
    a: 'Yes. TSG offers both full residential boarding and day boarding. School buses serve areas within about 20 km of Bhubaneswar.',
  },
  {
    q: 'Does an offer from TSG Bhubaneswar apply to other NET schools?',
    a: 'No. An offer from TSG Gurukul Bhubaneswar does not guarantee admission to any other Nilachal Educational Trust school.',
  },
  {
    q: 'Where can I find fee details?',
    a: 'Full fee details for every class and campus — one-time fees, monthly, quarterly and yearly fees, and payment rules — are on the Fee Details page under Admissions.',
  },
];

// Admission enquiry form — email notifications (sending account is set in .env; see README › Email)
export const ENQUIRY_DEFAULTS = {
  notifyEnabled: true,
  notifyEmails: ['admissions@netgurukul.in'],
  confirmParent: true,
  confirmMessage:
    'Thank you for your interest in Times Scholars Gurukul. Our admissions team has received your enquiry and will contact you shortly. Please keep your reference number for any future correspondence.',
};

export const CLASS_OPTIONS = [
  'Class VI',
  'Class VII',
  'Class VIII',
  'Class IX',
  'Class XI – Science',
  'Class XI – Commerce',
  'Class XI – Humanities',
  'Other / not sure',
];
