import './homepage.js';
import './forms.js';

const studio = document.querySelector('#studio');
const art = document.querySelector('#art');
const canvas = document.querySelector('#receptionist');
const call = document.querySelector('#call');
const callLabel = call.querySelector('span');
const status = document.querySelector('#status span');
const speaker = document.querySelector('#speaker');
const line = document.querySelector('#line');
const motion = document.querySelector('#motion');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');

const preview = ['Ready', 'Call preview', 'A customer would like to book a visit.'];
const script = [
  [0, 'ringing', 'Ringing', 'Incoming call', 'Connecting the caller…'],
  [1250, 'listening', 'Listening', 'Caller', 'Hi, could someone come by on Friday?'],
  [3900, 'speaking', 'Responding', 'Receptionist', 'I can take your details and ask the team to confirm a time for Friday.'],
  [8200, 'complete', 'Call complete', 'Demo summary', 'Request recorded for a Friday visit. A team member still needs to confirm.'],
];

let state = 'ready';
let timers = [];
let scene;
let sceneLoad;
let paused = false;
let contextLost = false;
let inView = true;

function show(next, label, who, message) {
  state = next;
  studio.dataset.state = next;
  status.textContent = label;
  speaker.textContent = who;
  line.textContent = message;
  const active = !['ready', 'complete'].includes(next);
  call.dataset.active = String(active);
  callLabel.textContent = active ? 'End demo call' : next === 'complete' ? 'Replay demo call' : 'Start demo call';
  scene?.setState(next);
}

function setPaused(value) {
  paused = value;
  studio.dataset.paused = String(value);
  motion.setAttribute('aria-pressed', String(value));
  const label = value ? 'Resume animation' : 'Pause animation';
  motion.setAttribute('aria-label', label);
  motion.title = label;
  scene?.setPaused(value || reducedMotion.matches || contextLost || !inView);
}

function setSceneVisible(visible) {
  studio.dataset.live = String(visible);
  canvas.hidden = !visible;
  motion.hidden = !visible;
  studio.querySelector('.poster').hidden = visible;
}

async function enableScene() {
  if (reducedMotion.matches || contextLost) return;
  try {
    sceneLoad ??= import('./receptionist.js').then(({ mountReceptionist }) => mountReceptionist(canvas, art));
    scene = await sceneLoad;
    scene.setState(state);
    syncMotionPreference();
  } catch {
    setSceneVisible(false);
  }
}

function syncMotionPreference() {
  if (scene) {
    setSceneVisible(!reducedMotion.matches && !contextLost);
    setPaused(paused);
  } else if (!reducedMotion.matches && !contextLost) {
    void enableScene();
  }
}

call.addEventListener('click', () => {
  timers.forEach(clearTimeout);
  timers = [];
  if (!['ready', 'complete'].includes(state)) {
    show('ready', 'Call ended', ...preview.slice(1));
    return;
  }
  const [[, ...first], ...rest] = script;
  show(...first);
  timers = rest.map(([time, ...view]) => setTimeout(() => show(...view), time));
});

motion.addEventListener('click', () => setPaused(!paused));
reducedMotion.addEventListener('change', syncMotionPreference);
canvas.addEventListener('webglcontextlost', (event) => {
  event.preventDefault();
  contextLost = true;
  syncMotionPreference();
});
canvas.addEventListener('webglcontextrestored', () => {
  contextLost = false;
  syncMotionPreference();
});

show('ready', ...preview);
document.documentElement.dataset.ready = 'true';

if ('IntersectionObserver' in window) {
  const observer = new IntersectionObserver(([entry]) => {
    inView = entry.isIntersecting;
    if (inView || scene) syncMotionPreference();
  }, { rootMargin: '140px' });
  observer.observe(studio);
} else {
  syncMotionPreference();
}
