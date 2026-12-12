// Default site content, assembled from the data modules.
// The server copies this into server/data/content.json on first run; after that the
// admin panel edits content.json and these files are only used as a fallback
// (e.g. when the site is hosted statically without the Node server).
import { SCHOOL } from './site.js';
import { MEDIA } from './media.js';
import { SECTIONS } from './sections.js';
import { ensureClubs } from './clubs.js';
import { PRIVACY_DEFAULTS } from './privacy.js';
import { GALLERY_CATEGORIES, GALLERY_ITEMS } from './gallery.js';
import { FEES_DEFAULTS } from './fees.js';
import { CONTACT_DEFAULTS, CAREERS_DEFAULTS } from './contact.js';
import { PRIDE_DEFAULTS } from './pride.js';
import { LIFE_DEFAULTS } from './life.js';
import { SPORTS_DEFAULTS } from './sports.js';
import { CBT_POPUP_DEFAULTS } from './cbtPopup.js';
import { ADMISSION_STEPS, AGE_ELIGIBILITY, CRITERIA, DOCUMENTS, FAQS, CLASS_OPTIONS, ENQUIRY_DEFAULTS } from './admissions.js';

export const HOME_DEFAULTS = {
  heroEyebrow: 'Discover the TSG experience',
  heroTitle: 'Where Learning\nMeets Possibility', // a new line = line break
  heroLead: 'Discover an enriching educational experience that nurtures knowledge, creativity, character and confidence.',
  welcomeEyebrow: 'Welcome to Times Scholars Gurukul',
  welcomeTitle: 'Education rooted in values, open to the world',
  welcomeLead:
    'Set in Khandagiri, Bhubaneswar, TSG is a CBSE residential school where the Gurukul tradition meets modern classrooms.',
  welcomeText:
    'Run by the Nilachal Educational Trust, the school nurtures every child’s social, emotional, physical and intellectual growth — so that students leave not only well taught, but confident, independent and grounded in values.',
  stats: [
    { value: 'CBSE', label: 'Curriculum' },
    { value: '~1,000', label: 'Boarding capacity' },
    { value: '24×7', label: 'Health unit' },
  ],
  galleryTitle: 'Moments from campus',
  galleryText: 'A glimpse of everyday life at TSG — classrooms, playing fields, celebrations and the hostel community.',
};

// Leadership messages shown on the home page (edited in Admin › Leadership).
// Source: https://www.tsggurukul.com/pages/chairman-message and /pages/mandatory-enclosure
export const LEADERS_DEFAULTS = {
  eyebrow: 'From our leadership',
  title: 'Messages from our leadership',
  items: [
    {
      id: 'chairman',
      name: 'Dr. Sarada Mishra',
      designation: 'Founder & Chairman',
      photo: '', // filled automatically by the tsggurukul.com image import
      show: true,
      message:
        'Education is the strength that empowers every individual. In today’s competitive world, Times Scholars Gurukul — a unit of the Nilachal Educational Trust — is committed to providing quality education that nurtures growth and excellence.\n\nEvery new challenge brings fresh experience and helps us raise our standards higher. My vision is to create an environment where every child feels at home — a place where students discover their full potential and shape their future with confidence.\n\nOur dream is for TSG Gurukul to grow into an institution of national standing, comparable to the IITs, and to leave a lasting legacy for generations to come.',
    },
    {
      id: 'principal',
      name: 'Smt. Ranjita Mohapatra',
      designation: 'Principal (MA, B.Ed)',
      photo: '',
      show: false, // switch on in Admin › Leadership once the principal’s message is added
      message: '',
    },
  ],
};

export const DEFAULT_CONTENT = {
  version: 1,
  school: SCHOOL,
  home: HOME_DEFAULTS,
  leaders: LEADERS_DEFAULTS,
  pride: PRIDE_DEFAULTS,
  life: LIFE_DEFAULTS,
  sports: SPORTS_DEFAULTS,
  cbtPopup: CBT_POPUP_DEFAULTS,
  privacy: PRIVACY_DEFAULTS,
  fees: FEES_DEFAULTS,
  contact: CONTACT_DEFAULTS,
  careers: CAREERS_DEFAULTS,
  media: MEDIA,
  sections: ensureClubs(SECTIONS),
  gallery: { categories: GALLERY_CATEGORIES, items: GALLERY_ITEMS },
  admissions: {
    steps: ADMISSION_STEPS,
    ages: AGE_ELIGIBILITY,
    criteria: CRITERIA,
    documents: DOCUMENTS,
    faqs: FAQS,
    classOptions: CLASS_OPTIONS,
    enquiry: ENQUIRY_DEFAULTS,
  },
};

/** Fill in any top-level / nested keys missing from stored content (e.g. after an upgrade). */
export function withDefaults(stored) {
  const c = stored && typeof stored === 'object' ? stored : {};
  // Repair: a video saved into the hero *photo* slot is moved to the hero video slot.
  const poster = c.media?.heroPoster || '';
  if (/\.(mp4|webm|m4v|mov)(\?|#|$)/i.test(poster)) {
    const key = /\.webm/i.test(poster) ? 'webm' : 'mp4';
    c.media = { ...c.media, heroPoster: '', heroVideo: { ...(c.media.heroVideo || {}) } };
    if (!c.media.heroVideo[key]) c.media.heroVideo[key] = poster;
  }
  return {
    ...DEFAULT_CONTENT,
    ...c,
    school: { ...DEFAULT_CONTENT.school, ...(c.school || {}) },
    home: { ...HOME_DEFAULTS, ...(c.home || {}) },
    fees: { ...FEES_DEFAULTS, ...(c.fees || {}) },
    contact: {
      ...CONTACT_DEFAULTS,
      ...(c.contact || {}),
      map: { ...CONTACT_DEFAULTS.map, ...(c.contact?.map || {}) },
      feedbackForm: { ...CONTACT_DEFAULTS.feedbackForm, ...(c.contact?.feedbackForm || {}) },
    },
    careers: { ...CAREERS_DEFAULTS, ...(c.careers || {}) },
    pride: { ...PRIDE_DEFAULTS, ...(c.pride || {}), items: Array.isArray(c.pride?.items) ? c.pride.items : PRIDE_DEFAULTS.items },
    life: { ...LIFE_DEFAULTS, ...(c.life || {}), items: Array.isArray(c.life?.items) ? c.life.items : LIFE_DEFAULTS.items },
    sports: { ...SPORTS_DEFAULTS, ...(c.sports || {}), items: Array.isArray(c.sports?.items) ? c.sports.items : SPORTS_DEFAULTS.items },
    cbtPopup: { ...CBT_POPUP_DEFAULTS, ...(c.cbtPopup || {}) },
    privacy: { ...PRIVACY_DEFAULTS, ...(c.privacy || {}), sections: Array.isArray(c.privacy?.sections) ? c.privacy.sections : PRIVACY_DEFAULTS.sections },
    leaders: { ...LEADERS_DEFAULTS, ...(c.leaders || {}), items: Array.isArray(c.leaders?.items) ? c.leaders.items : LEADERS_DEFAULTS.items },
    media: {
      ...DEFAULT_CONTENT.media,
      ...(c.media || {}),
      heroVideo: { ...DEFAULT_CONTENT.media.heroVideo, ...(c.media?.heroVideo || {}) },
      images: { ...DEFAULT_CONTENT.media.images, ...(c.media?.images || {}) },
    },
    gallery: { ...DEFAULT_CONTENT.gallery, ...(c.gallery || {}) },
    admissions: {
      ...DEFAULT_CONTENT.admissions,
      ...(c.admissions || {}),
      enquiry: { ...ENQUIRY_DEFAULTS, ...(c.admissions?.enquiry || {}) },
    },
    sections: Array.isArray(c.sections) && c.sections.length ? ensureClubs(c.sections) : DEFAULT_CONTENT.sections,
  };
}
