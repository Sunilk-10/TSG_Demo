// Website language: English (default), Hindi, Odia.
//
//  1. Fixed text (menus, buttons, labels, headings) is replaced with the hand-written
//     translations in ./dictionary.js — as pages render, with no change needed in the components.
//  2. Everything else (long page content from the admin panel) is translated automatically by
//     Google Translate, loaded only when Hindi or Odia is chosen.
//  3. English-only areas are never translated: any element with translate="no" (the Careers
//     page uses this) and the admin panel.
//
// The visitor's choice is remembered in this browser. Changing language reloads the page.

import { DICTIONARY } from './dictionary.js';

export const LANGS = [
  { code: 'en', label: 'EN', name: 'English' },
  { code: 'hi', label: 'हिंदी', name: 'Hindi' },
  { code: 'or', label: 'ଓଡ଼ିଆ', name: 'Odia' },
];
const KEY = 'tsg-lang';
const isAdmin = () => window.location.pathname.startsWith('/admin');

export function getLang() {
  try {
    const v = localStorage.getItem(KEY);
    if (v === 'hi' || v === 'or') return v;
  } catch {
    /* storage blocked */
  }
  return 'en';
}

/* ---------- Google Translate cookie ---------- */
function cookieDomains() {
  const host = window.location.hostname;
  const out = [''];
  if (host.includes('.') && !/^\d+\.\d+\.\d+\.\d+$/.test(host)) {
    const parts = host.split('.');
    for (let i = 0; i < parts.length - 1; i++) out.push(`; domain=.${parts.slice(i).join('.')}`);
  }
  return out;
}
function setGoogCookie(lang) {
  for (const d of cookieDomains()) {
    document.cookie = `googtrans=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/${d}`;
    if (lang !== 'en') document.cookie = `googtrans=/en/${lang}; path=/${d}`;
  }
}

export function setLang(code) {
  const lang = LANGS.some((l) => l.code === code) ? code : 'en';
  try {
    if (lang === 'en') localStorage.removeItem(KEY);
    else localStorage.setItem(KEY, lang);
  } catch {
    /* storage blocked */
  }
  setGoogCookie(lang);
  window.location.reload();
}

/* ---------- 1. hand-written translations ---------- */
const norm = (s) => String(s).replace(/\s+/g, ' ').trim().toLowerCase();
const MAP = new Map(Object.entries(DICTIONARY).map(([en, tr]) => [norm(en), tr]));
const done = new WeakMap(); // text node -> the value we last wrote

function englishOnly(el) {
  // skip translate="no" areas, except the ones this file marked itself
  return Boolean(el?.closest?.('[translate="no"]:not([data-tsg-tr]), .notranslate:not([data-tsg-tr]), script, style, textarea, code, pre'));
}

function translateTextNode(node, idx) {
  const raw = node.nodeValue;
  if (!raw || !raw.trim() || done.get(node) === raw) return;
  const parent = node.parentElement;
  if (!parent || englishOnly(parent)) return;
  const hit = MAP.get(norm(raw));
  if (!hit) return;
  const out = raw.match(/^\s*/)[0] + hit[idx] + raw.match(/\s*$/)[0];
  done.set(node, out);
  node.nodeValue = out;
  // stop Google from re-translating text that already has a hand-written translation
  if ([...parent.childNodes].every((n) => n === node || (n.nodeType === 3 && !n.nodeValue.trim()) || n.nodeType === 1)) {
    parent.setAttribute('translate', 'no');
    parent.setAttribute('data-tsg-tr', '');
  }
}

function translatePlaceholder(el, idx) {
  const ph = el.getAttribute('placeholder');
  if (!ph || el.getAttribute('data-tsg-ph') === ph || englishOnly(el)) return;
  const hit = MAP.get(norm(ph));
  if (!hit) return;
  el.setAttribute('placeholder', hit[idx]);
  el.setAttribute('data-tsg-ph', hit[idx]);
}

function walk(root, idx) {
  if (root.nodeType === 3) return translateTextNode(root, idx);
  if (root.nodeType !== 1) return;
  if (root.matches?.('input[placeholder], textarea[placeholder]')) translatePlaceholder(root, idx);
  const tw = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  for (let n = tw.nextNode(); n; n = tw.nextNode()) translateTextNode(n, idx);
  root.querySelectorAll?.('input[placeholder], textarea[placeholder]').forEach((el) => translatePlaceholder(el, idx));
}

/* ---------- 2. automatic translation for long content ---------- */
function loadGoogleTranslate() {
  if (document.getElementById('google-translate-script')) return;
  const holder = document.createElement('div');
  holder.id = 'google_translate_element';
  holder.style.display = 'none';
  document.body.appendChild(holder);
  window.googleTranslateElementInit = () => {
    // eslint-disable-next-line no-new
    new window.google.translate.TranslateElement({ pageLanguage: 'en', includedLanguages: 'hi,or', autoDisplay: false }, 'google_translate_element');
  };
  const s = document.createElement('script');
  s.id = 'google-translate-script';
  s.src = 'https://translate.google.com/translate_a/element.js?cb=googleTranslateElementInit';
  s.async = true;
  document.body.appendChild(s);
}

/** Google Translate rewrites text nodes, which can confuse React. Make DOM removal/insert tolerant. */
function patchDomForTranslation() {
  if (Node.prototype.__tsgPatched) return;
  Node.prototype.__tsgPatched = true;
  const remove = Node.prototype.removeChild;
  Node.prototype.removeChild = function (child) {
    if (child.parentNode !== this) return child;
    return remove.call(this, child);
  };
  const insert = Node.prototype.insertBefore;
  Node.prototype.insertBefore = function (node, ref) {
    if (ref && ref.parentNode !== this) return insert.call(this, node, null);
    return insert.call(this, node, ref);
  };
}

/** Call once before React renders. */
export function initLanguage() {
  const lang = getLang();
  document.documentElement.setAttribute('data-site-lang', lang);
  if (lang === 'en' || isAdmin()) {
    if (lang === 'en') setGoogCookie('en'); // clear any stale Google cookie
    return;
  }
  document.documentElement.lang = lang;
  setGoogCookie(lang);
  patchDomForTranslation();
  const idx = lang === 'hi' ? 0 : 1;

  const start = () => {
    walk(document.body, idx);
    new MutationObserver((muts) => {
      if (isAdmin()) return;
      for (const m of muts) {
        if (m.type === 'characterData') translateTextNode(m.target, idx);
        else if (m.type === 'attributes') translatePlaceholder(m.target, idx);
        else m.addedNodes.forEach((n) => walk(n, idx));
      }
    }).observe(document.body, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ['placeholder'] });
    loadGoogleTranslate();
  };
  if (document.body) start();
  else document.addEventListener('DOMContentLoaded', start);
}
