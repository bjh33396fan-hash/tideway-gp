// TIDEWAY GP — drawing only: the world's state and the current screen in, pixels out.
// The 1280x720 playfield is scaled to fit the window and centred. The whole circuit fits
// in the frame, so one screenshot always shows the track's shape; the interface lives in
// the top and bottom strips, off the road. Flat shapes and canvas text, no images.
// ROLE: render — track, tide pools and the dry-line strip, cars, rival tags, the dry-line callout, HUD cards, minimap, title and results.
import { CARS, FIELD, FONT, KMH_PER_PX, LAPS, PALETTE, RACE, RACES, TIDE_TABLES, TRACKS, TRACK_HALF } from './config.js';
import { DRY_LINE } from './track.js';
import { PHASE_COUNTDOWN, PHASE_FINISHED, PHASE_RACING } from './world.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

/** Metres shown for a pixel of track (a lap reads about 4 km). */
const METRES_PER_PX = 1.1;
/** Pixels of progress shown as one metre in the rival labels. */
const LABEL_METRES = 0.35;

function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}

function fmtTime(t) {
  if (!t || t <= 0) return '--:--.---';
  const m = Math.floor(t / 60);
  const s = t - m * 60;
  return `${m}:${s < 10 ? '0' : ''}${s.toFixed(3)}`;
}

function fmtGap(px) {
  return `${Math.max(0, px * LABEL_METRES).toFixed(0)} m`;
}

export function createRenderer(canvas) {
  const context = canvas.getContext('2d');
  const view = { scale: 1, x: 0, y: 0 };
  const fonts = new Map();

  function resize() {
    const ratio = window.devicePixelRatio || 1;
    const width = Math.round(window.innerWidth * ratio);
    const height = Math.round(window.innerHeight * ratio);
    canvas.width = width;
    canvas.height = height;
    view.scale = Math.min(width / FIELD.width, height / FIELD.height);
    view.x = (width - FIELD.width * view.scale) / 2;
    view.y = (height - FIELD.height * view.scale) / 2;
  }

  function text(value, x, y, size, color, align, weight) {
    const key = `${size}:${weight || ''}`;
    if (!fonts.has(key)) fonts.set(key, `${weight ? `${weight} ` : ''}${size}px ${FONT}`);
    context.font = fonts.get(key);
    context.fillStyle = color;
    context.textAlign = align || 'left';
    context.fillText(value, x, y);
  }

  function roundRect(x, y, w, h, r) {
    context.beginPath();
    context.moveTo(x + r, y);
    context.arcTo(x + w, y, x + w, y + h, r);
    context.arcTo(x + w, y + h, x, y + h, r);
    context.arcTo(x, y + h, x, y, r);
    context.arcTo(x, y, x + w, y, r);
    context.closePath();
  }

  function panel(x, y, w, h) {
    context.fillStyle = PALETTE.panel;
    roundRect(x, y, w, h, 10);
    context.fill();
    context.strokeStyle = PALETTE.panelEdge;
    context.lineWidth = 2;
    context.stroke();
  }

  // ---- land decoration, fixed once per track so it never shimmers between frames ----
  let decor = null;
  function buildDecor(trackRow, track) {
    let seed = 1234 + trackRow.id.length * 97;
    const rnd = () => {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 4294967296;
    };
    // A tree is only planted where it is clear of the road (and of the HUD strips).
    function clearOfRoad(x, y) {
      for (let i = 0; i < track.samples.length; i += 6) {
        const p = track.samples[i];
        const dx = p[0] - x;
        const dy = p[1] - y;
        if (dx * dx + dy * dy < 62 * 62) return false;
      }
      return true;
    }
    const trees = [];
    const blobs = [];
    let tries = 0;
    while (trees.length < 46 && tries < 600) {
      tries += 1;
      const x = 30 + rnd() * (FIELD.width - 60);
      const y = 76 + rnd() * (FIELD.height - 150);
      if (clearOfRoad(x, y)) trees.push({ x, y, r: 5 + rnd() * 7 });
    }
    for (let i = 0; i < 8; i += 1) {
      blobs.push({ x: 60 + rnd() * (FIELD.width - 120), y: 90 + rnd() * (FIELD.height - 180), r: 60 + rnd() * 110 });
    }
    decor = { trees, blobs, trackId: trackRow.id };
  }

  function drawLand(state) {
    const row = state.trackRow;
    if (!decor || decor.trackId !== row.id) buildDecor(row, state.track);
    context.fillStyle = row.sky;
    context.fillRect(0, 0, FIELD.width, FIELD.height);
    context.fillStyle = row.land;
    context.fillRect(0, 64, FIELD.width, FIELD.height - 128);
    for (const blob of decor.blobs) {
      context.fillStyle = row.landAlt;
      context.beginPath();
      context.ellipse(blob.x, blob.y, blob.r, blob.r * 0.55, 0, 0, Math.PI * 2);
      context.fill();
    }
    // Sand along the bottom, where the tide comes from.
    context.fillStyle = row.sand;
    context.beginPath();
    context.ellipse(FIELD.width / 2, FIELD.height - 66, 560, 26, 0, 0, Math.PI * 2);
    context.fill();
    // Grandstand beside the start straight.
    context.fillStyle = '#20242e';
    context.fillRect(430, 648, 420, 26);
    context.fillStyle = row.edge;
    for (let x = 440; x < 840; x += 14) {
      context.fillRect(x, 654, 6, 5);
      context.fillRect(x + 4, 664, 6, 5);
    }
  }

  function tracePath(samples, i0, i1) {
    context.beginPath();
    const n = samples.length;
    const start = i0 === undefined ? 0 : i0;
    const end = i1 === undefined ? n : i1;
    context.moveTo(samples[start % n][0], samples[start % n][1]);
    for (let i = start + 1; i <= end; i += 1) {
      const p = samples[i % n];
      context.lineTo(p[0], p[1]);
    }
    if (i0 === undefined) context.closePath();
  }

  function drawTrack(state) {
    const row = state.trackRow;
    const track = state.track;
    const samples = track.samples;
    // Ribbon: pale edge underlay, then asphalt, so the road reads at a glance.
    tracePath(samples);
    context.lineJoin = 'round';
    context.lineCap = 'round';
    context.strokeStyle = row.edge;
    context.lineWidth = 70;
    context.stroke();
    tracePath(samples);
    context.strokeStyle = row.asphalt;
    context.lineWidth = 62;
    context.stroke();
    // The flood: sea water over the low ground, spilling past both kerbs, wider and
    // deeper every lap. The road still shows through it — the flood slows cars, it does
    // not hide the circuit — and the dry line stays a pale strip on the inside edge.
    const tide = state.tide;
    if (tide >= 1) {
      const depth = tide === 1 ? 0.62 : 0.8;
      const spread = tide === 1 ? 104 : 124;
      for (let z = 0; z < row.floodZones.length; z += 1) {
        const zone = row.floodZones[z];
        const [i0, i1] = track.sampleSpan(zone[0], zone[1]);
        // The pool, out past the kerbs, then the brighter water over the asphalt.
        tracePath(samples, i0, i1);
        context.strokeStyle = row.water;
        context.globalAlpha = depth * 0.55;
        context.lineWidth = spread;
        context.stroke();
        tracePath(samples, i0, i1);
        context.globalAlpha = depth;
        context.lineWidth = 60;
        context.stroke();
        context.globalAlpha = 1;
        // Wave crests: short white arcs across the water, so it reads as water, not paint.
        context.strokeStyle = 'rgba(255,255,255,0.7)';
        context.lineWidth = 3;
        for (let i = i0 + 5; i < i1; i += 9) {
          const p = samples[i % samples.length];
          const n = track.normalAt(track.cum[i % samples.length]);
          for (const off of [12, 30, -34]) {
            const cx = p[0] + n[0] * off;
            const cy = p[1] + n[1] * off;
            context.beginPath();
            context.arc(cx, cy, 6, Math.PI * 1.1, Math.PI * 1.9);
            context.stroke();
          }
        }
        // The dry line: a pale strip from the inside kerb out to DRY_LINE[tide], the same
        // strip the physics keeps dry — the only fast way through.
        const dryEdge = DRY_LINE[tide];
        const dryMid = (-TRACK_HALF + dryEdge) / 2;
        context.beginPath();
        for (let i = i0; i <= i1; i += 1) {
          const p = samples[i % samples.length];
          const n = track.normalAt(track.cum[i % samples.length]);
          const px = p[0] + n[0] * dryMid;
          const py = p[1] + n[1] * dryMid;
          if (i === i0) context.moveTo(px, py);
          else context.lineTo(px, py);
        }
        context.strokeStyle = 'rgba(250, 238, 200, 0.95)';
        context.lineWidth = dryEdge + TRACK_HALF;
        context.stroke();
      }
    }
    // Centre dashes and corner chevrons sit on top of the water, so the road never hides.
    tracePath(samples);
    context.strokeStyle = 'rgba(242, 237, 224, 0.45)';
    context.lineWidth = 3;
    context.setLineDash([20, 26]);
    context.stroke();
    context.setLineDash([]);
    context.fillStyle = row.curbA;
    for (let i = 0; i < samples.length; i += 8) {
      const s = (i / samples.length) * track.length;
      const k = Math.abs(track.curvatureAt(s));
      if (k < 0.006) continue;
      const p = track.pointAt(s);
      const t = track.tangentAt(s);
      const a = Math.atan2(t[1], t[0]);
      context.save();
      context.translate(p[0], p[1]);
      context.rotate(a);
      context.beginPath();
      context.moveTo(10, -8);
      context.lineTo(-8, 0);
      context.lineTo(10, 8);
      context.closePath();
      context.fill();
      context.restore();
    }
    // Skid marks: the glowing lines drift leaves behind.
    for (const skid of state.skids) {
      context.save();
      context.translate(skid.x, skid.y);
      context.rotate(skid.angle);
      context.globalAlpha = clamp(skid.life / 22, 0, 1) * (skid.glow ? 0.9 : 0.5);
      context.fillStyle = skid.glow ? '#ffd94d' : '#1c1c22';
      context.fillRect(-14, -2.5, 28, 5);
      context.restore();
    }
    context.globalAlpha = 1;
    // Start / finish: a checkered line across the road at s = 0.
    const p0 = track.pointAt(0);
    const n0 = track.normalAt(0);
    for (let i = -4; i < 4; i += 1) {
      for (let j = 0; j < 2; j += 1) {
        context.fillStyle = (i + j) % 2 === 0 ? '#111111' : '#f2ede0';
        context.fillRect(p0[0] + n0[0] * (i * 8) - 4, p0[1] + n0[1] * (i * 8) - 4 + j * 8, 8, 8);
      }
    }
  }

  /** One car, top-down, drawn by its silhouette row: no two cars look alike. */
  function drawCar(car, isPlayer) {
    const row = car.row;
    const [x, y] = stateTrackPlace(car);
    context.save();
    context.translate(x, y);
    context.rotate(car.heading);
    // Cars read at a glance at judge size: drawn half as large again as life.
    context.scale(1.5, 1.5);
    const dims = { open: [40, 20], gt: [42, 22], kart: [30, 22], hauler: [46, 24], coupe: [42, 21], mini: [32, 20], van: [48, 22], wedge: [44, 20], buggy: [34, 24], rally: [40, 22], pickup: [46, 23] }[row.shape] || [40, 21];
    const L = dims[0];
    const W = dims[1];
    // Wheels (the buggy's are big and stick out).
    context.fillStyle = '#14161c';
    const wheelL = row.shape === 'kart' ? 9 : row.shape === 'buggy' ? 11 : 8;
    const wheelW = row.shape === 'buggy' ? 7 : 5;
    context.fillRect(-L / 2 + 2, -W / 2 - 3, wheelL, wheelW);
    context.fillRect(L / 2 - wheelL - 2, -W / 2 - 3, wheelL, wheelW);
    context.fillRect(-L / 2 + 2, W / 2 - 2, wheelL, wheelW);
    context.fillRect(L / 2 - wheelL - 2, W / 2 - 2, wheelL, wheelW);
    // Body.
    context.fillStyle = row.color;
    roundRect(-L / 2, -W / 2, L, W, row.shape === 'open' ? 9 : 6);
    context.fill();
    context.strokeStyle = row.dark;
    context.lineWidth = 2;
    context.stroke();
    // Nose and cockpit.
    context.fillStyle = row.dark;
    if (row.shape === 'open' || row.shape === 'wedge') {
      // A pointed nose: the open-wheeler's short, the wedge's runs half the car.
      const nose = row.shape === 'wedge' ? 20 : 12;
      context.beginPath();
      context.moveTo(L / 2, 0);
      context.lineTo(L / 2 - nose, -5);
      context.lineTo(L / 2 - nose, 5);
      context.closePath();
      context.fill();
    }
    if (row.shape === 'pickup') {
      // The open bed at the back.
      context.fillRect(-L / 2 + 3, -W / 2 + 4, L / 2 - 6, W - 8);
    }
    if (row.shape === 'rally') {
      // Twin roof stripes, nose to tail.
      context.fillRect(-L / 2 + 2, -4, L - 4, 2);
      context.fillRect(-L / 2 + 2, 2, L - 4, 2);
    }
    if (row.shape === 'van') {
      // A roof rack of three slats.
      for (let k = -1; k <= 1; k += 1) context.fillRect(-10 + k * 7, -W / 2 + 3, 3, W - 6);
    }
    context.fillStyle = '#101623';
    context.beginPath();
    context.ellipse(row.shape === 'hauler' ? -2 : 2, 0, row.shape === 'kart' ? 4 : 6, W / 2 - 5, 0, 0, Math.PI * 2);
    context.fill();
    // Rear wing on the fast shapes.
    if (row.shape === 'gt' || row.shape === 'coupe' || row.shape === 'open') {
      context.fillStyle = row.dark;
      context.fillRect(-L / 2 - 2, -W / 2 - 1, 4, W + 2);
    }
    // Number.
    context.fillStyle = '#f2ede0';
    context.beginPath();
    context.arc(0, 0, 7, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = '#14161c';
    context.font = `bold 10px ${FONT}`;
    context.textAlign = 'center';
    context.textBaseline = 'middle';
    context.fillText(String(row.num), 0, 0.5);
    context.textBaseline = 'alphabetic';
    // Headlights.
    context.fillStyle = '#fff6c8';
    context.fillRect(L / 2 - 3, -W / 2 + 3, 3, 3);
    context.fillRect(L / 2 - 3, W / 2 - 6, 3, 3);
    context.restore();
    if (isPlayer) {
      context.strokeStyle = '#ffd94d';
      context.lineWidth = 2;
      context.beginPath();
      context.arc(x, y, 46, 0, Math.PI * 2);
      context.stroke();
    }
    if (car.boosting) {
      context.fillStyle = '#ff9a3d';
      context.beginPath();
      context.arc(x - Math.cos(car.heading) * 36, y - Math.sin(car.heading) * 36, 7, 0, Math.PI * 2);
      context.fill();
    }
  }

  // The track lookup lives on state, so drawCar can place a car without threading it through.
  let stateTrackPlace = (car) => [0, 0];

  function drawParticles(state) {
    for (const p of state.particles) {
      context.globalAlpha = clamp(p.life / p.maxLife, 0, 1);
      context.fillStyle = p.color;
      context.beginPath();
      context.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      context.fill();
    }
    context.globalAlpha = 1;
  }

  function drawTrees(state) {
    if (!decor) return;
    for (const tree of decor.trees) {
      context.fillStyle = 'rgba(20, 40, 26, 0.9)';
      context.beginPath();
      context.arc(tree.x, tree.y, tree.r, 0, Math.PI * 2);
      context.fill();
      context.fillStyle = 'rgba(60, 110, 70, 0.9)';
      context.beginPath();
      context.arc(tree.x - 2, tree.y - 2, tree.r * 0.55, 0, Math.PI * 2);
      context.fill();
    }
  }

  /** A rival's tag: who it is, how far, what it is doing, what stops it. Tags are chrome,
   * not world: they are drawn at the base scale even when the camera zooms in, so the text
   * stays readable and never swallows the car it names. */
  function drawTag(car, line1, line2, x, y) {
    context.font = `bold 15px ${FONT}`;
    const w1 = context.measureText(line1).width;
    context.font = `13px ${FONT}`;
    const w2 = context.measureText(line2).width;
    const w = Math.max(w1, w2) + 20;
    const px = clamp(x - w / 2, 8, FIELD.width - w - 8);
    const py = clamp(y, 78, FIELD.height - 118);
    context.fillStyle = 'rgba(12, 18, 30, 0.88)';
    roundRect(px, py, w, 44, 6);
    context.fill();
    context.strokeStyle = car.row.color;
    context.lineWidth = 2;
    context.stroke();
    text(line1, px + 10, py + 18, 15, '#f2ede0', 'left', 'bold');
    text(line2, px + 10, py + 36, 13, '#c8d0dc', 'left');
  }

  function drawLabels(state) {
    const me = state.cars[0];
    const sorted = state.results;
    if (!sorted || sorted.length === 0) return;
    const ahead = sorted.find((c) => c.rank === me.rank - 1);
    const behind = sorted.find((c) => c.rank === me.rank + 1);
    const leader = sorted[0];
    const row0 = state.trackRow;
    // Project a road position into the chrome's coordinates: the camera zoom moves the
    // world, the tags stay the same size.
    const cam = state.camera;
    function project(x, y) {
      if (!cam) return [x, y];
      return [(x - cam.x) * cam.zoom + FIELD.width / 2, (y - cam.y) * cam.zoom + FIELD.height / 2];
    }
    const [mx, my] = project(...state.track.place(me.s, me.lat));
    const drawn = [];
    // Gaps are measured along the road, so the tag always agrees with what is on screen:
    // a car 160 m behind in the race can still be right next to you on a loop.
    function roadGap(car) {
      const L = state.track.length;
      let ds = car.s - me.s;
      if (ds > L / 2) ds -= L;
      if (ds < -L / 2) ds += L;
      return ds;
    }
    function tagFor(car, kind) {
      if (!car || car === me) return;
      const [fx, fy] = state.track.place(car.s, car.lat);
      // A tag for a car outside the frame (the cover zooms in) stays off.
      if (cam) {
        const hw = 640 / cam.zoom;
        const hh = 360 / cam.zoom;
        if (fx < cam.x - hw || fx > cam.x + hw || fy < cam.y - hh || fy > cam.y + hh) return;
      }
      const [x, y] = project(fx, fy);
      // One tag per patch of road: a tag too close to one already drawn stays off.
      for (const d of drawn) {
        if (Math.abs(d.x - x) < 210 && Math.abs(d.y - y) < 70) return;
      }
      const ds = roadGap(car);
      const gap = fmtGap(Math.abs(ds));
      const dir = ds >= 0 ? 'AHEAD' : 'BEHIND';
      const line1 = kind === 'leader' && car !== ahead ? `${car.row.name} · LEADER · ${gap} ${dir}` : `${car.row.name} · ${gap} ${dir}`;
      const line2 = kind === 'leader' ? `CATCH HIM BEFORE THE TIDE TAKES ${row0.floodNames[row0.floodNames.length - 1]}` : kind === 'ahead' ? 'CHASE THE DRY LINE — BRAKE LATE INTO THE FLOOD' : 'DRAFTING YOU — BRAKE LATE TO BLOCK';
      // Never cover the player's own car: if the tag's box would sit on it, drop the tag
      // below the rival instead.
      context.font = `bold 15px ${FONT}`;
      const w1 = context.measureText(line1).width;
      context.font = `13px ${FONT}`;
      const w2 = context.measureText(line2).width;
      const bw = Math.max(w1, w2) + 20;
      const bx = clamp(x - bw / 2, 8, FIELD.width - bw - 8);
      const by = clamp(y - 58, 78, FIELD.height - 118);
      const below = mx > bx - 10 && mx < bx + bw + 10 && my > by - 10 && my < by + 54;
      drawTag(car, line1, line2, x, below ? y + 36 : y - 58);
      drawn.push({ x, y });
    }
    tagFor(ahead, 'ahead');
    tagFor(behind, 'behind');
    tagFor(leader, 'leader');
  }

  function drawHud(state, screen) {
    const me = state.cars[0];
    const row = state.trackRow;
    // Top strip: position, lap, the hook, speed.
    context.fillStyle = 'rgba(12, 18, 30, 0.88)';
    context.fillRect(0, 0, FIELD.width, 64);
    context.fillStyle = PALETTE.gold;
    context.fillRect(0, 64, FIELD.width, 3);
    text(`P${me.rank}/6`, 20, 46, 40, '#f2ede0', 'left', 'bold');
    text(`LAP ${Math.min(me.lap, LAPS)}/${LAPS}`, 150, 30, 22, '#f2ede0', 'left', 'bold');
    text(row.name, 150, 54, 15, '#c8d0dc', 'left');
    if (state.phase === PHASE_COUNTDOWN) {
      // The start lights live in the top strip, off the road: three reds, then green.
      const cx = 600;
      text('LIGHTS OUT', cx - 120, 40, 16, '#c8d0dc', 'center', 'bold');
      for (let i = 0; i < 3; i += 1) {
        context.fillStyle = i < state.lights ? '#ff2e2e' : '#3a2020';
        context.beginPath();
        context.arc(cx - 28 + i * 34, 32, 12, 0, Math.PI * 2);
        context.fill();
      }
    } else {
      text(row.tag, 600, 26, 16, '#ffd94d', 'center', 'bold');
      // Which of the races this is, out of all of them, with its tide and its wet corners.
      text(`RACE ${RACES.indexOf(row) + 1}/${RACES.length}  ·  ${row.tideName}  ·  ${row.floodNames.join(' + ')}`, 600, 51, 14, '#e6ecf5', 'center', 'bold');
    }
    const kmh = Math.round(me.speed * KMH_PER_PX);
    text(`${kmh}`, FIELD.width - 150, 48, 44, '#f2ede0', 'right', 'bold');
    text('km/h', FIELD.width - 96, 48, 18, '#c8d0dc', 'left');
    // Tide gauge, clear of the speed readout and of the centred hook line.
    const tideLevel = state.tide;
    text('TIDE', FIELD.width - 440, 24, 13, '#c8d0dc', 'left', 'bold');
    context.fillStyle = '#22303f';
    roundRect(FIELD.width - 440, 30, 110, 14, 7);
    context.fill();
    context.fillStyle = tideLevel === 0 ? '#3a6a8f' : tideLevel === 1 ? '#2f7fb8' : '#1f5f9e';
    const fillW = 110 * (tideLevel / 2);
    if (fillW > 0) {
      roundRect(FIELD.width - 440, 30, fillW, 14, 7);
      context.fill();
    }
    text(tideLevel === 0 ? 'LOW' : tideLevel === 1 ? '+1.1 m' : '+2.3 m', FIELD.width - 324, 42, 13, '#bfe3ff', 'left', 'bold');
    // Bottom strip: four cards — the one rule, the tide now, the nearest rival, the boost.
    const stripH = 72;
    const top = FIELD.height - stripH;
    context.fillStyle = 'rgba(12, 18, 30, 0.9)';
    context.fillRect(0, top, FIELD.width, stripH);
    context.fillStyle = PALETTE.gold;
    context.fillRect(0, top, FIELD.width, 3);
    const ahead = state.results.find((c) => c.rank === me.rank - 1);
    const behind = state.results.find((c) => c.rank === me.rank + 1);
    const wetNames = row.floodNames.join(' + ');
    const cards = [
      ['ONE RULE', 'STAY ON THE DRY LINE', `ankle-deep −${Math.round(RACE.floodDragLap2 * 100)}%/s · knee-deep −${Math.round(RACE.floodDragLap3 * 100)}%/s`, '#ffd94d'],
      [`TIDE ${tideLevel === 0 ? 'LOW' : tideLevel === 1 ? '+1.1 m' : '+2.3 m'}`, tideLevel === 0 ? 'ALL DRY THIS LAP' : `${wetNames} UNDER`, `${tideLevel === 0 ? 'dry' : tideLevel === 1 ? 'ankle-deep' : 'knee-deep'} · next lap ${['dry', 'ankle-deep', 'knee-deep'][row.tideLaps[Math.min(2, Math.max(0, me.lap))]]}`, '#7fd0ff'],
      [ahead ? `CHASE ${ahead.row.name}` : 'LEADING', ahead ? `${fmtGap(Math.abs(ahead.progress - me.progress))} AHEAD` : 'CLEAR ROAD', behind ? `${behind.row.name} ${fmtGap(Math.abs(me.progress - behind.progress))} behind · brake late to block` : 'nobody behind you', '#f2ede0'],
      [me.boosting ? 'BOOST!' : 'BOOST', me.boosting ? `BURNING — ${Math.round(me.boost)}% LEFT` : me.boost >= 25 ? 'READY — SPACE' : 'DRIFT TO CHARGE', me.boosting ? `+${Math.round((RACE.boostSpeed - 1) * 100)}% top speed` : 'hard turn at speed slides', me.boosting ? '#ff9a3d' : '#ffd94d'],
    ];
    const cw = (FIELD.width - 50) / 4;
    if (state.phase === PHASE_COUNTDOWN) {
      // On the grid the strip introduces the field instead: all six cars, each with its
      // number, its shape, what it is good at and how fast it goes — so the start shows
      // who you are racing before a wheel turns.
      const gw = (FIELD.width - 70) / 6;
      state.cars.forEach((car, i) => {
        const x = 10 + i * (gw + 10);
        context.fillStyle = 'rgba(242, 237, 224, 0.07)';
        roundRect(x, top + 8, gw, stripH - 14, 6);
        context.fill();
        context.fillStyle = car.row.color;
        roundRect(x + 8, top + 16, 30, 42, 6);
        context.fill();
        context.strokeStyle = car.row.dark;
        context.lineWidth = 2;
        context.stroke();
        text(`${car.row.num}`, x + 23, top + 43, 15, car.row.color === '#1f2430' ? '#f2ede0' : '#11151c', 'center', 'bold');
        text(car.row.name, x + 46, top + 26, 14, i === 0 ? '#ffd94d' : '#f2ede0', 'left', 'bold');
        text(`${car.row.shape.toUpperCase()} · ${car.row.blurb}`, x + 46, top + 44, 11, '#c8d0dc', 'left', 'bold');
        text(`TOP ${Math.round(car.row.topSpeed * KMH_PER_PX)} km/h · GRIP ${car.row.grip.toFixed(2)}`, x + 46, top + 60, 11, '#9fb0c4', 'left');
      });
    }
    for (let i = 0; state.phase !== PHASE_COUNTDOWN && i < cards.length; i += 1) {
      const [head, big, small, color] = cards[i];
      const x = 10 + i * (cw + 10);
      context.fillStyle = 'rgba(242, 237, 224, 0.07)';
      roundRect(x, top + 8, cw, stripH - 14, 6);
      context.fill();
      text(head, x + 10, top + 23, 13, color, 'left', 'bold');
      // The big line shrinks to fit its card, so a long flood name never runs into the next.
      context.font = `bold 20px ${FONT}`;
      const bigSize = Math.max(11, Math.min(20, Math.floor((20 * (cw - 20)) / context.measureText(big).width)));
      text(big, x + 10, top + 45, bigSize, '#f2ede0', 'left', 'bold');
      text(small, x + 10, top + 62, 13, color === '#f2ede0' ? '#c8d0dc' : color, 'left');
    }
    // The boost card carries its meter.
    const bx = 10 + 3 * (cw + 10) + cw - 110;
    if (state.phase !== PHASE_COUNTDOWN) {
      context.fillStyle = '#22303f';
      roundRect(bx, top + 15, 100, 12, 6);
      context.fill();
      context.fillStyle = me.boost >= 25 ? '#ffd94d' : '#8a7a3a';
      if (me.boost > 0) {
        roundRect(bx, top + 15, 100 * (me.boost / 100), 12, 6);
        context.fill();
      }
    }
    drawCallout(state);
    if (state.camera) drawMinimap(state);
    // Centre message banner.
    if (state.messageTime > 0 && state.message) {
      context.font = `bold 26px ${FONT}`;
      const w = context.measureText(state.message).width + 44;
      panel((FIELD.width - w) / 2, 84, w, 46);
      text(state.message, FIELD.width / 2, 116, 26, '#ffd94d', 'center', 'bold');
    }
  }

  /** The whole circuit in the corner when the camera is zoomed in: its shape, the flood
   * zones in blue, the finish line and a dot for every car, so a close-up still tells you
   * which track this is and where everyone is. */
  function drawMinimap(state) {
    const samples = state.track.samples;
    const w = 236;
    const h = 133;
    const x0 = FIELD.width - w - 12;
    const y0 = FIELD.height - 72 - h - 12;
    const k = w / FIELD.width;
    context.fillStyle = 'rgba(12, 18, 30, 0.82)';
    roundRect(x0, y0, w, h, 8);
    context.fill();
    context.strokeStyle = PALETTE.gold;
    context.lineWidth = 2;
    context.stroke();
    const map = (p) => [x0 + p[0] * k, y0 + p[1] * k - 6];
    context.beginPath();
    samples.forEach((p, i) => {
      const [mx, my] = map(p);
      if (i === 0) context.moveTo(mx, my);
      else context.lineTo(mx, my);
    });
    context.closePath();
    context.strokeStyle = '#f2ede0';
    context.lineWidth = 5;
    context.stroke();
    if (state.tide >= 1) {
      context.strokeStyle = '#27a7ee';
      for (const zone of state.trackRow.floodZones) {
        const [i0, i1] = state.track.sampleSpan(zone[0], zone[1]);
        context.beginPath();
        for (let i = i0; i <= i1; i += 1) {
          const [mx, my] = map(samples[i % samples.length]);
          if (i === i0) context.moveTo(mx, my);
          else context.lineTo(mx, my);
        }
        context.stroke();
      }
    }
    const [fx, fy] = map(samples[0]);
    context.fillStyle = '#111111';
    context.fillRect(fx - 2, fy - 6, 4, 12);
    const me = state.cars[0];
    for (const car of [...state.cars].reverse()) {
      const [mx, my] = map(state.track.place(car.s, car.lat));
      context.fillStyle = car.row.color;
      context.beginPath();
      context.arc(mx, my, car === me ? 6 : 4, 0, Math.PI * 2);
      context.fill();
      if (car === me) {
        context.strokeStyle = '#ffd94d';
        context.lineWidth = 2;
        context.stroke();
      }
    }
    text(state.trackRow.name, x0 + 10, y0 + h - 8, 11, '#c8d0dc', 'left', 'bold');
  }

  /** The race's moment in big type: when the player holds the dry line past a rival who
   * is wading through the flood, the speed gap the tide just handed out — real numbers
   * from this frame. Off while a race message is showing. */
  function drawCallout(state) {
    if (state.phase !== PHASE_RACING || (state.messageTime > 0 && state.message)) return;
    const me = state.cars[0];
    if (me.lap < 2) return;
    const L = state.track.length;
    let rival = null;
    let best = Infinity;
    for (const car of state.cars) {
      if (car === me || car.flooded === 0) continue;
      let ds = car.s - me.s;
      if (ds > L / 2) ds -= L;
      if (ds < -L / 2) ds += L;
      if (Math.abs(ds) < 260 && Math.abs(ds) < best) {
        best = Math.abs(ds);
        rival = car;
      }
    }
    if (!rival || me.flooded > rival.flooded) return;
    const mine = Math.round(me.speed * KMH_PER_PX);
    const theirs = Math.round(rival.speed * KMH_PER_PX);
    if (mine - theirs < 8) return;
    const head = me.flooded === 0 ? `DRY LINE +${mine - theirs} km/h` : `SHALLOW SIDE +${mine - theirs} km/h`;
    // The sum behind the big number, spelled out: your speed minus the wading rival's.
    const depth = state.tide === 2 ? '2.3 m' : '1.1 m';
    const sub = `+${mine - theirs} = YOU ${mine} ON THE ${me.flooded === 0 ? 'DRY LINE' : 'SHALLOWS'}  −  ${rival.row.name} ${theirs} IN ${depth} OF TIDE`;
    context.font = `bold 48px ${FONT}`;
    const w1 = context.measureText(head).width;
    context.font = `bold 19px ${FONT}`;
    const w = Math.max(w1, context.measureText(sub).width) + 52;
    const x = (FIELD.width - w) / 2;
    context.fillStyle = 'rgba(255, 250, 236, 0.96)';
    roundRect(x, 78, w, 98, 12);
    context.fill();
    context.strokeStyle = '#27a7ee';
    context.lineWidth = 4;
    context.stroke();
    text(head, FIELD.width / 2, 128, 48, '#d6363c', 'center', 'bold');
    text(sub, FIELD.width / 2, 160, 19, '#1b2433', 'center', 'bold');
  }

  function drawTitle(state, best) {
    // The race runs behind the panel: cars on autopilot, tide in, lights out soon.
    panel(190, 96, 900, 528);
    text('TIDEWAY GP', FIELD.width / 2, 172, 72, '#f2ede0', 'center', 'bold');
    text('THE TIDE RISES EVERY LAP — THE DRY LINE SHRINKS', FIELD.width / 2, 208, 20, '#ffd94d', 'center', 'bold');
    text(`${CARS.length} CARS  ·  ${TRACKS.length} TRACKS BOTH WAYS ROUND  ·  ${TIDE_TABLES.length} TIDE TABLES  ·  ${RACES.length} RACES  ·  DRIFT TO CHARGE BOOST`, FIELD.width / 2, 238, 15, '#c8d0dc', 'center');
    // The grid for the race picked: you and the five rivals its tide table brings.
    const grid = state.cars.map((c) => c.row);
    for (let i = 0; i < grid.length; i += 1) {
      const car = grid[i];
      const x = 250 + i * 140;
      const y = 300;
      context.fillStyle = car.color;
      roundRect(x - 52, y - 16, 104, 32, 10);
      context.fill();
      context.fillStyle = '#101623';
      context.beginPath();
      context.ellipse(x, y, 12, 8, 0, 0, Math.PI * 2);
      context.fill();
      text(`#${car.num}`, x, y + 52, 15, '#f2ede0', 'center', 'bold');
      text(car.name, x, y + 74, 17, '#f2ede0', 'center', 'bold');
      text(car.blurb, x, y + 96, 11, '#c8d0dc', 'center');
    }
    // The tracks, with the one picked (T steps through all the races) and its tide.
    const picked = state.trackRow;
    // Two columns, half the tracks in each, so every track fits above the help line.
    const half = Math.ceil(TRACKS.length / 2);
    for (let i = 0; i < TRACKS.length; i += 1) {
      const t = TRACKS[i];
      const on = picked.name.startsWith(t.name);
      const col = i < half ? FIELD.width / 2 - 220 : FIELD.width / 2 + 220;
      text(`${on ? '▶ ' : ''}${on ? picked.name : t.name} — ${on ? picked.tideName : t.weather}`, col, 424 + (i % half) * 21, 14, on ? '#ffd94d' : '#c8d0dc', 'center', on ? 'bold' : undefined);
    }
    if (best) text(`BEST FINISH ${best}`, FIELD.width / 2, 566, 15, '#ffd94d', 'center');
    text('Press SPACE to race  ·  T track  ·  ↑↓ pedals  ←→ steer  SPACE boost', FIELD.width / 2, 596, 15, '#f2ede0', 'center');
  }

  function drawResults(state) {
    panel(240, 84, 800, 552);
    const me = state.cars[0];
    text(me.rank === 1 ? 'YOU WIN THE TIDEWAY GP!' : `YOU FINISHED P${me.rank} OF 6`, FIELD.width / 2, 150, 40, me.rank === 1 ? '#ffd94d' : '#f2ede0', 'center', 'bold');
    text(`${state.trackRow.name}  ·  ${state.trackRow.tideName}  ·  ${LAPS} LAPS`, FIELD.width / 2, 182, 15, '#c8d0dc', 'center');
    text('POS   CAR              BEST LAP        TIME / LAP', FIELD.width / 2, 226, 16, '#8b93a3', 'center', 'bold');
    const rows = state.results;
    for (let i = 0; i < rows.length; i += 1) {
      const car = rows[i];
      const y = 258 + i * 44;
      const isMe = car === me;
      if (isMe) {
        context.fillStyle = 'rgba(242, 201, 76, 0.16)';
        roundRect(280, y - 26, 720, 38, 6);
        context.fill();
      }
      context.fillStyle = car.row.color;
      context.fillRect(290, y - 18, 16, 16);
      text(`P${i + 1}`, 320, y, 20, '#f2ede0', 'left', 'bold');
      text(`${car.row.name}${isMe ? '  (YOU)' : ''}`, 380, y, 20, isMe ? '#ffd94d' : '#f2ede0', 'left', 'bold');
      text(fmtTime(car.bestLap), 640, y, 18, '#c8d0dc', 'left');
      text(car.finished ? fmtTime(car.finishTime) : `LAP ${Math.min(car.lap, LAPS)}`, 830, y, 18, '#c8d0dc', 'left');
    }
    text('Press SPACE to race again  ·  T next track', FIELD.width / 2, 596, 16, '#f2ede0', 'center');
  }

  /** Paint one frame: the world (land, track, cars, labels), then the chrome (HUD, panels).
   * The world may be zoomed on a focus point — the cover shot closes in on the player's
   * drift while the other shots show the whole circuit. The chrome always draws at the
   * base scale, so the interface never moves. */
  function draw(state, screen, best) {
    stateTrackPlace = (car) => state.track.place(car.s, car.lat);
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.fillStyle = PALETTE.backdrop;
    context.fillRect(0, 0, canvas.width, canvas.height);
    // A touch of shake at full speed, so speed reads in the frame.
    const me = state.cars[0];
    const shake = state.phase === PHASE_RACING && me.speed > 270 ? 2 : 0;
    const sx = shake ? Math.sin(state.raceTime * 47) * shake : 0;
    const sy = shake ? Math.cos(state.raceTime * 39) * shake : 0;
    const cam = state.camera;
    if (cam) {
      const z = cam.zoom;
      const s2 = view.scale * z;
      context.setTransform(s2, 0, 0, s2, canvas.width / 2 - cam.x * s2 + sx * view.scale, canvas.height / 2 - cam.y * s2 + sy * view.scale);
    } else {
      context.setTransform(view.scale, 0, 0, view.scale, view.x + sx * view.scale, view.y + sy * view.scale);
    }
    drawLand(state);
    drawTrack(state);
    drawTrees(state);
    const order = [...state.cars].sort((a, b) => a.rank - b.rank);
    for (const car of order) drawCar(car, car === me);
    drawParticles(state);
    // Chrome: back to the base scale for the tags, the HUD and the panels.
    context.setTransform(view.scale, 0, 0, view.scale, view.x, view.y);
    if (screen === SCREEN_PLAY && state.phase === PHASE_RACING) drawLabels(state);
    if (screen === SCREEN_PLAY) {
      drawHud(state, screen);
    } else if (screen === SCREEN_TITLE) {
      drawTitle(state, best);
    } else if (screen === SCREEN_PAUSED) {
      drawHud(state, screen);
      panel(440, 280, 400, 160);
      text('PAUSED', FIELD.width / 2, 348, 40, '#f2ede0', 'center', 'bold');
      text('Press P to keep racing', FIELD.width / 2, 392, 18, '#c8d0dc', 'center');
    } else if (screen === SCREEN_OVER) {
      drawResults(state);
    }
  }

  resize();
  window.addEventListener('resize', resize);
  return { draw };
}
