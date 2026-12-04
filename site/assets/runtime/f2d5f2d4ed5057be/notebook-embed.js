import {afterOpacityTransition} from './after-fade.js';

// Narrow readers share the same chapter links and active location as the desktop index.
const sidebar = document.querySelector('.case-sidebar');
const chapters = sidebar?.querySelector('.case-toc');
if (chapters) {
  const embedded = document.documentElement.classList.contains('notebook-embedded');
  const compact = matchMedia(embedded ? '(max-width:900px)' : '(max-width:700px)');
  const trigger = document.createElement('button');
  const label = document.createElement('span');
  const current = document.createElement('span');
  trigger.type = 'button';
  trigger.className = 'chapter-menu-toggle';
  chapters.id ||= 'case-chapters';
  trigger.setAttribute('aria-controls', chapters.id);
  trigger.setAttribute('aria-expanded', 'false');
  trigger.append(label, current);
  chapters.before(trigger);

  function syncLabel() {
    label.textContent = document.documentElement.lang.startsWith('zh') ? '章节' : 'Chapters';
    const link = chapters.querySelector('[aria-current="location"]') || chapters.querySelector('a');
    current.textContent = link?.textContent.trim() || '';
  }
  function setOpen(open, immediate = false) {
    trigger.setAttribute('aria-expanded', String(open));
    chapters.inert = compact.matches && !open;
    if (!compact.matches || open || immediate) {
      chapters.hidden = chapters.inert;
    } else {
      afterOpacityTransition(chapters, () => {
        if (chapters.inert) chapters.hidden = true;
      });
    }
  }
  function layout() {
    sidebar.toggleAttribute('data-chapter-menu', compact.matches);
    trigger.hidden = !compact.matches;
    setOpen(false, true);
  }
  trigger.addEventListener('click', () => setOpen(trigger.getAttribute('aria-expanded') !== 'true'));
  chapters.addEventListener('click', event => {
    if (compact.matches && event.target.closest('a')) {
      setOpen(false);
      // Move keyboard focus off the closing menu before the browser follows the hash.
      trigger.focus({preventScroll:true});
    }
  });
  document.addEventListener('click', event => {
    if (compact.matches && !chapters.inert && !sidebar.contains(event.target)) setOpen(false);
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && compact.matches && !chapters.inert) {
      event.preventDefault();
      setOpen(false);
      trigger.focus({preventScroll:true});
    }
  }, {capture:true});
  new MutationObserver(syncLabel).observe(chapters, {attributes:true, attributeFilter:['aria-current'], subtree:true});
  compact.addEventListener('change', layout);
  document.addEventListener('languagechange', syncLabel);
  syncLabel();
  layout();
}

// The canonical notebook also serves the Canvas reader, without a second content copy.
if (document.documentElement.classList.contains('notebook-embedded') && window.parent !== window) {
  const send = data => window.parent.postMessage(data, location.origin);
  const paused = new Set();
  let positionTimer = 0;
  function position() {
    clearTimeout(positionTimer);
    positionTimer = setTimeout(() => send({type:'canvas-notebook-position', y:scrollY, entry:location.hash.slice(1)}), 160);
  }
  window.addEventListener('scroll', position, {passive:true});
  window.addEventListener('hashchange', () => {
    send({type:'canvas-notebook-anchor', entry:location.hash.slice(1)});
    position();
  });
  window.addEventListener('message', event => {
    if (event.origin !== location.origin || event.source !== window.parent) return;
    const data = event.data || {};
    if (data.type === 'canvas-notebook-pause') {
      for (const video of document.querySelectorAll('video')) {
        if (!video.paused) paused.add(video);
        video.pause();
      }
    }
    if (data.type === 'canvas-notebook-resume') {
      for (const video of paused) video.play().catch(() => {});
      paused.clear();
    }
    if (data.type === 'canvas-notebook-restore' && Number.isFinite(data.y)) scrollTo({top:data.y,behavior:'instant'});
  });
  document.addEventListener('keydown', event => {
    // Let the native image viewer consume its own Escape first.
    if (!event.defaultPrevented && event.key === 'Escape' && !document.querySelector('dialog[open]')) {
      event.preventDefault(); send({type:'canvas-notebook-close'});
    }
  }, {capture:true});
  document.addEventListener('click', event => {
    const link = event.target.closest('a[href]');
    if (!link || event.defaultPrevented || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    const url = new URL(link.href, location.href);
    if (url.origin === location.origin && url.pathname === location.pathname) {
      // Locale adds query strings to anchors; keep chapter navigation in this document.
      if (url.hash) {
        event.preventDefault();
        history.replaceState(null, '', location.pathname + location.search + url.hash);
        let target;
        try {target = document.getElementById(decodeURIComponent(url.hash.slice(1)));} catch {}
        target?.scrollIntoView({block:'start', behavior:'instant'});
        send({type:'canvas-notebook-anchor', entry:url.hash.slice(1)});
        position();
      }
      return;
    }
    if (/\.(?:webp|png|jpe?g|svg|gif)$/i.test(url.pathname)) return;
    // Papers, source code and project sites should not replace the notebook reader.
    if (url.protocol === 'https:' || url.protocol === 'http:') {
      link.target = '_blank'; link.rel = 'noopener';
    }
  });
  requestAnimationFrame(() => {
    send({type:'canvas-notebook-ready', path:location.pathname});
    if (location.hash) {
      try {document.getElementById(decodeURIComponent(location.hash.slice(1)))?.scrollIntoView();} catch {}
    }
  });
}
