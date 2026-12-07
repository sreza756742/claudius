const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const desktop = matchMedia('(min-width: 761px)');
const nav = document.querySelector('.nav');
const menu = document.querySelector('.site-menu');
const menuButton = document.querySelector('.nav-toggle');
const resources = document.querySelector('.resources-menu');
const theme = document.querySelector('.theme-toggle');
const dialog = document.querySelector('#info-dialog');
const sections = new Set(['services', 'work', 'reviews', 'book', 'contact', 'faq']);
const fragmentRoutes = document.querySelector('meta[name="forgeweb-routing"]')?.content === 'fragment';

function setMenu(open) {
  menu.dataset.open = String(open);
  menuButton.setAttribute('aria-expanded', String(open));
  if (!open) resources.open = false;
}

menuButton.addEventListener('click', () => setMenu(menu.dataset.open !== 'true'));
desktop.addEventListener('change', () => setMenu(false));
window.addEventListener('scroll', () => {
  const compact = scrollY > 120;
  if (nav.dataset.compact !== String(compact)) nav.dataset.compact = String(compact);
}, { passive: true });
document.addEventListener('click', (event) => {
  if (!resources.contains(event.target)) resources.open = false;
  if (!nav.contains(event.target) && menu.dataset.open === 'true') setMenu(false);
});
document.addEventListener('keydown', (event) => {
  if (event.key !== 'Escape') return;
  if (resources.open) {
    resources.open = false;
    resources.querySelector('summary').focus();
  } else if (menu.dataset.open === 'true') {
    setMenu(false);
    menuButton.focus();
  }
});

function applyTheme(dark) {
  document.documentElement.dataset.theme = dark ? 'dark' : 'light';
  document.querySelector('meta[name="theme-color"]').content = dark ? '#0e1020' : '#f1f1ef';
  theme.setAttribute('aria-label', dark ? 'Switch to light theme' : 'Switch to dark theme');
  theme.setAttribute('aria-pressed', String(dark));
}

try { applyTheme(localStorage.getItem('forgeweb-theme') === 'dark'); } catch { applyTheme(false); }
theme.addEventListener('click', () => {
  const dark = theme.getAttribute('aria-pressed') !== 'true';
  applyTheme(dark);
  try { localStorage.setItem('forgeweb-theme', dark ? 'dark' : 'light'); } catch { /* Storage is optional. */ }
});

function showSection(id, animate, focus = false) {
  const section = document.getElementById(id);
  if (!section) return;
  if (focus) {
    const heading = section.querySelector('h2');
    heading?.setAttribute('tabindex', '-1');
    heading?.focus({ preventScroll: true });
  }
  section.scrollIntoView({ behavior: animate && !reducedMotion.matches ? 'smooth' : 'instant' });
}

function showLocation() {
  if (fragmentRoutes) {
    const fragment = location.hash.slice(1);
    if (fragment) showSection(fragment, false);
    else scrollTo(0, 0);
    return;
  }
  const route = location.pathname.split('/').filter(Boolean)[0];
  if (location.hash) return;
  if (sections.has(route)) showSection(route, false);
  else if (location.pathname === '/') scrollTo(0, 0);
}

document.addEventListener('click', (event) => {
  if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  const link = event.target.closest('[data-section]');
  if (!link) return;
  const id = link.dataset.section;
  if (!sections.has(id)) return;
  event.preventDefault();
  if (link.dataset.service) {
    const options = document.querySelectorAll('#inquiry-form input[name="service"]');
    const option = [...options].find((item) => item.value === link.dataset.service);
    if (option) option.checked = true;
  }
  if (dialog.open) dialog.close();
  setMenu(false);
  if (fragmentRoutes) {
    if (location.hash !== `#${id}`) history.pushState(null, '', `#${id}`);
  } else if (location.pathname !== `/${id}` || location.hash) {
    history.pushState(null, '', `/${id}`);
  }
  showSection(id, true, true);
});

if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
window.addEventListener('popstate', showLocation);
if (fragmentRoutes || location.pathname !== '/') document.fonts.ready.then(showLocation);

const information = {
  planning: ['Website planning checklist', 'Gather your service list, service area, photos, and business hours. Choose one next action for each page. If you want an inquiry form or booking flow, write down what your team needs before it can respond.'],
  search: ['Local search basics', 'Give each core service its own clear page, state the places you serve, and keep your hours and contact information consistent across your website and business listings.'],
  cost: ['What affects the cost?', 'Page count, copy and photography, integrations, and ongoing care shape the quote. We use a discovery call to agree on the scope before estimating the work.'],
  alder: ['Alder House', 'A renovation website concept designed to collect a project type, location, and preferred visit time in the first inquiry. The front page gives the work samples room to breathe before asking the visitor to book.'],
  northline: ['Northline', 'A logistics website concept that helps a customer identify the right service and provide pickup, delivery, and load details for a quote.'],
  fieldwork: ['Fieldwork Barber', 'A barbershop website concept with a clear service menu, available times, and a compact booking flow for people browsing on their phone.'],
  privacy: ['Privacy in this demo', 'The booking and inquiry forms display an on-page confirmation. They send no requests and do not store the details you enter. The theme preference is saved in this browser.'],
};

document.addEventListener('click', (event) => {
  const trigger = event.target.closest('[data-info]');
  const content = information[trigger?.dataset.info];
  if (!content) return;
  document.querySelector('#info-heading').textContent = content[0];
  document.querySelector('#info-copy').textContent = content[1];
  dialog.querySelector('.button').hidden = trigger.dataset.info === 'privacy';
  dialog.showModal();
});
dialog.querySelector('.dialog-close').addEventListener('click', () => dialog.close());
dialog.addEventListener('click', (event) => { if (event.target === dialog) dialog.close(); });

const buildStages = [
  ['plan', 'Choose the key pages and decide what a customer should do next.'],
  ['build', 'Assemble the pages and connect the form to the intake flow.'],
  ['review', 'Walk through the mobile layout, links, and inquiry before launch.'],
];
const buildButtons = [...document.querySelectorAll('[data-build]')];
const playBuild = document.querySelector('.build-play');
const buildVideo = document.querySelector('#build-video');
const buildStepSeconds = 2.1;
let buildStage = 0;

function showBuild(index) {
  buildStage = index;
  document.querySelector('.build-preview').dataset.buildStage = buildStages[index][0];
  document.querySelector('#build-caption').textContent = buildStages[index][1];
  document.querySelector('#build-progress').textContent = `${index + 1} / ${buildStages.length}`;
  buildButtons.forEach((button, position) => button.setAttribute('aria-pressed', String(position === index)));
}

function setBuildPlayback(playing) {
  playBuild.textContent = playing ? 'Ⅱ' : '▶';
  playBuild.setAttribute('aria-label', playing ? 'Pause walkthrough' : 'Play walkthrough');
  playBuild.setAttribute('aria-pressed', String(playing));
}

buildVideo.addEventListener('play', () => setBuildPlayback(true));
buildVideo.addEventListener('pause', () => setBuildPlayback(false));
buildVideo.addEventListener('timeupdate', () => {
  if (buildVideo.hidden) return;
  const index = Math.min(buildStages.length - 1, Math.floor(buildVideo.currentTime / buildStepSeconds));
  if (index !== buildStage) showBuild(index);
});
buildVideo.addEventListener('ended', () => {
  buildVideo.hidden = true;
  showBuild(buildStages.length - 1);
  setBuildPlayback(false);
});
new IntersectionObserver(([entry]) => { if (!entry.isIntersecting) buildVideo.pause(); }).observe(buildVideo.closest('.build-demo'));

buildButtons.forEach((button, index) => button.addEventListener('click', () => {
  buildVideo.pause();
  buildVideo.hidden = true;
  showBuild(index);
}));
playBuild.addEventListener('click', async () => {
  if (!buildVideo.paused) { buildVideo.pause(); return; }
  if (buildVideo.hidden) {
    if (buildStage === buildStages.length - 1) showBuild(0);
    buildVideo.currentTime = buildStage * buildStepSeconds;
    buildVideo.hidden = false;
  }
  try { await buildVideo.play(); } catch (error) {
    if (error.name === 'AbortError') return;
    buildVideo.hidden = true;
    setBuildPlayback(false);
    document.querySelector('#build-caption').textContent = 'Video playback is unavailable. Choose a step to see the walkthrough.';
  }
});

const modes = [...document.querySelectorAll('[data-mode]')];
const jobValue = document.querySelector('#job-value');
const sendLead = document.querySelector('#send-lead');
const pipelineMessage = document.querySelector('#pipeline-message');
const steps = [...document.querySelectorAll('[data-step]')];
const currency = new Intl.NumberFormat('en-CA', { style: 'currency', currency: 'CAD', maximumFractionDigits: 0 });
let mode = 'auto';
let won = 0;
let lost = 0;
let pipelineTimer;

function showProgress(index) {
  steps.forEach((step, position) => {
    step.dataset.reached = String(position <= index);
    if (position === index) step.setAttribute('aria-current', 'step');
    else step.removeAttribute('aria-current');
  });
}

modes.forEach((button) => button.addEventListener('click', () => {
  if (mode === button.dataset.mode) return;
  clearTimeout(pipelineTimer);
  mode = button.dataset.mode;
  modes.forEach((choice) => choice.setAttribute('aria-pressed', String(choice === button)));
  sendLead.disabled = false;
  showProgress(-1);
  pipelineMessage.textContent = mode === 'auto' ? 'The simulator will reply and guide the lead to booking.' : 'The simulator will show what happens when the lead waits for a reply.';
}));
jobValue.addEventListener('input', () => { document.querySelector('#job-display').value = currency.format(Number(jobValue.value)); });

sendLead.addEventListener('click', () => {
  sendLead.disabled = true;
  const value = Number(jobValue.value);
  const automated = mode === 'auto';
  const turns = automated ? ['A new inquiry arrived.', 'An automatic reply went out.', 'The customer selected a time.', 'The demo job was booked.'] : ['A new inquiry arrived.', 'The lead waited for a reply and moved on.'];
  const interval = reducedMotion.matches ? 60 : 650;

  function advance(index) {
    showProgress(automated ? index : 0);
    pipelineMessage.textContent = turns[index];
    if (index < turns.length - 1) {
      pipelineTimer = setTimeout(() => advance(index + 1), interval);
      return;
    }
    if (automated) won += value;
    else lost += value;
    document.querySelector('#pipeline-won').textContent = currency.format(won);
    document.querySelector('#pipeline-lost').textContent = currency.format(lost);
    sendLead.disabled = false;
  }

  advance(0);
});

const tabs = [...document.querySelectorAll('[role="tab"]')];
function activateTab(tab) {
  for (const item of tabs) {
    const active = item === tab;
    item.setAttribute('aria-selected', String(active));
    item.tabIndex = active ? 0 : -1;
    document.getElementById(item.getAttribute('aria-controls')).hidden = !active;
  }
}
tabs.forEach((tab, index) => {
  tab.addEventListener('click', () => activateTab(tab));
  tab.addEventListener('keydown', (event) => {
    const keys = { ArrowLeft: (index + tabs.length - 1) % tabs.length, ArrowRight: (index + 1) % tabs.length, Home: 0, End: tabs.length - 1 };
    if (!Object.hasOwn(keys, event.key)) return;
    event.preventDefault();
    const next = tabs[keys[event.key]];
    activateTab(next);
    next.focus();
  });
});

const journey = {
  find: 'A local search leads a customer to the right service page.',
  ask: 'The customer describes the job using a short inquiry form.',
  answer: 'An immediate reply explains what happens next.',
  book: 'The customer chooses a time and gets a confirmation.',
};
const stages = [...document.querySelectorAll('[data-journey]')];
stages.forEach((stage) => stage.addEventListener('click', () => {
  stages.forEach((item) => item.setAttribute('aria-pressed', String(item === stage)));
  document.querySelector('#journey-note').textContent = journey[stage.dataset.journey];
}));

const track = document.querySelector('.work-track');
const cards = [...track.querySelectorAll('.work-card')];
const workControls = [...document.querySelectorAll('[data-work-step]')];
function syncWorkControls() {
  workControls[0].disabled = track.scrollLeft < 2;
  workControls[1].disabled = track.scrollLeft >= track.scrollWidth - track.clientWidth - 2;
}
workControls.forEach((button) => button.addEventListener('click', () => {
  const width = cards[1].offsetLeft - cards[0].offsetLeft;
  track.scrollBy({ left: width * Number(button.dataset.workStep), behavior: reducedMotion.matches ? 'instant' : 'smooth' });
}));
track.addEventListener('scroll', syncWorkControls, { passive: true });
new ResizeObserver(syncWorkControls).observe(track);
syncWorkControls();

for (const item of document.querySelectorAll('.faq-list details')) {
  item.addEventListener('toggle', () => {
    if (item.open && !reducedMotion.matches) item.querySelector('p').animate([
      { opacity: .15, transform: 'translateY(-4px)' }, { opacity: 1, transform: 'translateY(0)' },
    ], { duration: 220, easing: 'ease-out' });
  });
}
