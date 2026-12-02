// TIDEWAY GP — the circuit itself: a closed Catmull-Rom loop through the track's control
// points, resampled by arc length so every car, skid mark and water patch can be placed by
// "how far round the lap" (s, in pixels) instead of by x/y.
// ROLE: track — loop geometry, arc-length lookup, curvature, and the tide's flood zones.
import { TRACK_HALF } from './config.js';

/** Samples per control-point segment; more samples, smoother racing line. */
const SAMPLES_PER_SEGMENT = 24;

function catmullRom(p0, p1, p2, p3, t) {
  const t2 = t * t;
  const t3 = t2 * t;
  return [
    0.5 * (2 * p1[0] + (-p0[0] + p2[0]) * t + (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 + (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3),
    0.5 * (2 * p1[1] + (-p0[1] + p2[1]) * t + (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 + (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3),
  ];
}

/**
 * Build the sampled loop for a track row. Returns the loop length and lookups; all of them
 * wrap, so s = length is the start line again.
 */
export function buildTrack(track) {
  const points = track.points;
  const count = points.length;
  const samples = [];
  for (let i = 0; i < count; i += 1) {
    const p0 = points[(i - 1 + count) % count];
    const p1 = points[i];
    const p2 = points[(i + 1) % count];
    const p3 = points[(i + 2) % count];
    for (let k = 0; k < SAMPLES_PER_SEGMENT; k += 1) {
      samples.push(catmullRom(p0, p1, p2, p3, k / SAMPLES_PER_SEGMENT));
    }
  }
  // Cumulative arc length, one entry per sample, plus the closing length.
  const cum = [0];
  for (let i = 1; i <= samples.length; i += 1) {
    const a = samples[i - 1];
    const b = samples[i % samples.length];
    cum.push(cum[i - 1] + Math.hypot(b[0] - a[0], b[1] - a[1]));
  }
  const length = cum[samples.length];

  function wrap(s) {
    let v = s % length;
    if (v < 0) v += length;
    return v;
  }

  function sampleIndex(s) {
    // Binary search over the cumulative lengths: the last sample at or before s.
    // cum[0] is 0 and cum[N] is the full length, so the index always lands in range.
    const target = wrap(s);
    let lo = 0;
    let hi = samples.length;
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      if (cum[mid] < target) lo = mid + 1;
      else hi = mid;
    }
    return Math.max(0, lo - 1);
  }

  /** Centreline point at distance s round the lap. */
  function pointAt(s) {
    const i = sampleIndex(s);
    const j = (i + 1) % samples.length;
    const span = cum[i + 1] - cum[i] || 1;
    const t = (wrap(s) - cum[i]) / span;
    const a = samples[i];
    const b = samples[j];
    return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
  }

  /** Unit tangent (direction of travel) at distance s. */
  function tangentAt(s) {
    const a = pointAt(s - 2);
    const b = pointAt(s + 2);
    const dx = b[0] - a[0];
    const dy = b[1] - a[1];
    const len = Math.hypot(dx, dy) || 1;
    return [dx / len, dy / len];
  }

  /** Left-hand normal at distance s (points to the inside of a left-hander). */
  function normalAt(s) {
    const t = tangentAt(s);
    return [-t[1], t[0]];
  }

  /** How sharply the road bends at s: 0 on a straight, up to ~1/90 on the hairpins. */
  function curvatureAt(s) {
    const a = tangentAt(s - 14);
    const b = tangentAt(s + 14);
    const dot = Math.max(-1, Math.min(1, a[0] * b[0] + a[1] * b[1]));
    return Math.acos(dot) / 28;
  }

  /** The lap as a fraction, for naming flood zones and the racing line. */
  function fraction(s) {
    return wrap(s) / length;
  }

  /**
   * How deep the water is at s on this lap: 0 dry, 1 shallow (lap 2), 2 deep (lap 3).
   * Lap 1 is always dry — the tide only comes in once the race is under way.
   */
  function floodAt(s, lap) {
    if (lap < 2) return 0;
    const f = fraction(s);
    for (const zone of track.floodZones) {
      if (f >= zone[0] && f <= zone[1]) return lap - 1;
    }
    return 0;
  }

  /** The name of the flood zone at s, or '' when the road is dry there. */
  function floodNameAt(s) {
    const f = fraction(s);
    for (let i = 0; i < track.floodZones.length; i += 1) {
      const zone = track.floodZones[i];
      if (f >= zone[0] && f <= zone[1]) return track.floodNames[i] || '';
    }
    return '';
  }

  /** World point of a car at (s, lateral offset): offset + is left of the racing line. */
  function place(s, lat) {
    const p = pointAt(s);
    const n = normalAt(s);
    return [p[0] + n[0] * lat, p[1] + n[1] * lat];
  }

  return {
    length, pointAt, tangentAt, normalAt, curvatureAt, fraction, floodAt, floodNameAt, place,
    half: TRACK_HALF, samples, cum,
  };
}
