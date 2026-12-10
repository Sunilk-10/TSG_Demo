// Downloads the school's own photographs from the existing website (www.tsggurukul.com)
// into the media library, then fills any EMPTY image slots and the gallery with them.
// Runs automatically the first time the server starts, and on demand from /admin.
// Already-downloaded files are skipped, so re-running only retries failures.
import * as store from './store.mjs';

const BASE = process.env.TSG_IMPORT_BASE || 'https://www.tsggurukul.com'; // override only for testing
const PM = `${BASE}/storage/page_media`;
const PG = `${BASE}/storage/photo_gallery`;

// slot: key in content.media.images (or 'logo' / 'heroPoster'); gallery: [categoryId, caption]
const MANIFEST = [
  { url: `${BASE}/frontend/images/logo.png`, name: 'TSG logo', group: 'Logo', slot: 'logo', alt: 'Times Scholars Gurukul logo' },
  { url: `${BASE}/frontend/images/banner/banner.jpg`, name: 'Hero banner', group: 'Banners', slot: 'heroPoster' },
  ...[2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17].map((n) => ({
    url: `${BASE}/frontend/images/banner/banner_${n}.jpg`,
    name: `Banner ${n}`,
    group: 'Banners',
    slot: { 2: 'campus', 3: 'coAcademics', 4: 'housekeeping', 5: 'gallery', 6: 'contact', 7: 'careers' }[n],
  })),
  { url: `${BASE}/frontend/images/welcome-img.png`, name: 'Welcome image', group: 'Home', slot: 'welcome' },

  // One photograph per section page on the old site
  { url: `${PM}/7e72d28b-f8a2-4397-92b3-78aed965f4b6.jpg`, name: 'Profile', group: 'Pages', slot: 'whyUs' },
  { url: `${PM}/6e322cfe-ea92-40da-b34d-60226a1c2daf.jpg`, name: 'Academic classroom', group: 'Pages', slot: 'pedagogy' },
  { url: `${PM}/84f826b8-94b9-411e-8dd7-8e46eb2f1862.jpg`, name: 'Mission', group: 'Pages', slot: 'values' },
  { url: `${PM}/2d657a40-6a5f-487a-84be-b185e48a661e.jpg`, name: 'Smart classrooms', group: 'Pages', slot: 'academics' },
  { url: `${PM}/c851ea95-2f04-4a02-bb41-30b887d28574.jpg`, name: 'Entrance coaching', group: 'Pages', slot: 'seniorSecondary' },
  { url: `${PM}/2ef836f1-372f-4a8a-9b83-e896d8fbc41e.jpg`, name: 'Sports', group: 'Pages', slot: 'sports' },
  { url: `${PM}/229d31e8-3f53-4e68-824d-ac86ce62411e.jpg`, name: 'Fine arts & music', group: 'Pages', slot: 'music' },
  { url: `${PM}/cc59601c-ba6a-4cbd-8d4b-ed0eca476101.jpg`, name: 'Cultural practice', group: 'Pages', slot: 'dance' },
  { url: `${PM}/e7d976a8-c7b8-47fe-830f-cf078a68b5cc.jpg`, name: 'IT Club', group: 'Pages', slot: 'innovation' },
  { url: `${PM}/fde43051-671e-42b3-bc81-83d3f374dcd4.jpg`, name: 'Laboratory', group: 'Pages' },
  { url: `${PM}/38f9f111-02f8-417c-9a8d-88a93855ad47.jpg`, name: 'Library', group: 'Pages' },
  { url: `${PM}/7e72786a-9968-4ef9-b7ea-3cb3e9925fa2.jpg`, name: 'Martial arts', group: 'Pages' },
  { url: `${PM}/dd3ab927-8709-4b4e-94f2-87de0d19d466.jpg`, name: 'Social responsibility', group: 'Pages' },
  { url: `${PM}/572fcf54-0248-4018-9850-42c6c5c2339a.jpg`, name: 'Infrastructure', group: 'Pages', slot: 'facilities' },
  { url: `${PM}/58354e40-d0cd-420c-88b5-320972595276.jpg`, name: 'Medical care', group: 'Pages', slot: 'medical' },
  { url: `${PM}/62fc8fff-dd1a-4dc1-a063-8edb564e10f5.jpg`, name: 'Remedial coaching', group: 'Pages', slot: 'remedial' },
  { url: `${PM}/bf912baa-7274-4c15-bd76-b4734f88c7d1.jpg`, name: 'Transportation', group: 'Pages', slot: 'transport' },
  { url: `${BASE}/frontend/images/otherimages/037-300x225.jpg`, name: 'School bus 1', group: 'Pages' },
  { url: `${BASE}/frontend/images/otherimages/088-300x225.jpg`, name: 'School bus 2', group: 'Pages' },
  { url: `${PM}/27d21cc2-76c6-45ea-86de-dced92afe74b.jpg`, name: 'Parental visit', group: 'Pages', slot: 'parentalVisit' },
  { url: `${PM}/a3963475-7817-4003-ac31-97c3cc8fce9a.jpg`, name: 'Hostel & cuisine', group: 'Pages', slot: 'hostel', gallery: ['hostel', 'Hostel & dining'] },
  { url: `${PM}/065f0ed9-433f-4cf0-a8f1-386ed4c2c7c0.jpg`, name: 'Boarding', group: 'Pages', slot: 'boarding', gallery: ['hostel', 'Boarding'] },
  { url: `${PM}/179e586b-3dfd-4d18-b187-ae914632a161.jpg`, name: 'Health & food', group: 'Pages', slot: 'food', gallery: ['hostel', 'Dining'] },
  { url: `${PM}/f350abcd-75ce-4636-b99d-536b6cb60e7a.jpg`, name: 'Laundry', group: 'Pages', slot: 'laundry', gallery: ['hostel', 'Laundry'] },
  { url: `${PM}/0ad0d4d2-abe8-4267-a755-bda26c449b2e.jpg`, name: 'Admission', group: 'Pages', slot: 'admissions' },
  { url: `${BASE}/public/storage/career/TSG_Hiring_01-12-2025.png`, name: 'Hiring poster (Dec 2025)', group: 'Careers' },
  { url: `${PM}/0f2ac73f-8434-40ad-b698-a7c6b765cbe5.webp`, name: 'Fee details banner', group: 'Pages', slot: 'fees' },
  { url: `${PM}/0bfabdb0-19b1-4a80-841f-246d0277eec6.jpg`, name: 'Chairman Dr. Sarada Mishra', group: 'Leadership', leader: 'chairman', alt: 'Dr. Sarada Mishra, Founder & Chairman' },

  // Photo gallery albums
  ...[
    ['Science exhibition', 'academic', [2, 106, 105, 3]],
    ['Smart classroom', 'academic', [103, 69, 70, 73]],
    ['Gym', 'sports', [91, 41, 95, 100]],
    ['Students', 'student-life', [4, 11, 28, 24, 21, 44, 53, 60, 77, 79, 90]],
    ['Games', 'sports', [34, 32, 36, 43]],
    ['Campus', 'campus', [51, 88, 87, 83, 84, 58, 46]],
    ['Cultural programme', 'cultural', [16, 19, 67, 66, 78, 63]],
  ].flatMap(([album, cat, nums]) =>
    nums.map((n, i) => ({
      url: `${PG}/TSG (${n}).jpg`,
      name: `${album} ${i + 1}`,
      group: `Gallery – ${album}`,
      gallery: [cat, album],
    })),
  ),
  ...['kabaddi', 'kabaddi-1', 'kabaddi-2', 'kabaddi-3', 'kabaddi-4', 'kabaddi-5', 'kabaddi-6', 'kabaddi-7'].map((f, i) => ({
    url: `${PG}/${f}.jpg`,
    name: `Kabaddi champions ${i + 1}`,
    group: 'Gallery – Kabaddi champions',
    gallery: ['sports', 'Kabaddi champions'],
  })),

  // Achievers (library only)
  ...Array.from({ length: 16 }, (_, i) => ({
    url: `${BASE}/frontend/images/achivers/achiever_${i + 1}.jpg`,
    name: `Achiever ${i + 1}`,
    group: 'Achievers',
  })),
];

// Use gallery photos for stage slots that have no dedicated page image
const EXTRA_SLOTS = {
  prePrimary: `${PG}/TSG (4).jpg`,
  primary: `${PG}/TSG (11).jpg`,
  preparatory: `${PG}/TSG (103).jpg`,
  secondary: `${PG}/TSG (2).jpg`,
  arts: `${PG}/TSG (16).jpg`,
  reception: `${PM}/0ad0d4d2-abe8-4267-a755-bda26c449b2e.jpg`,
};

// Bump when MANIFEST gains entries so existing installs fetch the new files on next start.
export const IMPORT_VERSION = 4;

export const importState = { running: false, total: MANIFEST.length, done: 0, ok: 0, skipped: 0, failed: [], startedAt: null, finishedAt: null };

async function download(url) {
  const res = await fetch(encodeURI(url), {
    headers: { 'User-Agent': 'TSG-Website-Importer/1.0' },
    signal: AbortSignal.timeout(30000),
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return Buffer.from(await res.arrayBuffer());
}

export async function runImport() {
  if (importState.running) return importState;
  Object.assign(importState, { running: true, done: 0, ok: 0, skipped: 0, failed: [], startedAt: new Date().toISOString(), finishedAt: null });

  const existing = new Map((await store.getMedia()).filter((m) => m.sourceUrl).map((m) => [m.sourceUrl, m]));
  const byUrl = new Map(existing);
  const queue = [...MANIFEST];

  const worker = async () => {
    while (queue.length) {
      const entry = queue.shift();
      try {
        if (byUrl.has(entry.url)) {
          importState.skipped++;
        } else {
          const buf = await download(entry.url);
          const item = await store.addMediaFile(buf, {
            name: entry.name,
            alt: entry.alt || `${entry.name} — Times Scholars Gurukul`,
            source: 'tsggurukul.com',
            sourceUrl: entry.url,
            group: entry.group,
          });
          byUrl.set(entry.url, item);
          importState.ok++;
        }
      } catch (err) {
        importState.failed.push({ url: entry.url, error: String(err.message || err) });
      } finally {
        importState.done++;
      }
    }
  };
  await Promise.all(Array.from({ length: 4 }, worker));

  // Fill empty slots + gallery (never overwrite what an admin has already chosen)
  await store.updateContent((c) => {
    const urlFor = (src) => byUrl.get(src)?.url;
    for (const e of MANIFEST) {
      const u = urlFor(e.url);
      if (!e.slot || !u) continue;
      if (e.slot === 'logo' || e.slot === 'heroPoster') {
        if (!c.media[e.slot]) c.media[e.slot] = u;
      } else if (!c.media.images[e.slot]) c.media.images[e.slot] = u;
    }
    for (const [slot, src] of Object.entries(EXTRA_SLOTS)) {
      const u = urlFor(src);
      if (u && !c.media.images[slot]) c.media.images[slot] = u;
    }
    for (const e of MANIFEST) {
      const u = urlFor(e.url);
      if (!e.leader || !u || !c.leaders?.items) continue;
      c.leaders.items = c.leaders.items.map((l) => (l.id === e.leader && !l.photo ? { ...l, photo: u } : l));
    }
    const hasRealGallery = (c.gallery.items || []).some((i) => i.src);
    if (!hasRealGallery) {
      c.gallery.items = MANIFEST.filter((e) => e.gallery && urlFor(e.url)).map((e, i) => ({
        id: `tsg-${i + 1}`,
        category: e.gallery[0],
        src: urlFor(e.url),
        alt: `${e.gallery[1]} at Times Scholars Gurukul`,
        caption: e.gallery[1],
      }));
    }
    return c;
  });

  importState.running = false;
  importState.finishedAt = new Date().toISOString();
  console.log(`[import] tsggurukul.com: ${importState.ok} downloaded, ${importState.skipped} already present, ${importState.failed.length} failed`);
  return importState;
}
