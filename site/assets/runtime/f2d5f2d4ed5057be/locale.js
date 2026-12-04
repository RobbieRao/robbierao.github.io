import { detectRegionalLanguage } from '../../geo-language.js';

// The old preference key was also written by navigation and cannot identify a manual choice.
const preferenceKey = 'robbie-language-preference';
const embedded = window.parent !== window;
const localeCode = value => value === 'en' || value === 'zh' ? value : '';
const queryLanguage = () => localeCode(new URLSearchParams(location.search).get('lang'));

function preferredLocale() {
  const explicit = queryLanguage();
  if (explicit) return explicit;
  try { return localeCode(localStorage.getItem(preferenceKey)); } catch { return ''; }
}

let preference = preferredLocale();
let regionalLanguage = 'en';
let regionalRequest;
export let language = preference || regionalLanguage;
export const t = (en, zh) => language === 'zh' ? zh : en;
// Build-generated, page-local copy: no network request or top-level await.
let translations = {};
try { translations = JSON.parse(document.getElementById('page-translations')?.textContent || '{}'); } catch {}
const ariaTranslations={'Main navigation':'主导航','Notebook chapters':'手记章节','Personal profile':'个人信息','Rendering style':'渲染方式','Expression':'表情','Filter work':'筛选作品','Reset head view':'复位人头视角','Project index':'项目索引','Selected project':'选中的项目','Close project':'关闭项目','Zoom in':'放大','Zoom out':'缩小','On this page':'本页目录','Project contents':'项目目录','Interactive animated human head':'可交互的动态人头','Infinite work canvas. Drag or use arrow keys to pan.':'无限作品集，可拖动或用方向键平移。'};

export function localize(root = document) {
  root.querySelectorAll('[aria-label]').forEach(node=>{const en=node.getAttribute('aria-label');if(ariaTranslations[en]&&!node.dataset.enLabel){node.dataset.enLabel=en;node.dataset.zhLabel=ariaTranslations[en];}});
  root.querySelectorAll('[data-i18n]').forEach(node => {
    const entry = translations[node.dataset.i18n];
    if (entry && node.innerHTML !== entry[language]) node.innerHTML = entry[language];
  });
  root.querySelectorAll('[data-en][data-zh]').forEach(node => {
    const copy = node.dataset[language];
    if (node.innerHTML !== copy) node.innerHTML = copy;
  });
  root.querySelectorAll('[data-en-label]').forEach(node => {
    node.setAttribute('aria-label', node.dataset[language === 'zh' ? 'zhLabel' : 'enLabel']);
  });
  root.querySelectorAll('[data-language-only]').forEach(node => { node.hidden = node.dataset.languageOnly !== language; });
  root.querySelectorAll('[data-en-src][data-zh-src]').forEach(node => {
    const attribute = node.tagName === 'A' ? 'href' : 'src';
    const value = node.dataset[language === 'zh' ? 'zhSrc' : 'enSrc'];
    if (node.getAttribute(attribute) !== value) node.setAttribute(attribute, value);
  });
  root.querySelectorAll('img[data-en-alt][data-zh-alt]').forEach(image => {
    image.alt = image.dataset[language === 'zh' ? 'zhAlt' : 'enAlt'];
  });
  root.querySelectorAll('.language-toggle').forEach(button => {
    button.textContent = t('中文', 'EN');
    button.setAttribute('aria-label', t('Switch to Chinese', '切换为英文'));
  });
  root.querySelectorAll('a[href]').forEach(link => {
    if (!link.getAttribute('href').startsWith('/') || link.getAttribute('href').startsWith('//')) return;
    const url = new URL(link.href);
    if (/\.[a-z0-9]{2,5}$/i.test(url.pathname)) return;
    if (preference) url.searchParams.set('lang', language);
    else url.searchParams.delete('lang');
    const href = url.pathname + url.search + url.hash;
    if (link.getAttribute('href') !== href) link.setAttribute('href', href);
  });
}

function apply() {
  document.documentElement.lang = language === 'zh' ? 'zh-Hans' : 'en';
  document.documentElement.dataset.language = language;
  localize();
  document.dispatchEvent(new CustomEvent('languagechange', { detail: { language } }));
}

const sectionMenu = document.querySelector('.section-menu');
if (sectionMenu) {
  document.addEventListener('click', event => {
    if (sectionMenu.open && (!sectionMenu.contains(event.target) || event.target.closest('a'))) sectionMenu.open = false;
  });
  document.addEventListener('keydown', event => {
    if (event.key !== 'Escape' || !sectionMenu.open) return;
    sectionMenu.open = false;
    sectionMenu.querySelector('summary').focus();
  });
}

function refreshLanguage() {
  language = preference || regionalLanguage;
  history.replaceState({...history.state, robbieLanguage: language}, '', location.href);
  apply();
}

function readingAnchor() {
  if (!scrollY || embedded || document.querySelector('dialog[open]') || document.body.classList.contains('studio-canvas')) return null;
  const header = document.querySelector('.studio-header');
  const y = Math.max(0, header?.getBoundingClientRect().bottom || 0) + 18;
  const content = document.elementFromPoint(innerWidth / 2, y);
  if (!content?.closest('main') || content.closest('nav,aside')) return null;
  // The English and Chinese bios are separate elements. Their parent survives the switch.
  return content.closest('[data-language-only]')?.parentElement ||
    content.closest('p, li, h1, h2, h3, h4, figcaption, article, section');
}

function requestRegionalLanguage() {
  if (preference || embedded || regionalRequest) return;
  regionalRequest = detectRegionalLanguage().then(result => {
    regionalLanguage = result;
    if (!preference && language !== result) refreshLanguage();
  });
}

document.addEventListener('click', event => {
  if (!event.target.closest('.language-toggle')) return;
  const anchor = readingAnchor();
  const top = anchor?.getBoundingClientRect().top;
  preference = language === 'en' ? 'zh' : 'en';
  try { localStorage.setItem(preferenceKey, preference); } catch {}
  const url = new URL(location.href);
  url.searchParams.set('lang', preference);
  // Keep navigation state used by the portfolio reader and work filters.
  history.replaceState(history.state, '', url);
  refreshLanguage();
  if (anchor?.isConnected && anchor.getClientRects().length) {
    const delta = anchor.getBoundingClientRect().top - top;
    if (Math.abs(delta) > 1) window.scrollBy({top: delta, behavior: 'instant'});
  }
});

window.addEventListener('popstate', () => {
  const next = preferredLocale();
  if (next !== preference) {
    preference = next;
    refreshLanguage();
  }
  requestRegionalLanguage();
});

refreshLanguage();
requestRegionalLanguage();
