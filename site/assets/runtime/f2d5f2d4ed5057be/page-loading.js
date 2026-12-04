// This optional artwork runs only when a visitor opens it from the footer.
const trigger = document.querySelector('.replay-opening');
const dialog = document.querySelector('#page-loader');
const stage = dialog.querySelector('.page-loader-artwork');
const progress = dialog.querySelector('[role="progressbar"]');
const fill = progress.querySelector('.page-loader-fill');
const count = dialog.querySelector('.page-loader-count');
const label = dialog.querySelector('.page-loader-meta [data-en]');
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const connection = navigator.connection;
let current;
let lastPercent = -1;

label.setAttribute('role', 'status');

function update(value) {
  const percent = Math.round(value * 100);
  if (percent === lastPercent) return;
  lastPercent = percent;
  fill.style.transform = 'scaleX(' + (percent / 100) + ')';
  progress.setAttribute('aria-valuenow', String(percent));
  count.textContent = String(percent).padStart(2, '0');
}

function close() {
  if (!dialog.open) return;
  current?.abort();
  current = null;
  document.documentElement.classList.remove('page-preparing');
  dialog.close();
  if (!trigger.hidden) trigger.focus({preventScroll: true});
}

function dismiss() {
  if (!dialog.open) return;
  const controller = current;
  if (!controller || controller.signal.aborted || reduced.matches || document.hidden) {
    close();
    return;
  }
  controller.abort();
  dialog.classList.add('is-leaving');
  const transition = dialog.getAnimations().find(item => item.transitionProperty === 'opacity');
  if (!transition) { close(); return; }
  const finish = () => { if (current === controller) close(); };
  transition.finished.then(finish, finish);
}

function preferences() {
  trigger.hidden = typeof dialog.showModal !== 'function' || reduced.matches || !!connection?.saveData;
  if (trigger.hidden) close();
}

async function replay() {
  if (current || trigger.hidden) return;
  const controller = new AbortController();
  current = controller;
  delete stage.dataset.ready;
  const lang = document.documentElement.lang.startsWith('zh') ? 'zh' : 'en';
  label.textContent = label.dataset[lang];
  progress.hidden = count.hidden = false;
  update(0);
  dialog.classList.remove('is-leaving');
  dialog.showModal();
  document.documentElement.classList.add('page-preparing');
  function unavailable() {
    if (current !== controller || controller.signal.aborted) return;
    if (reduced.matches || connection?.saveData) { close(); return; }
    progress.hidden = count.hidden = true;
    label.textContent = lang === 'zh' ? '开场动画暂时无法播放。' : 'The opening animation is unavailable.';
  }
  try {
    const {mountLoadingArtwork} = await import('./loading-artwork.js');
    if (controller.signal.aborted) return;
    await mountLoadingArtwork(stage, {
      signal: controller.signal,
      language: lang,
      onProgress: update,
      onFirstCycleComplete() {
        update(1);
        dismiss();
      },
      onUnavailable: unavailable,
    });
  } catch { unavailable(); }
}

trigger.addEventListener('click', replay);
dialog.querySelector('.page-loader-continue').addEventListener('click', dismiss);
dialog.addEventListener('cancel', event => {event.preventDefault(); dismiss();});
addEventListener('pagehide', close);
reduced.addEventListener('change', preferences);
connection?.addEventListener?.('change', preferences);
preferences();
