# Times Scholars Gurukul — Website

A premium, fully responsive, multi-page school website for **TIMES SCHOLARS GURUKUL (TSG)**, Bhubaneswar, built with **React 18 + Vite + React Router 6**.

> Status: development build. Do not deploy publicly without school approval.

## Quick start

Requires Node.js 18.17 or newer. On Windows you can simply double-click **`start-dev.bat`**.

```bash
npm install
npm run dev        # website + admin + API on http://localhost:5173 (hot reload)
npm run build      # regenerates sitemap.xml, then builds to /dist
npm start          # serve the production build + admin + API (after npm run build)
npm run dev:static # front-end only (no admin), plain Vite
```

Copy `.env.example` to `.env` to configure:

| Variable | Purpose |
| --- | --- |
| `ADMIN_PASSWORD` | Password for `/admin`. **Default is `tsg-admin-2026` — change it.** |
| `ADMIN_SECRET` | Optional fixed signing secret so admin logins survive server restarts |
| `PORT` | Server port (default 5173) |
| `AUTO_IMPORT` | `false` disables the automatic first-run image import |
| `VITE_SITE_URL` | Public domain, used for canonical/OG URLs, `sitemap.xml` and `robots.txt` |
| `VITE_ENQUIRY_ENDPOINT` | URL that accepts admission enquiries as JSON `POST`. Leave empty until a backend is approved. |

## Admin panel — `http://localhost:5173/admin`

A password-protected panel for changing the website’s images and text without touching code.

| Section | What you can do |
| --- | --- |
| Dashboard | Import photos from tsggurukul.com, see counts, restore earlier versions (automatic backups) |
| Media library | Drag-and-drop upload (JPG/PNG/WebP/GIF/AVIF, MP4/WebM, PDF), search & filter, edit alt text, copy URL, delete (warns if in use) |
| Images | Logo, hero photo, hero video and every page’s image slot |
| Home page | Hero heading/text, welcome section, at-a-glance figures, gallery intro |
| Pages | Every section overview and sub-page: titles, intros, highlights, key facts, content blocks (add / reorder / remove, mark “awaiting approval”, optional block image) |
| Gallery | Category names; add photos from the library, captions, alt text, category, order |
| Admissions | Steps, age table, criteria, documents, FAQs, enquiry-form class list |
| School info | Name, contact details, phones, links, prospectus PDF, social links |

Changes are kept as a draft until you press **Save changes**; they then go live immediately. Every save backs up the previous version (`server/data/backups/`, last 30 kept).

**Images from the current website:** on the first `npm run dev`, the server downloads 108 of the school’s own photos from www.tsggurukul.com (logo, 17 banners, page photos, the 48-photo gallery, achievers) into the media library, fills every empty image slot and builds the gallery from them. You can re-run this from the Dashboard at any time; existing files are skipped and anything you already chose is never overwritten.

**Job applications:** the Careers page has an online application form (name, email, phone, position, experience, PDF CV up to 5 MB, cover letter). Applications are stored privately in `server/applications/` — never publicly served and excluded from git — and reviewed in **Admin › Job applications** (status, internal notes, CV download, CSV export, delete). The form is rate-limited (5 per 30 minutes per connection) and has spam protection. No email notification is sent; check the admin badge or dashboard for new applications.

**Email for job applications (Google Workspace):** when someone applies, the server can email HR (details + CV attached; replying goes to the applicant) and send the applicant a confirmation with their reference number. Recipients, on/off switches, the confirmation message and a **Send test email** button are in **Admin › Careers › Email notifications**. The sending account is set in `.env` (kept off the website on purpose):

1. Sign in to the sending account (e.g. career@netgurukul.in) and turn on **2-Step Verification**.
2. Create an **App Password** at https://myaccount.google.com/apppasswords (name it “TSG website”).
3. In `.env`, give each form its own mailbox (`SMTP_HOST=smtp.gmail.com`, `SMTP_PORT=465` are the defaults):
   - Job applications: `SMTP_CAREERS_USER=career@netgurukul.in`, `SMTP_CAREERS_PASS=<app password>`
   - Admission enquiries: `SMTP_ADMISSIONS_USER=admissions@netgurukul.in`, `SMTP_ADMISSIONS_PASS=<app password>`
   - Feedback & grievances (and admin test emails): `SMTP_FEEDBACK_USER=feedbacks@netgurukul.in`, `SMTP_FEEDBACK_PASS=<app password>`

   A form whose own pair is blank falls back to the shared `SMTP_USER` / `SMTP_PASS`. Each form's email box in the admin panel shows which mailbox it sends from. Optionally set `PUBLIC_URL` to the live site address for the “Open in admin panel” link.
4. Restart the server and press **Send test email** in the admin panel.

If email isn’t set up or a send fails, the application is still saved; each application shows its email status in **Job applications**, with a button to retry. No extra npm packages are needed — the mailer is built in (`server/mailer.mjs`). Other providers work too: set `SMTP_HOST` / `SMTP_PORT` (465 = SSL, 587 = STARTTLS).

**Admission enquiries:** the enquiry form on the Admissions page saves each enquiry privately (`server/enquiries/`, excluded from git) and — with email set up — alerts the admissions office (reply goes to the parent) and sends the parent a confirmation with a reference number. Recipients, switches and the confirmation message are in **Admin › Admissions**; enquiries are managed in **Admin › Admission enquiries** (status, notes, call/email, retry email, CSV export, delete). Same `.env` email settings as job applications.

**Feedback & grievances:** the form in the *Feedback & grievances* section of the Contact page (`/contact#feedback`) lets parents send feedback or a grievance. Each message is saved privately (`server/feedback/`, excluded from git) and — with email set up — emailed to the feedback inbox or the grievance inbox depending on the type chosen (reply goes to the parent), and the parent gets a confirmation with a copy of their message and a reference number. The on/off switch, both recipient lists and the confirmation message are in **Admin › Contact page**; messages are managed in **Admin › Feedback & grievances** (status, notes, reply, retry email, CSV export, delete). Same `.env` email settings as above.

**Where data lives**

```
server/data/content.json   all site text + which image goes where
server/data/media.json     media library index
server/data/backups/       automatic backups
server/uploads/            the image / video / PDF files (served at /uploads/...)
server/applications/       job applications + CVs (private, back up securely)
```

Back up `server/data` and `server/uploads` together. If the site is ever hosted as static files only (no Node server), it falls back to the built-in defaults in `src/data/` and the admin panel is unavailable.

**Security notes:** admin API requests need a signed token (12-hour sessions, kept in the browser tab only); login is rate-limited; uploads are checked by file signature (SVG/HTML are rejected); `/admin` is excluded from search engines. Use HTTPS in production.

## Pages and routes

Every main section and subsection has its own route, generated from `src/data/sections.js`.

| Section | Routes |
| --- | --- |
| Home | `/` |
| Why TSG + | `/why-tsg`, `/why-tsg/why-us`, `/why-tsg/our-learning-pedagogy`, `/why-tsg/our-values` |
| Academics | `/academics`, `/academics/pre-primary`, `/primary-school`, `/preparatory-school`, `/secondary-school`, `/senior-secondary-school` |
| Co-Academics | `/co-academics`, `/co-academics/sports`, `/music`, `/dance`, `/arts`, `/innovation-ai-labs` |
| Facilities | `/facilities`, `/facilities/medical-care`, `/remedial-coaching`, `/transportation`, `/parental-visit` |
| Hostel & Cuisine | `/hostel-cuisine`, `/hostel-cuisine/boarding-options`, `/health-food`, `/laundry`, `/housekeeping` |
| Gallery | `/gallery`, `/gallery?category=sports` (etc.) |
| Admissions | `/admissions` (process, eligibility, criteria, documents, apply, FAQs, enquiry form) |
| Other | `/privacy-policy`, custom 404 for anything else |

## Project structure

```
public/                 favicon, robots.txt, sitemap.xml, media/ (drop approved assets here)
scripts/                generate-sitemap.mjs (runs before every build)
src/
├── components/         Header, Navigation, HeroVideo, PageBanner, Breadcrumb, Gallery,
│                       AdmissionForm, Footer, MediaFrame, CtaBand, Cards, Logo, Pending, Layout
├── admin/              admin panel (AdminApp, panels, media library, form fields, api client)
├── content/            ContentContext — loads live content from /api/content
├── data/               default content: site.js · sections.js · media.js · gallery.js
│                       admissions.js · defaults.js (assembles them)
├── hooks/              useSeo (titles, meta, OG, canonical) · useMediaQuery
├── pages/              Home · Section (overview + subpage templates) · Gallery · Admissions
│                       NotFound · Privacy
├── styles/global.css   design tokens + all component styles
├── App.jsx             routes
└── main.jsx
```

Section pages share two templates (`SectionOverview`, `SubPage`) driven by data, so adding or editing a page is a data change, not a code change.

## How to update content and media

- **Text:** edit `src/data/sections.js`. Blocks with `pending: true` show an "Awaiting school approval" badge; remove the flag once the school confirms the text.
- **Logo:** place the official file in `public/media/logo/` and set `MEDIA.logo` in `src/data/media.js`. The logo is never generated or redesigned.
- **Hero video:** add `campus-tour.mp4` (and ideally `.webm`) to `public/media/video/`, set `MEDIA.heroVideo` and a poster image in `MEDIA.heroPoster`. The video autoplays muted and looped, has play/pause and mute controls, and does not autoplay under reduced-motion or data-saver settings.
- **Photos:** add to `public/media/images/` and set the matching key in `MEDIA.images`. Until then, labelled placeholders are shown (no stock or other-school images).
- **Gallery:** add entries to `GALLERY_ITEMS` in `src/data/gallery.js`.
- **Colours:** update the CSS variables at the top of `src/styles/global.css` (and `COLOURS` in `site.js`) once accents are picked from the logo.

Recommended image prep: WebP, 1600px wide for banners and 900px for cards, under 300 KB each. Video: H.264 MP4, 1080p, under 15 MB, about 30–60 s.

## Admission enquiry form

The form validates required fields, email format and Indian mobile numbers (10 digits starting 6–9, optional `+91`/`0`), and requires privacy consent. **It does not simulate success.** Without `VITE_ENQUIRY_ENDPOINT`, it says plainly that nothing was sent and offers phone and online-registration links instead.

## Database (PostgreSQL)

With `DATABASE_URL` in `.env`, the site stores its data in PostgreSQL; without it, it uses the JSON files in `server/` as before.

```
DATABASE_URL=postgres://tsg_app:<password>@localhost:5432/tsg
```

- **Set-up:** create the database and user as in *TSG PostgreSQL Setup Guide.pdf*, run `npm install` (includes the `pg` connector), add the line above and restart. The tables are created automatically.
- **Tables** (one column per field; see `server/db.mjs` for the full list):

  | Table | Holds |
  |---|---|
  | `tsg_applications` | Job applications (name, email, phone, position, experience years/months, cover letter, CV file, status, notes, email status…) |
  | `tsg_enquiries` | Admission enquiries (parent, student, class, phone, email, message, status, notes, follow-up date, email status…) |
  | `tsg_enquiry_status_history` | One row per status change of an enquiry |
  | `tsg_feedback` | Feedback & grievances (type, sender, relation, student, subject, message, status, notes, email status…) |
  | `tsg_media` | Media library (name, alt text, type, size, file, URL, source, group) |
  | `tsg_career_settings` | Careers page settings (hiring on/off, title, intro, closed message, salary note, locations, how to apply, emails, confirmation message) |
  | `tsg_career_jobs` | Job openings on the Careers page, in page order (title, category, posts, experience, qualification, details, shown on site) |
  | `tsg_reminder_settings`, `tsg_reminder_slot_runs` | Follow-up reminder settings and last runs |
  | `tsg_documents` | The rest of the site's page content — one nested document edited as a whole in the admin panel |
  | `tsg_content_backups` | Copy of the page content before each save (last 30) |
  | `tsg_meta` | Internal bookkeeping (schema version, one-time import) |

  Each record table has an `extra` column for any field without its own column; it is normally empty.
- **Existing data:** on the first start with a database, the content, content backups, media library, job applications, admission enquiries, feedback and reminder settings are copied from the JSON files into the database (once; the startup message lists what was copied). The JSON files are left untouched as a backup and are no longer updated.
- **Still files:** uploaded images/videos (`server/uploads/`) and CV PDFs (`server/applications/cv-*.pdf`) stay on disk, so the live server needs those two folders kept between deploys.
- **Live server:** point `DATABASE_URL` at the live database. Hosted databases connect over TLS automatically; if the provider's connection string includes its own `sslmode=` setting, that is used instead. To move data, use `pg_dump` / `pg_restore`.
- **Problems:** if the database can't be reached or the password is wrong, the server stops at start-up with a message saying what to fix.

## Deployment notes

**Going live on the VPS (Hostinger KVM 2, with PostgreSQL on the same server): see [`DEPLOY.md`](DEPLOY.md).** The `deploy/` folder has the one-time setup script, nginx and service files, backups and the update command.

For the admin panel to work in production, host on a server that can run Node (a VPS, Render, Railway, etc.): `npm install && npm run build && npm start`, with a persistent disk for `server/uploads` and `server/applications` (and for `server/data`, `server/enquiries` and `server/feedback` too if you are not using PostgreSQL). The Node server already handles client-side routes.

Static-only hosting (Netlify/Vercel static) also works for the public pages — `public/_redirects` is included — but without the admin panel or live edits.

## Accessibility and responsiveness

- Skip link, semantic landmarks, breadcrumb `nav`, `aria-current`, and labelled controls.
- Dropdowns work with mouse hover, touch/click and keyboard (Enter/Space toggles, Arrow keys move, Escape closes).
- Lightbox: Arrow keys navigate, Escape closes, focus is trapped and returned afterwards.
- Gold text uses the AA-compliant `--gold-text` on light backgrounds; touch targets are at least 44px.
- Checked at 320, 375, 768, 1024, 1440 and 1920px with no horizontal overflow.

See `CONTENT_SOURCES.md` for where each piece of content came from, and `MISSING_ASSETS.md` for outstanding items.
