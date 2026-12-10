// Media registry. Drop approved files into /public/media/ and set the paths here.
// An empty string renders an elegant labelled placeholder — no stock or third-party photos are used.
//
// Example: heroVideo: { mp4: '/media/video/campus-tour.mp4', webm: '/media/video/campus-tour.webm' }
//          images.campus: '/media/images/campus-main.webp'

export const MEDIA = {
  logo: '', // e.g. '/media/logo/tsg-logo.svg'  (official logo only — do not redesign)
  heroVideo: { mp4: '', webm: '' },
  heroPoster: '', // approved campus photograph used as video poster / fallback
  images: {
    campus: '',
    welcome: '',
    reception: '',
    // Why TSG
    whyUs: '',
    pedagogy: '',
    values: '',
    // Academics
    academics: '',
    prePrimary: '',
    primary: '',
    preparatory: '',
    secondary: '',
    seniorSecondary: '',
    // Co-Academics
    coAcademics: '',
    sports: '',
    music: '',
    dance: '',
    arts: '',
    innovation: '',
    // Facilities
    facilities: '',
    medical: '',
    remedial: '',
    transport: '',
    parentalVisit: '',
    // Hostel & Cuisine
    hostel: '',
    boarding: '',
    food: '',
    laundry: '',
    housekeeping: '',
    // Misc
    gallery: '',
    admissions: '',
    fees: '',
    contact: '',
    careers: '',
  },
};

export const img = (key) => MEDIA.images[key] || '';
