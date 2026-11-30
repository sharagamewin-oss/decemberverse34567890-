import './style.css';
import { createWorld } from './scene.js';
import { firebaseReady } from './firebase.js';
import { onUser, loadMe } from './auth.js';
import { mountBook } from './signup.js';
import { createProfilePage } from './profile.js';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const body = document.body;

const ROUTES = ['home', 'boat', 'wishes', 'twin', 'map', 'profile'];
const VIEW_FOR = { home: 'home', boat: 'near' };

/* ---------- 3D world (with WebGL fallback) ---------- */
let world = null;
try {
  world = createWorld($('#scene'));
  world.onContextLost(() => body.classList.add('no-webgl'));
} catch (err) {
  console.warn('WebGL unavailable, using the CSS starry fallback.', err);
  body.classList.add('no-webgl');
}

/* ---------- Mobile navigation ---------- */
const nav = $('#nav');
const navToggle = $('#navToggle');
function setNav(open) {
  nav.classList.toggle('open', open);
  navToggle.setAttribute('aria-expanded', String(open));
  navToggle.setAttribute('aria-label', open ? 'Close navigation' : 'Open navigation');
}
navToggle.addEventListener('click', (e) => {
  e.stopPropagation();
  setNav(!nav.classList.contains('open'));
});
document.addEventListener('click', (e) => {
  if (!nav.contains(e.target)) setNav(false);
});

/* ---------- Session (who is signed in) ---------- */
const session = { configured: firebaseReady, status: firebaseReady ? 'loading' : 'out', user: null, me: null, error: null };
let syncId = 0;

const profilePage = createProfilePage($('#profileRoot'), {
  openAuth: (mode) => openBook(mode),
  reload: () => sync(session.user),
  accountDeleted: () => { location.hash = '#/home'; },
});

function applySession() {
  $('#beginLabel').textContent = session.status === 'in' ? 'CONTINUE YOUR JOURNEY' : 'BEGIN YOUR JOURNEY';
  world?.setLanternColor(session.me?.profile?.lanternColor || '#F5C66A');
  profilePage.render(session);
}

async function sync(user) {
  const id = ++syncId;
  session.user = user;
  session.error = null;
  if (!user) {
    session.me = null;
    session.status = 'out';
    applySession();
    return;
  }
  session.status = 'loading';
  applySession();
  try {
    session.me = await loadMe(user.uid);
  } catch (err) {
    console.error(err);
    session.me = null;
    session.error = err;
  }
  if (id !== syncId) return;
  session.status = 'in';
  applySession();
}

/* ---------- Sign-up / log-in modal + journey ---------- */
const modal = $('#modal');
const book = $('#book');
const beginBtn = $('#beginBtn');
let journeying = false;

function openBook(mode = 'signup') {
  mountBook(book, {
    mode,
    firebaseReady,
    close: resetJourney,
    done: () => {
      resetJourney();
      if (location.hash !== '#/profile') location.hash = '#/profile';
    },
  });
  modal.hidden = false;
  body.classList.add('modal-open');
}

function resetJourney() {
  const wasOpen = !modal.hidden;
  modal.hidden = true;
  journeying = false;
  body.classList.remove('modal-open', 'is-journeying');
  world?.endJourney();
  if (wasOpen && routeFromHash() === 'home') beginBtn.focus({ preventScroll: true });
}

beginBtn.addEventListener('click', () => {
  if (journeying) return;
  journeying = true;
  body.classList.add('is-journeying');
  const arrive = () => {
    if (session.status === 'in') location.hash = '#/profile';
    else openBook('signup');
  };
  if (world) world.beginJourney(arrive);
  else arrive();
});

// Close on backdrop click only when the press AND release both happen on the backdrop.
let downOnBackdrop = false;
modal.addEventListener('pointerdown', (e) => { downOnBackdrop = e.target === modal; });
modal.addEventListener('click', (e) => { if (downOnBackdrop && e.target === modal) resetJourney(); });

document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    if (!modal.hidden) resetJourney();
    setNav(false);
  }
  if (e.key === 'Tab' && !modal.hidden) {
    const items = $$('button, a[href], input, select, textarea, [tabindex]:not([tabindex="-1"])', modal).filter((el) => !el.disabled);
    if (!items.length) return;
    const first = items[0], lastEl = items[items.length - 1];
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); lastEl.focus(); }
    else if (!e.shiftKey && document.activeElement === lastEl) { e.preventDefault(); first.focus(); }
  }
});

/* ---------- Hash router ---------- */
function routeFromHash() {
  const r = location.hash.replace(/^#\/?/, '').split(/[/?]/)[0];
  return ROUTES.includes(r) ? r : 'home';
}

let firstRender = true;
function render() {
  const route = routeFromHash();
  if (journeying || !modal.hidden) resetJourney();

  body.dataset.route = route;
  $$('.view').forEach((v) => { v.hidden = v.dataset.route !== route; });
  $$('#navlinks a').forEach((a) => {
    if (a.dataset.route === route) a.setAttribute('aria-current', 'page');
    else a.removeAttribute('aria-current');
  });

  world?.setView(VIEW_FOR[route] ?? 'far');
  setNav(false);
  if (route === 'profile') profilePage.render(session);

  if (!firstRender) $('.view:not([hidden]) h1, .view:not([hidden]) h2')?.focus({ preventScroll: true });
  firstRender = false;
}
window.addEventListener('hashchange', render);
render();

if (firebaseReady) onUser(sync);
else applySession();
