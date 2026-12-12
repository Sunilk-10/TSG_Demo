// Generates public/sitemap.xml and public/robots.txt from the central route data.
// Runs automatically before `npm run build`. Override the domain with SITE_URL or VITE_SITE_URL.
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { SECTIONS } from '../src/data/sections.js';
import { ensureClubs } from '../src/data/clubs.js';
import { SPORTS_DEFAULTS, sportSlug } from '../src/data/sports.js';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const SITE = (process.env.SITE_URL || process.env.VITE_SITE_URL || 'https://www.tsggurukul.com').replace(/\/$/, '');
const today = new Date().toISOString().slice(0, 10);

// Use the content edited in the admin panel when it exists (server/data/content.json).
let content = {};
const contentFile = resolve(root, 'server/data/content.json');
if (existsSync(contentFile)) {
  try {
    content = JSON.parse(readFileSync(contentFile, 'utf8'));
  } catch {
    content = {};
  }
}
const sections = ensureClubs(Array.isArray(content.sections) && content.sections.length ? content.sections : SECTIONS).map((s) => ({
  ...s,
  children: s.children.filter((c) => c.show !== false),
}));
const sports = (Array.isArray(content.sports?.items) ? content.sports.items : SPORTS_DEFAULTS.items).filter((s) => s.show !== false);

// Individual sport pages: /co-academics/sports/<sport>
const sportPaths = sections.flatMap((s) =>
  s.children
    .filter((c) => c.slug === 'sports')
    .flatMap((c) => sports.map((sp) => [`${s.path}/${c.slug}/${sportSlug(sp.slug || sp.name)}`, '0.6'])),
);

const paths = [
  ['/', '1.0'],
  ...sections.flatMap((s) => [[s.path, '0.8'], ...s.children.map((c) => [`${s.path}/${c.slug}`, '0.7'])]),
  ...sportPaths,
  ['/gallery', '0.6'],
  ['/admissions', '0.9'],
  ['/admissions/fees', '0.8'],
  ['/contact', '0.7'],
  ['/careers', '0.7'],
  ['/privacy-policy', '0.2'],
];

const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${paths
  .map(([p, pr]) => `  <url><loc>${SITE}${p === '/' ? '/' : p}</loc><lastmod>${today}</lastmod><priority>${pr}</priority></url>`)
  .join('\n')}
</urlset>
`;

writeFileSync(resolve(root, 'public/sitemap.xml'), xml);
writeFileSync(resolve(root, 'public/robots.txt'), `User-agent: *\nAllow: /\nDisallow: /admin\nDisallow: /api/\n\nSitemap: ${SITE}/sitemap.xml\n`);
console.log(`sitemap.xml written with ${paths.length} URLs for ${SITE}`);
