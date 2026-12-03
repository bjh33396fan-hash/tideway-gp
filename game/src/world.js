// TIDEWAY GP — the race itself, with no drawing and no browser in it: six cars on a
// ribbon of road, laps, positions, drift-charged boost, the rising tide, and rivals that
// stay close. Cars run on the track's own coordinates: s (distance round the lap) and lat
// (offset from the centreline), so a car can never spin out or leave the world — it can
// only run wide, scrape, or get its line wrong. step() advances one fixed step and returns
// what happened as bit flags.
// ROLE: world — race rules, car physics (flood drag, wet grip, the dry line, bumps that cost the chaser), AI rivals that split on the dry line, laps, results.
import { CARS, CAR_COUNT, FIELD, FIELDS, LAPS, OFFTRACK_HALF, RACE, RACES, START, STEP, TRACK_HALF } from './config.js';
import { buildTrack, DRY_LINE } from './track.js';

export const EVENT_LAP = 1;
export const EVENT_FINISH = 2;
export const EVENT_OVERTAKE = 4;

export const PHASE_COUNTDOWN = 'countdown';
export const PHASE_RACING = 'racing';
export const PHASE_FINISHED = 'finished';

/** Lateral slide a car can hold before it runs wide (px/s^2), scaled by each car's grip. */
const LAT_LIMIT = 420;
/** A car's footprint for bumps: nose to tail along the road, side to side across it. */
const CAR_LENGTH = 40;
const CAR_WIDTH = 30;
/** How much cornering grip is left in the flood: ankle-deep, knee-deep. */
const WET_HOLD = [0.86, 0.76];
/** How hard the brakes bite, px/s^2. */
const BRAKE = 640;
/** Steering: lateral px/s at full lock, scaled by speed. */
const STEER_RATE = 165;

function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}

/** Signed bend at s: + means the road turns left, - turns right. */
function signedCurvature(track, s) {
  const a = track.tangentAt(s - 14);
  const b = track.tangentAt(s + 14);
  const cross = a[0] * b[1] - a[1] * b[0];
  const dot = Math.max(-1, Math.min(1, a[0] * b[0] + a[1] * b[1]));
  return (cross < 0 ? -1 : 1) * (Math.acos(dot) / 28);
}

export function createWorld(random) {
  let trackRow = RACES[0];
  let track = buildTrack(trackRow);
  const cars = [];
  for (let i = 0; i < CAR_COUNT; i += 1) {
    cars.push({
      row: CARS[i], s: 0, lat: 0, speed: 0, heading: 0, slide: 0,
      lap: 1, lapStart: 0, bestLap: 0, lastLap: 0, progress: 0,
      finished: false, finishTime: 0, boost: 40, boosting: false,
      drifting: false, offTrack: false, flooded: 0, scraping: false,
      lineOffset: 0, overtakeFlash: 0,
    });
  }
  const skids = [];
  const particles = [];
  const state = {
    cars, skids, particles, trackRow, track,
    phase: PHASE_COUNTDOWN, raceTime: 0, countdown: 0, lights: 0,
    playerRank: CAR_COUNT, playerGapAhead: 0, playerGapBehind: 0,
    tide: 0, jumpStart: false, results: [], winner: null,
    message: '', messageTime: 0, camera: null,
  };

  function gridPlace(car, slot) {
    const row = Math.floor(slot / 2);
    const side = slot % 2 === 0 ? -1 : 1;
    car.s = -16 - row * 72;
    car.lat = side * 15;
    car.speed = 0;
    car.lap = 1;
    car.finished = false;
    car.finishTime = 0;
    car.boost = 0;
    car.progress = car.s;
    car.bestLap = 0;
    car.lastLap = 0;
  }

  /** You, then the five rivals this race's tide table brings to the grid. */
  function fieldRows(row) {
    return [CARS[0], ...FIELDS[row.tideId].map((id) => CARS.find((c) => c.id === id))];
  }

  /** Start race `raceIndex` (a row of RACES: a track, a direction and a tide table). */
  function reset(raceIndex) {
    trackRow = RACES[raceIndex || 0];
    track = buildTrack(trackRow);
    state.trackRow = trackRow;
    state.track = track;
    const rows = fieldRows(trackRow);
    for (let i = 0; i < CAR_COUNT; i += 1) cars[i].row = rows[i];
    // Rivals ahead of the player on the grid; the player starts last and has to race.
    const order = [1, 2, 3, 4, 5, 0];
    for (let slot = 0; slot < CAR_COUNT; slot += 1) {
      const car = cars[order[slot]];
      gridPlace(car, slot);
      car.lineOffset = (random() - 0.5) * 18;
      car.heading = 0;
      car.slide = 0;
    }
    skids.length = 0;
    particles.length = 0;
    state.phase = PHASE_COUNTDOWN;
    state.raceTime = 0;
    state.countdown = 0;
    state.lights = 0;
    state.tide = trackRow.tideLaps[0];
    state.jumpStart = false;
    state.results = [];
    state.winner = null;
    state.message = '';
    state.messageTime = 0;
    state.camera = null;
    updateRanks();
  }

  function progressOf(car) {
    if (car.finished) return LAPS * track.length + 100000 - car.finishTime;
    return (car.lap - 1) * track.length + car.s;
  }

  function updateRanks() {
    const sorted = [...cars].sort((a, b) => progressOf(b) - progressOf(a));
    for (let i = 0; i < sorted.length; i += 1) sorted[i].rank = i + 1;
    state.playerRank = cars[0].rank;
    const me = cars[0];
    const ahead = sorted.find((c) => c.rank === me.rank - 1);
    const behind = sorted.find((c) => c.rank === me.rank + 1);
    state.playerGapAhead = ahead ? (progressOf(ahead) - progressOf(me)) / Math.max(60, me.speed) : 0;
    state.playerGapBehind = behind ? (progressOf(me) - progressOf(behind)) / Math.max(60, behind.speed) : 0;
    state.results = sorted;
  }

  function addParticle(x, y, vx, vy, life, size, color) {
    if (particles.length > 220) particles.shift();
    particles.push({ x, y, vx, vy, life, maxLife: life, size, color });
  }

  function addSkid(x, y, angle, glow) {
    if (skids.length > 420) skids.shift();
    skids.push({ x, y, angle, life: 22, glow });
  }

  function burstSpray(car, x, y, n, color) {
    for (let i = 0; i < n; i += 1) {
      addParticle(x, y, (random() - 0.5) * 120, -40 - random() * 90, 0.5 + random() * 0.4, 2 + random() * 3, color);
    }
  }

  /** The fastest speed a car can carry through the bend at s, from its grip — less in the
   * flood, where the water loosens the tyres. */
  function cornerSpeed(car, s) {
    const k = Math.abs(signedCurvature(track, s));
    if (k < 0.0004) return car.row.topSpeed;
    const wet = track.floodAt(s, state.tide, car.lat);
    const hold = wet === 2 ? WET_HOLD[1] : wet === 1 ? WET_HOLD[0] : 1;
    return Math.min(car.row.topSpeed, Math.sqrt((LAT_LIMIT * car.row.grip * hold) / k));
  }

  /** One AI rival's input for this step: brake early, hold a line, drift the hairpins. */
  function aiInput(car, dt) {
    const ahead = car.s + car.speed * 0.9;
    const want = cornerSpeed(car, ahead);
    const gap = progressOf(cars[0]) - progressOf(car);
    const rubber = 1 + clamp(gap / track.length, -1, 1) * RACE.rubberBand * 10;
    const target = Math.min(car.row.topSpeed * rubber, want);
    const k = signedCurvature(track, car.s + 30);
    let line = clamp(-k * 5200, -22, 22) + car.lineOffset + Math.sin(state.raceTime * 0.7 + car.row.num) * 3;
    // In a flood, the nimble rivals (SABLE the corner hunter, PIP who turns on a coin,
    // KESTREL the dry-line hunter — every number one more than a multiple of four) hunt
    // the dry line on the inside edge; the others hold their racing line and wade — so the
    // tide splits the field.
    if (car.row.num % 4 === 1 && track.floodAt(car.s + 50, state.tide, TRACK_HALF) > 0) line = DRY_LINE[state.tide] - 10;
    const steer = clamp((line - car.lat) / 26, -1, 1);
    const drifting = Math.abs(k) > 0.006 && car.speed > car.row.topSpeed * 0.55;
    return {
      steer,
      throttle: car.speed < target ? 1 : 0,
      brake: car.speed > target * 1.04 ? 1 : 0,
      boost: drifting && car.boost > 60 && random() < 0.02 ? 1 : 0,
      drifting,
    };
  }

  function stepCar(car, input, dt, isPlayer) {
    const wasLap = car.lap;
    const flood = track.floodAt(car.s, state.tide, car.lat);
    car.flooded = flood;
    const offTrack = Math.abs(car.lat) > TRACK_HALF;
    car.offTrack = offTrack;
    // Grip: flood and grass both take speed away; the dry line stays fast.
    let grip = 1;
    if (flood === 1) grip *= RACE.floodGripLap2;
    if (flood === 2) grip *= RACE.floodGripLap3;
    if (offTrack) grip *= RACE.offTrackGrip;
    if (state.jumpStart && isPlayer && state.raceTime < 2) grip *= RACE.jumpStartCut;

    let target = car.row.topSpeed * grip;
    // Slipstream: a car right behind a rival goes a little faster on the straight.
    for (const other of cars) {
      if (other === car) continue;
      const ds = other.s - car.s;
      if (ds > 4 && ds < RACE.draftRange && Math.abs(other.lat - car.lat) < 26) {
        target *= RACE.draftBonus;
        break;
      }
    }
    if (car.boosting) target *= RACE.boostSpeed;

    if (input.brake) car.speed = Math.max(0, car.speed - BRAKE * dt);
    else if (input.throttle) car.speed = Math.min(target, car.speed + car.row.accel * grip * dt);
    else car.speed = Math.max(0, car.speed - 60 * dt);
    // Water drags at the wheels: every moment in the flood bleeds speed, in the bends too.
    if (flood > 0) car.speed *= 1 - (flood === 2 ? RACE.floodDragLap3 : RACE.floodDragLap2) * dt;

    // Cornering: the road pushes the car wide at speed; grip and steering hold it.
    const k = signedCurvature(track, car.s);
    const push = car.speed * car.speed * k;
    // Standing water also loosens the tyres in the bends: a wet car slides wide sooner.
    const hold = LAT_LIMIT * car.row.grip * (flood === 2 ? WET_HOLD[1] : flood === 1 ? WET_HOLD[0] : 1);
    const steerHold = input.steer * STEER_RATE * (0.35 + 0.65 * Math.min(1, car.speed / 200));
    car.lat += (steerHold - push * 0.06) * dt;
    const over = Math.abs(push) - hold;
    car.scraping = false;
    if (over > 0) {
      const out = push > 0 ? 1 : -1;
      car.lat += out * over * 0.028 * dt;
      car.speed *= 1 - (1 - RACE.scrapeSlow) * dt * 4;
      car.scraping = true;
    }
    car.lat = clamp(car.lat, -OFFTRACK_HALF - 6, OFFTRACK_HALF + 6);
    if (Math.abs(car.lat) >= OFFTRACK_HALF + 5) {
      car.lat = clamp(car.lat, -OFFTRACK_HALF - 5, OFFTRACK_HALF + 5);
      car.speed *= 1 - 0.5 * dt;
    }

    // Drift: hard steering at speed slides the tail out, charges boost, paints the road.
    const speedRatio = car.speed / car.row.topSpeed;
    car.drifting = input.drifting === true || (Math.abs(input.steer) > 0.75 && speedRatio > 0.55 && !input.brake);
    if (car.drifting) {
      car.boost = Math.min(100, car.boost + RACE.driftCharge * car.row.drift * dt);
      car.speed *= 1 - (1 - RACE.driftSlow) * dt * 2;
      const [x, y] = track.place(car.s, car.lat);
      const t = track.tangentAt(car.s);
      addSkid(x, y, Math.atan2(t[1], t[0]), isPlayer);
    }
    // Boost: spend the meter for a burst of speed and a flame.
    if (input.boost && car.boost >= RACE.boostMin && !car.boosting) {
      car.boosting = true;
    }
    if (car.boosting) {
      car.boost = Math.max(0, car.boost - RACE.boostDrain * dt);
      if (car.boost <= 0) car.boosting = false;
      const [x, y] = track.place(car.s - 16, car.lat);
      addParticle(x, y, (random() - 0.5) * 40, (random() - 0.5) * 40, 0.3, 4 + random() * 3, '#ff9a3d');
    }

    car.s += car.speed * dt;
    if (car.s >= track.length) {
      car.s -= track.length;
      car.lap += 1;
      const lapTime = state.raceTime - car.lapStart;
      car.lapStart = state.raceTime;
      if (car.lap - 1 <= LAPS && lapTime > 5) {
        car.lastLap = lapTime;
        if (car.bestLap === 0 || lapTime < car.bestLap) car.bestLap = lapTime;
      }
      if (car.lap > LAPS && !car.finished) {
        car.finished = true;
        car.finishTime = state.raceTime;
      }
    }
    // Heading for the drawing: the road's direction, tilted by steering and slide.
    const t = track.tangentAt(car.s);
    const base = Math.atan2(t[1], t[0]);
    car.slide = clamp(car.slide * 0.9 + (car.drifting ? input.steer * 0.45 : 0) * dt * 8, -0.5, 0.5);
    car.heading = base + input.steer * 0.1 + car.slide;
    car.progress = progressOf(car);
    if (car.lap > wasLap) return true;
    return false;
  }

  /** Cars that touch are pushed apart just enough to stop overlapping, and the car behind
   * is held to the speed of the car it ran into — a bump costs the chaser, not the leader,
   * and a pack never glues itself together. */
  function separateCars() {
    const L = track.length;
    for (let i = 0; i < cars.length; i += 1) {
      for (let j = i + 1; j < cars.length; j += 1) {
        const a = cars[i];
        const b = cars[j];
        if (a.finished || b.finished) continue;
        let ds = b.s - a.s;
        if (ds > L / 2) ds -= L;
        if (ds < -L / 2) ds += L;
        if (Math.abs(ds) > CAR_LENGTH || ds === 0) continue;
        const overlap = CAR_WIDTH - Math.abs(a.lat - b.lat);
        if (overlap <= 0) continue;
        const push = a.lat <= b.lat ? -1 : 1;
        a.lat = clamp(a.lat + push * overlap * 0.5, -OFFTRACK_HALF, OFFTRACK_HALF);
        b.lat = clamp(b.lat - push * overlap * 0.5, -OFFTRACK_HALF, OFFTRACK_HALF);
        const [front, back] = ds > 0 ? [b, a] : [a, b];
        if (back.speed > front.speed) back.speed = front.speed * 0.98;
      }
    }
  }

  function sprayAndSparks() {
    for (const car of cars) {
      if (car.speed < 60) continue;
      const [x, y] = track.place(car.s - 14, car.lat);
      if (car.flooded > 0) burstSpray(car, x, y, car.flooded === 2 ? 3 : 1, '#bfe3ff');
      else if (car.offTrack) burstSpray(car, x, y, 1, '#9a8a6a');
      if (car.scraping) {
        addParticle(x, y, (random() - 0.5) * 160, -random() * 120, 0.3, 2 + random() * 2, '#ffd94d');
      }
    }
  }

  /**
   * One fixed step. `input` is the player's { steer, throttle, brake, boost } (all 0/1
   * except steer, -1..1). With `harmless` set (the title screen's backdrop) the cars race
   * on autopilot and nothing counts.
   */
  function step(dt, input, harmless) {
    let events = 0;
    if (state.phase === PHASE_COUNTDOWN) {
      state.countdown += dt;
      const lit = Math.min(3, Math.floor(state.countdown / START.lightHold) + 1);
      state.lights = state.countdown < 3 * START.lightHold ? lit : state.lights;
      if (!harmless && input.throttle && state.countdown < 3 * START.lightHold) {
        state.jumpStart = true;
      }
      if (state.countdown >= 3 * START.lightHold + START.goHold) {
        state.phase = PHASE_RACING;
        state.raceTime = 0;
        for (const car of cars) car.lapStart = 0;
        if (state.jumpStart) {
          state.message = 'JUMP START — SPEED CUT 2s';
          state.messageTime = 2;
        } else {
          state.message = 'GO! GO! GO!';
          state.messageTime = 1.2;
        }
      }
      // Cars creep to the line and hold still while the lights run.
      for (const car of cars) {
        car.speed = Math.max(0, car.speed - 200 * dt);
        car.s += car.speed * dt;
      }
      return events;
    }
    if (state.phase === PHASE_FINISHED) return events;
    state.raceTime += dt;
    // The tide follows the race's tide table, one level per lap of the player's.
    state.tide = trackRow.tideLaps[clamp(cars[0].lap - 1, 0, 2)];
    if (state.messageTime > 0) state.messageTime -= dt;

    const before = cars[0].rank;
    for (let i = 0; i < cars.length; i += 1) {
      const car = cars[i];
      if (car.finished) {
        car.speed = Math.max(60, car.speed - 120 * dt);
        car.s += car.speed * dt;
        if (car.s >= track.length) car.s -= track.length;
        continue;
      }
      const drive = i === 0 ? input : aiInput(car, dt);
      if (stepCar(car, drive, dt, i === 0)) {
        if (i === 0) events |= EVENT_LAP;
        if (car.lap === 2 && i === 0) {
          state.message = 'LAP 2 — THE TIDE IS COMING IN';
          state.messageTime = 2.4;
        }
        if (car.lap === 3 && i === 0) {
          state.message = 'FINAL LAP — THE DRY LINE IS ALL THAT IS LEFT';
          state.messageTime = 2.4;
        }
      }
    }
    separateCars();
    sprayAndSparks();
    updateRanks();
    if (cars[0].rank !== before && cars[0].rank < before) events |= EVENT_OVERTAKE;
    for (let i = skids.length - 1; i >= 0; i -= 1) {
      skids[i].life -= dt;
      if (skids[i].life <= 0) skids.splice(i, 1);
    }
    for (let i = particles.length - 1; i >= 0; i -= 1) {
      const p = particles[i];
      p.life -= dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (p.life <= 0) particles.splice(i, 1);
    }
    if (cars[0].finished) {
      state.phase = PHASE_FINISHED;
      state.winner = state.results[0];
      events |= EVENT_FINISH;
    }
    return events;
  }

  reset(0);
  return { state, reset, step };
}
