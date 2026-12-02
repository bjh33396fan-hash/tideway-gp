// TIDEWAY GP — the screenshot scenes behind ?shot=cover|start|night|finish. Each one
// plays the real rules forward from a fresh race for a fixed time, steered by an autopilot
// that brakes for corners, holds the racing line and drifts the hairpins, so every frame
// is what a real race looks like and the same seed always gives the same frame.
// ROLE: shots — staging the four screenshots from real simulated races.
import { STEP } from './config.js';
import { EVENT_FINISH, PHASE_FINISHED } from './world.js';
import { SCREEN_OVER, SCREEN_PLAY } from './render.js';

/** How long the autopilot looks ahead when it decides to brake. */
const LOOKAHEAD = 0.9;

function signedCurvature(track, s) {
  const a = track.tangentAt(s - 14);
  const b = track.tangentAt(s + 14);
  const cross = a[0] * b[1] - a[1] * b[0];
  const dot = Math.max(-1, Math.min(1, a[0] * b[0] + a[1] * b[1]));
  return (cross < 0 ? -1 : 1) * (Math.acos(dot) / 28);
}

/** Drive the player's car the way a good player would: brake early, cut the dry line. */
function autopilot(state) {
  const track = state.track;
  const me = state.cars[0];
  const ahead = me.s + me.speed * LOOKAHEAD;
  const kAhead = Math.abs(signedCurvature(track, ahead));
  const cornerLimit = kAhead < 0.0004 ? me.row.topSpeed : Math.min(me.row.topSpeed, Math.sqrt((420 * me.row.grip) / kAhead));
  const kNow = signedCurvature(track, me.s + 30);
  const line = Math.max(-22, Math.min(22, -kNow * 5200));
  let steer = Math.max(-1, Math.min(1, (line - me.lat) / 26));
  const drifting = Math.abs(kNow) > 0.006 && me.speed > me.row.topSpeed * 0.55;
  if (drifting) steer = kNow > 0 ? -1 : 1;
  return {
    steer,
    throttle: me.speed < cornerLimit ? 1 : 0,
    brake: me.speed > cornerLimit * 1.04 ? 1 : 0,
    boost: me.boost > 70 && me.speed > me.row.topSpeed * 0.8 ? 1 : 0,
    drifting,
  };
}

function runSteps(world, seconds, drive) {
  const steps = Math.round(seconds / STEP);
  let events = 0;
  for (let i = 0; i < steps; i += 1) {
    events |= world.step(STEP, drive ? drive(world.state) : { steer: 0, throttle: 0, brake: 0, boost: 0, drifting: false }, false);
    if (world.state.phase === PHASE_FINISHED) break;
  }
  return events;
}

/**
 * Set `world` to the named scene and return the screen to draw over it and the best
 * result to show. Cover: lap 2, mid-drift in the flooded Dip. Start: the grid under
 * three red lights. Night: lap 2 of the neon harbour race, mid-overtake. Finish: the
 * full race played out to the results table.
 */
export function stageShot(name, world) {
  if (name === 'start') {
    world.reset(0);
    runSteps(world, 1.6, null);
    return { screen: SCREEN_PLAY, best: '' };
  }
  if (name === 'night') {
    world.reset(2);
    runSteps(world, 34, autopilot);
    return { screen: SCREEN_PLAY, best: '' };
  }
  if (name === 'finish') {
    world.reset(0);
    let events = 0;
    for (let i = 0; i < 240 / STEP; i += 1) {
      events |= world.step(STEP, autopilot(world.state), false);
      if (world.state.phase === PHASE_FINISHED || events & EVENT_FINISH) break;
    }
    return { screen: SCREEN_OVER, best: '' };
  }
  // Cover: lap 2, drifting in the flooded Dip. Wait for the moment, don't take it early;
  // if the drift never comes, take the first lap-2 pass through the Dip instead.
  world.reset(0);
  let guard = 0;
  let staged = false;
  while (guard < 200 / STEP) {
    guard += 1;
    world.step(STEP, autopilot(world.state), false);
    const me = world.state.cars[0];
    const frac = world.state.track.fraction(me.s);
    if (me.lap === 2 && frac > 0.62 && frac < 0.8 && me.drifting && me.speed > 150) {
      staged = true;
      break;
    }
    if (world.state.phase === PHASE_FINISHED) break;
  }
  if (!staged) {
    world.reset(0);
    guard = 0;
    while (guard < 200 / STEP) {
      guard += 1;
      world.step(STEP, autopilot(world.state), false);
      const me = world.state.cars[0];
      const frac = world.state.track.fraction(me.s);
      if (me.lap === 2 && frac > 0.64 && frac < 0.74) break;
      if (world.state.phase === PHASE_FINISHED) break;
    }
  }
  // Close in on the drift: the cover is the hero mid-slide, a rival at his bumper, the
  // flood all round him. The focus stays inside the field so no backdrop ever shows.
  const me = world.state.cars[0];
  const [px, py] = world.state.track.place(me.s, me.lat);
  const zoom = 1.7;
  world.state.camera = {
    x: Math.max(640 / zoom, Math.min(1280 - 640 / zoom, px)),
    y: Math.max(360 / zoom, Math.min(720 - 360 / zoom, py)),
    zoom,
  };
  return { screen: SCREEN_PLAY, best: '' };
}
