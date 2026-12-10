// Central school configuration.
// Every value here was verified from https://www.tsggurukul.com (Dec 2026) — see CONTENT_SOURCES.md.
// Anything not yet confirmed by the school is left empty and rendered as "Awaiting school approval".

export const SCHOOL = {
  name: 'TIMES SCHOLARS GURUKUL',
  displayName: 'Times Scholars Gurukul',
  shortName: 'TSG',
  board: 'CBSE',
  type: 'Residential & day-boarding school',
  trust: 'Nilachal Educational Trust',
  address: {
    line1: '444, Gothapatana, Malipada',
    line2: 'Khandagiri, Bhubaneswar',
    state: 'Odisha',
    pin: '751003',
    country: 'India',
  },
  phones: ['9438782020', '8249316216', '9040090653'],
  whatsapp: '919438782020',
  email: 'info@netgurukul.in',
  officialSite: 'https://www.tsggurukul.com',
  registrationUrl: 'https://www.tsggurukul.com/application',
  // Online computer-based entrance test portal: registration, login, admit card, mock tests
  cbtPortalUrl: 'https://tsggurukul.cbtexam.in/',
  // Switched on/off from Admin › Dashboard (or School info). When off, the portal link is hidden
  // and visitors see cbtClosedMessage instead.
  cbtEnabled: true,
  cbtClosedMessage:
    'Online entrance test registration is currently closed. Please check back soon or contact the admissions office for the next test dates.',
  feeDetailsUrl: 'https://www.tsggurukul.com/pages/fee-details',
  // Not published on the current website — supply a PDF in /public/media and set the path.
  prospectusUrl: '',
  admissionSession: '2027–28',
  social: [
    // Note: the current website lists two Facebook handles (tsggurukulbbsr in the page body,
    // timesgurukulbbsr in meta tags). Confirm the correct one with the school.
    { label: 'Facebook', url: 'https://www.facebook.com/tsggurukulbbsr' },
    { label: 'Instagram', url: 'https://www.instagram.com/tsggurukul' },
    { label: 'YouTube', url: 'https://www.youtube.com/@tsggurukul1215' },
    { label: 'LinkedIn', url: 'https://www.linkedin.com/in/timesgurukulbbsr' },
  ],
};

export const SITE_URL = (import.meta.env?.VITE_SITE_URL || 'https://www.tsggurukul.com').replace(/\/$/, '');

// Provisional palette — final accents to be picked from the official logo.
// Mirrors the CSS custom properties in src/styles/global.css.
export const COLOURS = {
  white: '#FFFFFF',
  ivory: '#F7F7F2',
  green: '#244B39',
  greenDeep: '#142D25',
  gold: '#B68B43',
  ink: '#26372F',
};

export const fullAddress = () => {
  const a = SCHOOL.address;
  return `${a.line1}, ${a.line2}, ${a.state} ${a.pin}, ${a.country}`;
};
