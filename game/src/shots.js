// TIDEWAY GP — the screenshot scenes behind ?shot=cover|start|night|finish. Each one
// plays the real rules forward from a fresh race for a fixed time, steered by an autopilot
// that brakes for corners, holds the racing line and drifts the hairpins, so every frame
// is what a real race looks like and the same seed always gives the same frame.
// ROLE: shots — staging the four screenshots from real simulated races; the cover waits for the moment the dry line beats a rival in the flood.
import { RACES, STEP } from './config.js';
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
  let cornerLimit = kAhead < 0.0004 ? me.row.topSpeed : Math.min(me.row.topSpeed, Math.sqrt((420 * me.row.grip) / kAhead));
  // A good player also knows the flood loosens the tyres, and lifts before a wet bend.
  if (track.floodAt(ahead, state.tide, me.lat) > 0) cornerLimit *= state.tide === 2 ? 0.87 : 0.93;
  const kNow = signedCurvature(track, me.s + 30);
  let line = Math.max(-22, Math.min(22, -kNow * 5200));
  // A good player hunts the dry line through the flood.
  if (track.floodAt(me.s + 50, state.tide, 99) > 0 || track.floodAt(me.s, state.tide, 99) > 0) line = state.tide === 2 ? -21 : -16;
  // ...and pulls out of a rival's wake to pass instead of sitting on his bumper.
  const blocker = state.cars.find((car) => car !== me && car.s - me.s > 0 && car.s - me.s < 120 && Math.abs(car.lat - me.lat) < 30);
  if (blocker) line = blocker.lat > 0 ? blocker.lat - 34 : blocker.lat + 34;
  let steer = Math.max(-1, Math.min(1, (line - me.lat) / 26));
  const drifting = Math.abs(kNow) > 0.006 && me.speed > me.row.topSpeed * 0.55;
  if (drifting) steer = Math.max(-1, Math.min(1, steer + (kNow > 0 ? -0.4 : 0.4)));
  return {
    steer,
    throttle: me.speed < cornerLimit ? 1 : 0,
    brake: me.speed > cornerLimit * 1.04 ? 1 : 0,
    boost: me.boost > 40 && kAhead < 0.002 && me.speed > me.row.topSpeed * 0.7 ? 1 : 0,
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
    // Lighthouse Bay on an ebb tide — the grid lines up in knee-deep water on the sea
    // wall under the red lights, so the start shows the tide and the horseshoe too.
    world.reset(RACES.findIndex((r) => r.id === 'lighthouse-ebb'));
    runSteps(world, 1.6, null);
    return { screen: SCREEN_PLAY, best: '' };
  }
  if (name === 'night') {
    // Lap 2 at the docks: wait until the hero reaches the flooded quay with a rival close
    // by, then close in so the neon, the spray and the wheel-to-wheel fight fill the frame.
    world.reset(2);
    const st = world.state;
    let found = false;
    for (let i = 0; i < 200 / STEP && !found; i += 1) {
      world.step(STEP, autopilot(st), false);
      const me = st.cars[0];
      const f = st.track.fraction(me.s);
      const inDocks = st.trackRow.floodZones.some((z) => f >= z[0] && f <= z[1]);
      const rival = st.cars.some((c) => c !== me && Math.abs(c.s - me.s) < 90);
      found = me.lap >= 2 && st.messageTime <= 0 && inDocks && rival && me.speed > 110;
      if (st.phase === PHASE_FINISHED) break;
    }
    if (!found) {
      world.reset(2);
      runSteps(world, 34, autopilot);
      return { screen: SCREEN_PLAY, best: '' };
    }
    const me = st.cars[0];
    const [px, py] = st.track.place(me.s, me.lat);
    const zoom = 1.6;
    st.camera = {
      x: Math.max(640 / zoom, Math.min(1280 - 640 / zoom, px)),
      y: Math.max(64 + 360 / zoom, Math.min(720 - 64 - 360 / zoom, py)),
      zoom,
    };
    return { screen: SCREEN_PLAY, best: '' };
  }
  if (name === 'finish') {
    world.reset(3);
    let events = 0;
    for (let i = 0; i < 240 / STEP; i += 1) {
      events |= world.step(STEP, autopilot(world.state), false);
      if (world.state.phase === PHASE_FINISHED || events & EVENT_FINISH) break;
    }
    return { screen: SCREEN_OVER, best: '' };
  }
  // Cover: lap 2 in the flooded Dip, the moment the tide pays out — the hero on the dry
  // line, a rival close by wading through the flood. Wait for that moment, don't take it
  // early; if it never comes, take a lap-2 drift in the Dip, then any lap-2 pass.
  function tidePays(state) {
    const me = state.cars[0];
    if (me.flooded !== 0 || me.speed < 120) return false;
    const L = state.track.length;
    return state.cars.some((car) => {
      if (car === me || car.flooded === 0) return false;
      let ds = car.s - me.s;
      if (ds > L / 2) ds -= L;
      if (ds < -L / 2) ds += L;
      return Math.abs(ds) < 180 && me.speed - car.speed > 10;
    });
  }
  world.reset(0);
  let guard = 0;
  let staged = false;
  while (guard < 240 / STEP) {
    guard += 1;
    world.step(STEP, autopilot(world.state), false);
    const me = world.state.cars[0];
    if (me.lap >= 2 && world.state.messageTime <= 0 && tidePays(world.state)) {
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
      if (me.lap === 2 && frac > 0.62 && frac < 0.8 && me.drifting && me.speed > 150) {
        staged = true;
        break;
      }
      if (world.state.phase === PHASE_FINISHED) break;
    }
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
  // Close in on the moment: the hero and the nearest rival in the water share the frame,
  // the flood all round them. The focus stays inside the field so no backdrop ever shows.
  const st = world.state;
  const me = st.cars[0];
  let [px, py] = st.track.place(me.s, me.lat);
  const wader = st.cars.filter((c) => c !== me && c.flooded > 0).sort((a, b) => Math.abs(a.s - me.s) - Math.abs(b.s - me.s))[0];
  if (wader && Math.abs(wader.s - me.s) < 200) {
    const [wx, wy] = st.track.place(wader.s, wader.lat);
    px = (px + wx) / 2;
    py = (py + wy) / 2;
  }
  const zoom = 1.5;
  world.state.camera = {
    x: Math.max(640 / zoom, Math.min(1280 - 640 / zoom, px)),
    y: Math.max(64 + 360 / zoom, Math.min(720 - 64 - 360 / zoom, py)),
    zoom,
  };
  return { screen: SCREEN_PLAY, best: '' };
}
