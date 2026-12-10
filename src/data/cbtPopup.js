// Home page pop-up for the TSG Admission cum Scholarship Test (TSGST).
// Edited in Admin › Dashboard (or School info) › "Online Entrance Test (CBT)" › Home page pop-up.
// It only appears while the CBT is OPEN and a portal URL is set; clicking a banner opens that portal.
export const CBT_POPUP_DEFAULTS = {
  enabled: true,
  landscape: '/promo/tsgst-landscape.jpg', // wide banner — shown on computers and tablets
  portrait: '/promo/tsgst-portrait.jpg', // tall banner — shown on all screens (the only one on phones)
  alt: 'TSG Admission cum Scholarship Test (TSGST) — scholarships up to 100% on tuition fee. Admissions for Classes VI, VII, VIII, IX and XI. Register now.',
  frequency: 'session', // 'session' = once per visit (until the browser tab is closed) · 'always' = every time the home page opens
  delay: 1, // seconds after the page (and opening animation) has finished
  size: 60, // % of the largest size that fits the screen (40 = small … 100 = largest)
};
