// TIDEWAY GP — boot and the one loop: input is read every frame, the world advances in
// fixed 1/60 s steps (several in a slow frame, none in a fast one), and the renderer paints
// what is there. The game moves between four screens: title, play, paused and results.
// ?seed=N fixes the race. ?shot=cover|start|night|finish (with &seed=N) stages that scene
// instead of running the loop, paints it twice and sets window.__shotReady for a screenshot.
// ROLE: main — boot, the loop, screens, and the screenshot hook.
import { BEST_KEY, RACES, STEP } from './config.js';
import { createRandom } from './random.js';
import { createWorld, EVENT_FINISH, EVENT_LAP, EVENT_OVERTAKE, PHASE_FINISHED } from './world.js';
import { ACTION_CONFIRM, ACTION_PAUSE, ACTION_TRACK, createInput } from './input.js';
import { createAudio } from './audio.js';
import { createRenderer, SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { stageShot } from './shots.js';

/** The longest frame the loop catches up on; a longer stall (a hidden tab) is dropped. */
const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const world = createWorld(createRandom(seed));
const renderer = createRenderer(canvas);
const audio = createAudio();
// Read-only hook for play-testing (smoke.mjs drives the game through it): the race state,
// nothing that can change the game from outside.
window.tideway = { state: world.state };
let trackIndex = 0;

function readBest() {
  try {
    return window.localStorage.getItem(BEST_KEY) ?? '';
  } catch {
    return '';
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, value);
  } catch {
    // Storage can be off (private windows): the best result then lasts this visit only.
  }
}

function runShot(name) {
  const scene = stageShot(name, world);
  document.title = 'TIDEWAY GP — shot ready';
  let painted = 0;
  function paint() {
    renderer.draw(world.state, scene.screen, scene.best);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas);
  let screen = SCREEN_TITLE;
  let best = readBest();
  let accumulator = 0;
  let last = performance.now();

  // Screen readers (and anyone watching the page's text) hear the screen changes.
  function announce(message) {
    status.textContent = message;
  }

  function startGame() {
    audio.unlock();
    audio.countdown();
    world.reset(trackIndex);
    accumulator = 0;
    screen = SCREEN_PLAY;
    announce(`Racing on ${raceName(trackIndex)}. Three laps, six cars.`);
  }

  /** A race's full name: the track (and REVERSE when run backwards) and its tide. */
  function raceName(i) {
    return `${RACES[i].name}, ${RACES[i].tideName}`;
  }

  function endGame() {
    screen = SCREEN_OVER;
    const me = world.state.cars[0];
    const finish = `P${me.rank} · ${raceName(trackIndex)}`;
    if (!best) {
      best = finish;
      saveBest(best);
    }
    announce(`Finished P${me.rank} of 6 on ${raceName(trackIndex)}. Press Space to race again.`);
  }

  /** T steps through all the races: every track forwards, then backwards, per tide table. */
  function nextTrack() {
    trackIndex = (trackIndex + 1) % RACES.length;
    world.reset(trackIndex);
    announce(`Race ${trackIndex + 1} of ${RACES.length}: ${raceName(trackIndex)}.`);
  }

  function handleActions() {
    const actions = input.takeActions();
    if (actions & ACTION_TRACK && (screen === SCREEN_TITLE || screen === SCREEN_OVER)) nextTrack();
    if (actions & ACTION_CONFIRM && (screen === SCREEN_TITLE || screen === SCREEN_OVER)) startGame();
    else if (actions & ACTION_PAUSE && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    } else if (actions & (ACTION_PAUSE | ACTION_CONFIRM) && screen === SCREEN_PAUSED) {
      screen = SCREEN_PLAY;
      announce('Racing.');
    }
  }

  function step() {
    if (screen === SCREEN_TITLE) {
      // Attract mode: the cars race on autopilot behind the title panel.
      world.step(STEP, { steer: 0, throttle: 1, brake: 0, boost: 0, drifting: false }, true);
      if (world.state.phase === PHASE_FINISHED) world.reset(trackIndex);
      return;
    }
    const drive = input.drive();
    const events = world.step(STEP, drive, false);
    const me = world.state.cars[0];
    audio.update(me.speed / me.row.topSpeed, me.drifting, me.boosting);
    if (events & EVENT_LAP) announce(`Lap ${Math.min(me.lap, 3)} of 3. Position P${me.rank}.`);
    if (events & EVENT_OVERTAKE) announce(`P${me.rank}.`);
    if (events & EVENT_FINISH) endGame();
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    handleActions();
    if (screen === SCREEN_TITLE || screen === SCREEN_PLAY) {
      while (accumulator >= STEP && (screen === SCREEN_TITLE || screen === SCREEN_PLAY)) {
        step();
        accumulator -= STEP;
      }
    } else {
      accumulator = 0;
    }
    renderer.draw(world.state, screen, best);
  }

  // Leaving the tab pauses a running race rather than letting rivals drive off unseen.
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    }
  });

  announce('TIDEWAY GP. Press Space to race. The tide rises every lap.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
