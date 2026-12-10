// Fee details — defaults taken from https://www.tsggurukul.com/pages/fee-details (Academic Year 2026–27).
// After first run these are edited in Admin › Fees. Amounts are stored as plain digits ('' = not offered).
// Quarterly = 3 × monthly and yearly = 12 × monthly, exactly as on the original page.

export const FEES_DEFAULTS = {
  show: true,
  session: '2026–27',
  title: 'Fee Details',
  intro: 'Fees for residential schooling at Times Scholars Gurukul for the 2026–27 academic year. Choose a campus to see its fees.',
  campuses: [
    { id: 'gothapatna', name: 'Bhubaneswar – Gothapatna', show: true },
    { id: 'balakati', name: 'Bhubaneswar – Balakati', show: true },
    { id: 'puri', name: 'Puri – Balanga', show: true },
  ],
  oneTime: [
    { label: 'Registration fee', note: 'Non-refundable', amounts: { gothapatna: '1000', balakati: '1000', puri: '1000' } },
    { label: 'Admission fee', note: 'Non-refundable', amounts: { gothapatna: '60000', balakati: '30000', puri: '30000' } },
    { label: 'Re-admission fee', note: 'Non-refundable', amounts: { gothapatna: '', balakati: '', puri: '15000' } },
    { label: 'Caution money', note: 'Refundable, subject to hostel clearance', amounts: { gothapatna: '6000', balakati: '5000', puri: '5000' } },
  ],
  // Monthly fee per class group and campus
  classFees: [
    { label: 'Nursery – Std II', amounts: { gothapatna: '13000', balakati: '', puri: '8000' } },
    { label: 'Std III – V', amounts: { gothapatna: '14000', balakati: '', puri: '8000' } },
    { label: 'Std VI – VIII', amounts: { gothapatna: '15000', balakati: '12000', puri: '8000' } },
    { label: 'Std IX – X', amounts: { gothapatna: '16000', balakati: '13000', puri: '8000' } },
    { label: 'Std XI – XII (CBSE)', amounts: { gothapatna: '19000', balakati: '15000', puri: '10000' } },
    { label: '+2 CHSE', amounts: { gothapatna: '13000', balakati: '10000', puri: '8000' } },
  ],
  yearlyDiscountPercent: '5',
  rules: [
    'Fees can be paid monthly, quarterly (three months’ fees — four quarters a year) or yearly.',
    'Pay on or before the 10th of each month. After that, a late fee of ₹300 per day applies. If the 10th is a bank holiday, payment on the next working day carries no late fee.',
    'Cheques are accepted without late fee up to the 7th of the month. A dishonoured cheque attracts a ₹500 penalty plus the late fee.',
    'Part payments are not accepted.',
  ],
  paymentModes: [
    { title: 'TSG Gurukul app', text: 'Pay through the TSG Gurukul app, available on the Play Store and App Store.' },
    { title: 'Online on the website', text: 'Log in with the user ID and password issued by the school.' },
    {
      title: 'Cheque or demand draft',
      text: 'In favour of “TIMES SCHOLARS’ GURUKUL”. Write the admission number, student’s name, class and phone number on the back.',
    },
    { title: 'At the school counter', text: 'Pay in cash or by QR code at the fee counter.' },
    { title: 'Bank transfer', text: 'NEFT / RTGS or payment gateway to the school account. Account details are available from the school office.' },
  ],
  conditions: [
    'Registration fee, admission fee and fees paid are non-refundable and non-transferable. Caution money is refundable after hostel clearance.',
    'Non-payment of fees may lead to loss of the seat, withholding of reports or results, or exclusion from school.',
    'To withdraw, apply for a Transfer Certificate through the parent portal, the app or the school counter. A transfer fee of ₹1,250 applies.',
  ],
  separateCosts: ['Uniform', 'Books', 'Study tour', 'Medicine', 'School events', 'Olympiads'],
  extras: [
    { label: 'JEE / NEET coaching', provider: 'Physicswallah / Kota', amount: '75000', note: 'Optional' },
    { label: 'IAS foundation coaching', provider: 'Vajirao', amount: '75000', note: 'Optional' },
  ],
  disclaimer: 'Fees are as published by the school for the 2026–27 academic year and may be revised. Please confirm with the school office before paying.',
};

/* ---------- helpers shared by the page and the admin panel ---------- */
export const toNumber = (v) => {
  const n = Number(String(v ?? '').replace(/[^\d.]/g, ''));
  return Number.isFinite(n) && String(v ?? '').trim() !== '' ? n : null;
};
export const inr = (n) => (n == null ? '—' : `₹${Math.round(n).toLocaleString('en-IN')}`);
export const feePeriods = (monthly, discountPercent) => {
  const m = toNumber(monthly);
  if (m == null) return null;
  const d = toNumber(discountPercent) || 0;
  return { monthly: m, quarterly: m * 3, yearly: m * 12, yearlyDiscounted: d > 0 ? m * 12 * (1 - d / 100) : null };
};
