// Works out where each photo / video / PDF from the media library is used on the website,
// so the media library can show "Used on" with links to the page and to the admin tab that sets it.
import { SLOT_LABELS } from './slotLabels.js';

const isFileUrl = (v) => typeof v === 'string' && /^\/(uploads|promo|media)\//.test(v);

// Page images that are shown on fixed pages (others belong to a section or sub-page — see pageForSlot)
const FIXED_SLOT_PAGES = {
  welcome: '/',
  gallery: '/gallery',
  admissions: '/admissions',
  fees: '/admissions/fees',
  contact: '/contact',
  careers: '/careers',
};

const TOP_LEVEL = {
  home: ['Home page', '/', 'home'],
  leaders: ['Home — leadership messages', '/', 'leaders'],
  pride: ['Home — Pride of TSG', '/', 'pride'],
  life: ['Home — Life at TSG', '/', 'life'],
  cbtPopup: ['Home — admission test pop-up', '/', 'dashboard'],
  careers: ['Careers page', '/careers', 'careers'],
  contact: ['Contact page', '/contact', 'contact'],
  fees: ['Fee Details page', '/admissions/fees', 'fees'],
  admissions: ['Admissions page', '/admissions', 'admissions'],
  school: ['Every page (school details)', '/', 'school'],
};

function pageForSlot(content, key) {
  if (FIXED_SLOT_PAGES[key]) return FIXED_SLOT_PAGES[key];
  for (const s of content.sections || []) {
    if (s.image === key) return s.path;
    for (const ch of s.children || []) if (ch.image === key || (ch.blocks || []).some((b) => b.image === key)) return `${s.path}/${ch.slug}`;
  }
  return '/';
}

const sportsBase = (content) => {
  for (const s of content.sections || []) for (const ch of s.children || []) if (ch.slug === 'sports') return `${s.path}/${ch.slug}`;
  return '/co-academics/sports';
};
const slugOf = (s) =>
  String(s || '')
    .toLowerCase()
    .trim()
    .replace(/&/g, ' and ')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');

/** Name of the page at a website address, as it reads in the menu (e.g. "Curriculum", "Academics overview"). */
export function pageNameFor(content, page) {
  const base = String(page || '/').split('?')[0];
  if (base === '/') return 'Home page';
  if (base === '/gallery') return 'Gallery main page';
  if (base === '/admissions') return 'Admissions page';
  if (base === '/admissions/fees') return 'Fee Details';
  if (base === '/contact') return 'Contact page';
  if (base === '/careers') return 'Careers page';
  for (const s of content.sections || []) {
    if (base === s.path) return `${s.title} overview`;
    for (const ch of s.children || []) if (base === `${s.path}/${ch.slug}`) return ch.title;
  }
  return base;
}

/** Order of the page groups, the same as the website menu. */
export function groupOrder(content) {
  return ['Every page', 'Home', ...(content?.sections || []).map((s) => s.title), 'Gallery', 'Admissions', 'Careers', 'Contact', 'Other'];
}

/** Describe one place a file is used: { label, page, tab, group, pageName } */
function describe(content, path) {
  const d = describeRaw(content, path);
  return { ...d, pageName: d.pageName || pageNameFor(content, d.page) };
}

function describeRaw(content, path) {
  const [top, a, b, c, d, e] = path;
  if (top === 'media') {
    if (a === 'logo') return { label: 'School logo (every page)', page: '/', tab: 'images', group: 'Every page', pageName: 'School logo' };
    if (a === 'heroPoster') return { label: 'Home — top banner photo', page: '/', tab: 'images', group: 'Home', pageName: 'Top banner' };
    if (a === 'heroVideo') return { label: 'Home — top banner video', page: '/', tab: 'images', group: 'Home', pageName: 'Top banner' };
    if (a === 'images') {
      const page = pageForSlot(content, b);
      return {
        label: SLOT_LABELS[b] || `Page image “${b}”`,
        page,
        tab: 'images',
        group: groupForPage(content, page),
        pageName: b === 'welcome' ? 'Welcome section' : undefined,
      };
    }
  }
  if (top === 'gallery' && a === 'items') {
    const it = content.gallery.items[b] || {};
    const cat = (content.gallery.categories || []).find((x) => x.id === it.category);
    return {
      label: `Gallery › ${cat?.label || 'Photo'}${it.caption ? ` — “${it.caption}”` : ''}`,
      page: it.category ? `/gallery?category=${it.category}` : '/gallery',
      tab: 'gallery',
      group: 'Gallery',
      pageName: cat?.label || 'Gallery main page',
    };
  }
  if (top === 'sports' && a === 'items') {
    const sp = content.sports.items[b] || {};
    const page = `${sportsBase(content)}/${slugOf(sp.slug || sp.name)}`;
    return { label: `Sports › ${sp.name || 'Sport'} page`, page, tab: 'sports', group: groupForPage(content, page), pageName: `Sports › ${sp.name || 'Sport'}` };
  }
  if (top === 'sections') {
    const s = content.sections[a] || {};
    if (b === 'children' && c != null) {
      const ch = s.children?.[c] || {};
      const extra = d === 'blocks' && e != null ? ` (section ${Number(e) + 1})` : d === 'photos' && e != null ? ` — photo ${Number(e) + 1}` : '';
      return { label: `${s.title} › ${ch.title}${extra}`, page: `${s.path}/${ch.slug}`, tab: 'pages', group: s.title || 'Pages' };
    }
    const extra = b === 'photos' && c != null ? ` — photo ${Number(c) + 1}` : '';
    return { label: `${s.title || 'Section'} — overview${extra}`, page: s.path || '/', tab: 'pages', group: s.title || 'Pages' };
  }
  if (TOP_LEVEL[top]) {
    const [label, page, tab] = TOP_LEVEL[top];
    let detail = '';
    if ((top === 'leaders' || top === 'pride') && a === 'items') detail = content[top].items?.[b]?.name;
    if (top === 'life' && a === 'items') detail = content.life.items?.[b]?.caption;
    const HOME_AREAS = { home: 'Home page text & photos', leaders: 'Leadership messages', pride: 'Pride of TSG', life: 'Life at TSG', cbtPopup: 'Admission test pop-up' };
    return {
      label: detail ? `${label}: ${detail}` : label,
      page,
      tab,
      group: top === 'school' ? 'Every page' : groupForPage(content, page),
      pageName: top === 'school' ? 'School details' : HOME_AREAS[top],
    };
  }
  return { label: `Other (${top})`, page: '/', tab: 'dashboard', group: 'Other' };
}

function groupForPage(content, page) {
  if (page === '/') return 'Home';
  if (page.startsWith('/gallery')) return 'Gallery';
  if (page.startsWith('/admissions')) return 'Admissions';
  if (page.startsWith('/careers')) return 'Careers';
  if (page.startsWith('/contact')) return 'Contact';
  const s = (content.sections || []).find((x) => page === x.path || page.startsWith(`${x.path}/`));
  return s?.title || 'Other';
}

/** Map of file URL → list of places it is used. One pass over the whole site content. */
export function buildUsageMap(content) {
  const map = new Map();
  if (!content) return map;
  const walk = (o, path) => {
    if (isFileUrl(o)) {
      const list = map.get(o) || [];
      list.push(describe(content, path));
      map.set(o, list);
    } else if (Array.isArray(o)) o.forEach((v, i) => walk(v, [...path, i]));
    else if (o && typeof o === 'object') for (const [k, v] of Object.entries(o)) walk(v, [...path, k]);
  };
  walk(content, []);
  return map;
}
