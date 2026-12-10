# Missing assets and pending integrations

## Assets needed from the school

- [ ] Official TSG logo (SVG preferred, or transparent PNG): set `MEDIA.logo`, and make a favicon from it
- [ ] Campus video tour (MP4 + optional WebM) and a poster frame: `MEDIA.heroVideo`, `MEDIA.heroPoster`
- [ ] Campus and building photographs: `campus`, `welcome`, `facilities`, `reception`
- [ ] Classroom photographs for each stage: `prePrimary` … `seniorSecondary`
- [ ] Sports, music, dance and arts photographs
- [ ] IT Club / lab / smart classroom photographs (`innovation`)
- [ ] Hostel rooms, dining hall, laundry photographs
- [ ] Gallery photographs for all 7 categories
- [ ] Final brand colours taken from the logo

## Content awaiting approval

Every item marked "Awaiting school approval" on the site, mainly:
- Exact class ranges offered at each stage (especially Pre-Primary and Primary)
- Vision statement; social-responsibility initiatives
- Subject combinations per stream; entrance exams covered; higher-studies guidance
- Whether any robotics or AI lab exists (currently **not** claimed)
- Sports facilities and coaches; music and dance performance calendars; art media
- Hospital tie-ups; transport routes and fees; visiting days and hours
- Room types, wardens, sample menu, uniform laundry policy, housekeeping routine, hostel rules
- Board results and achievements
- Prospectus PDF (`SCHOOL.prospectusUrl`)
- Approved privacy policy text
- Correct Facebook handle

## Integrations

- [ ] Enquiry form backend or email service: set `VITE_ENQUIRY_ENDPOINT`
- [ ] Production domain: `VITE_SITE_URL` (rebuild to update sitemap and robots.txt)
- [ ] Hosting SPA fallback (see README)
- [ ] Optional: analytics (with consent), Google Maps embed in footer or Admissions

## Verification status

- JSX/CSS compiled with esbuild with no errors.
- All main routes were rendered in headless Chromium (with a router shim, since packages could not be installed in the build environment): no console errors and no horizontal overflow at 320, 375, 768, 1024, 1440 and 1920px. Dropdowns, mobile menu, form validation and lightbox keyboard controls were exercised.
- **Still to do on your machine:** `npm install && npm run build` to confirm the real Vite production build.
