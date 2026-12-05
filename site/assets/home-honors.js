const about = document.querySelector('.opening-editorial .about-copy');
const profile = document.querySelector('.opening-editorial .profile-summary');
const background = about.querySelector('.profile-background');
const honors = profile.querySelector('#honors .plain-list');
const disclosure = profile.querySelector('.profile-record-more');
const summary = disclosure.querySelector('summary');
const additionalHonors = disclosure.querySelector('.plain-list');
const awards = [...honors.children, ...additionalHonors.children];
const defaultCount = honors.childElementCount;

function showAwards(count) {
  const current = honors.childElementCount;
  if (current > count) {
    additionalHonors.prepend(...awards.slice(count, current));
  } else if (current < count) {
    honors.append(...awards.slice(current, count));
  }

  additionalHonors.parentElement.hidden = count === awards.length;
}

function fitAwards() {
  if (disclosure.open) return;

  const aboutBox = about.getBoundingClientRect();
  const columnsShareRow = profile.getBoundingClientRect().left > aboutBox.left + 1;
  if (!columnsShareRow || !background.open) {
    showAwards(defaultCount);
    return;
  }

  const disclosureSpace = summary.getBoundingClientRect().bottom - disclosure.getBoundingClientRect().top;
  const awardsBottom = aboutBox.bottom - disclosureSpace;
  showAwards(awards.length);
  const firstOverflow = awards.findIndex((award) => award.getBoundingClientRect().bottom > awardsBottom);
  showAwards(firstOverflow === -1 ? awards.length : firstOverflow);
}

let layoutPending = false;
function scheduleFit() {
  if (layoutPending) return;

  layoutPending = true;
  requestAnimationFrame(() => {
    layoutPending = false;
    fitAwards();
  });
}

new ResizeObserver(scheduleFit).observe(about);
background.addEventListener('toggle', scheduleFit);
disclosure.addEventListener('toggle', scheduleFit);
document.addEventListener('languagechange', scheduleFit);
document.fonts.ready.then(scheduleFit);
scheduleFit();
