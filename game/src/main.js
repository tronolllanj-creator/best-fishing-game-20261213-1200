import { CONFIG, PALETTE } from './config.js';
import { createRng } from './random.js';
import { createWorld, step, startDay, EVENT } from './world.js';
import { createInput } from './input.js';
import { createRenderer, SCREEN_TITLE, SCREEN_PLAY, SCREEN_PAUSED, SCREEN_LEDGER } from './render.js';
import { stageShot } from './shots.js';
import { createAudio } from './audio.js';

// One canvas, one status line, one loop.
const canvas = document.getElementById('game');
const status = document.getElementById('status');
const ctx = canvas.getContext('2d');
const renderer = createRenderer(ctx);
const audio = createAudio(canvas);
const input = createInput(canvas);

// Parse ?seed=N and ?shot=start|play|rush|end from the URL.
const params = new URLSearchParams(window.location.search);
const seed = params.has('seed') ? parseInt(params.get('seed'), 10) || 0 : (Math.random() * 1e9) | 0;
const shot = params.get('shot');
const rng = createRng(seed);
const state = createWorld(rng, seed);

// Best coins-earned day, persisted.
function loadBest() {
  try { return parseInt(localStorage.getItem('tidebell_best') || '0', 10) || 0; }
  catch (e) { return 0; }
}
function saveBest(n) {
  try { localStorage.setItem('tidebell_best', String(n)); } catch (e) {}
}
let best = loadBest();

// Surface an error for the screenshot harness.
window.onerror = function (msg) {
  window.__shotError = String(msg);
  return false;
};

function setScreen(name) {
  if (status) status.textContent = name;
}

// Map a world event to an audio cue.
function playCue(ev) {
  if (ev === EVENT.cast) audio.cast();
  else if (ev === EVENT.plop) audio.plop();
  else if (ev === EVENT.bite) audio.chime();
  else if (ev === EVENT.hook) audio.reel();
  else if (ev === EVENT.catch) audio.coin();
  else if (ev === EVENT.snap) audio.snap();
  else if (ev === EVENT.escape) audio.escape();
  else if (ev === EVENT.splash) audio.splash();
  else if (ev === EVENT.buy) audio.buy();
  else if (ev === EVENT.dayEnd) audio.bell();
}

// Static screenshot: stage a scene, paint twice, freeze.
function runShot() {
  const r = stageShot(state, shot, rng);
  setScreen(SCREEN_TITLE);
  renderer.draw(state);
  renderer.draw(state);
  window.__shotReady = true;
  // No animation loop when shot is requested.
  console.log('Tidebell shot staged:', shot);
}

// Fixed-timestep loop.
const STEP = 1 / 60;
let acc = 0;
let last = (typeof performance !== 'undefined' ? performance.now() : 0);

function animate() {
  if (!window.__shotReady) requestAnimationFrame(animate);
  const now = (typeof performance !== 'undefined' ? performance.now() : last);
  let frame = (now - last) / 1000;
  last = now;
  if (frame > 0.25) frame = 0.25; // clamp big gaps
  acc += frame;

  let firstStep = true;
  while (acc >= STEP) {
    acc -= STEP;
    const snap = input.snapshot();
    const holdRelease = snap.hold && !state.prevHold;
    const act = {
      aim: snap.aim,
      aimAngle: snap.aimAngle,
      hold: snap.hold,
      press: firstStep ? (snap.press || holdRelease) : false,
      buy: firstStep ? snap.buy : -1
    };
    const events = step(state, act, STEP);
    for (const ev of events) playCue(ev);

    // Confirm/pause/restart/mute act once per frame.
    if (firstStep) {
      for (const name of ['confirm', 'pause', 'restart', 'mute']) {
        if (input.takeAction(name)) handleAction(name);
      }
      if (state.phase !== 'play' && snap.hold) state.prevHold = snap.hold;
    }
    firstStep = false;

    // Best day persistence.
    if (events.indexOf(EVENT.dayEnd) >= 0) {
      if (state.coinsEarned > best) { best = state.coinsEarned; saveBest(best); }
    }
  }

  setScreen(state.phase);
  renderer.draw(state);
}

function handleAction(name) {
  if (name === 'mute') { audio.setMuted(!audio.muted); return; }
  if (name === 'pause') {
    if (state.phase === 'play') state.phase = 'paused';
    else if (state.phase === 'paused') state.phase = 'play';
    return;
  }
  if (name === 'restart') { startDay(state); return; }
  if (name === 'confirm') {
    if (state.phase === 'title') { state.phase = 'play'; }
    else if (state.phase === 'ledger') { startDay(state); state.phase = 'play'; }
  }
}

// Screenshot staging freezes one scene; otherwise the day loop runs from the title.
if (shot) {
  runShot();
} else {
  setScreen(state.phase);
  requestAnimationFrame(animate);
}
