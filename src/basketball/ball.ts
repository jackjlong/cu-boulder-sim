// The flight of a free throw. Plain numbers, so tests can run it. The frame is the shooter's: `x` to the right,
// `y` up from the ground at the shooter's feet, `f` forward. Metres and seconds.

export type V = { x: number; y: number; f: number };

/** A regulation rim 3.05 m up, its centre 4.19 m from the shooter as from a free throw line. */
export const RIM = { f: 4.19, y: 3.05, r: 0.2286, tube: 0.011 };
/** The face of the backboard, and its lower edge, width and height. */
export const BOARD = { f: RIM.f + 0.375, low: 2.9, width: 1.22, height: 0.8 };
export const BALL_R = 0.12;
/** Where the ball leaves the hand. */
export const RELEASE: V = { x: 0.07, y: 2.08, f: 0.32 };
/** The power that drops the ball in the middle of the rim, and how far either side still counts as green. */
export const SWEET = 0.68;
export const GREEN = 0.07;

const GRAVITY = 9.81;
const RISE = (60 * Math.PI) / 180;
/** Change in speed per unit of power. */
const SPREAD = 0.09;
const STEP = 1 / 480;

export type Hit = "rim" | "board" | "ground";
export type Shot = {
  p: V;
  v: V;
  seconds: number;
  remainder: number;
  /** Known once the ball drops through the rim or can no longer do so. */
  result?: "made" | "missed";
  touched: boolean;
  hits: Hit[];
  done: boolean;
};

// Speed that carries the ball from the hand to the middle of the rim with no drag.
const flat = Math.hypot(RIM.f - RELEASE.f, RELEASE.x);
const IDEAL = Math.sqrt((GRAVITY * flat * flat) / (2 * Math.cos(RISE) ** 2 * (flat * Math.tan(RISE) - (RIM.y - RELEASE.y))));

export function shoot(power: number): Shot {
  // The small shift puts the clean swish, not just any basket, in the middle of the green.
  const off = Math.max(0, Math.min(1, power)) - SWEET + 0.018;
  // Outside the target range the speed changes more sharply.
  const speed = IDEAL * (1 + off * SPREAD + Math.sign(off) * Math.max(0, Math.abs(off) - GREEN - 0.018) * 0.8);
  const level = speed * Math.cos(RISE);
  return {
    p: { ...RELEASE },
    // Aimed from the hand at the middle of the rim.
    v: { x: (-RELEASE.x / flat) * level, y: speed * Math.sin(RISE), f: ((RIM.f - RELEASE.f) / flat) * level },
    seconds: 0, remainder: 0, touched: false, hits: [], done: false,
  };
}

/** Push the ball out along `n` and turn back the part of its speed that goes in. */
function bounce(s: Shot, n: V, depth: number, spring: number, grip: number, what: Hit) {
  const { p, v } = s;
  p.x += n.x * depth; p.y += n.y * depth; p.f += n.f * depth;
  const into = v.x * n.x + v.y * n.y + v.f * n.f;
  if (into >= 0) return;
  if (into < -0.5) s.hits.push(what);
  for (const k of ["x", "y", "f"] as const) v[k] = (v[k] - into * n[k]) * grip - into * n[k] * spring;
}

function step(s: Shot) {
  const { p, v } = s, oldY = p.y;
  v.y -= GRAVITY * STEP;
  p.x += v.x * STEP; p.y += v.y * STEP; p.f += v.f * STEP;
  s.seconds += STEP;

  // The rim: the nearest point of the ring, as a small ball.
  const ax = p.x, af = p.f - RIM.f, out = Math.hypot(ax, af) || 1e-6;
  const dx = ax - (ax / out) * RIM.r, dy = p.y - RIM.y, df = af - (af / out) * RIM.r;
  const d = Math.hypot(dx, dy, df) || 1e-6, near = BALL_R + RIM.tube;
  if (d < near) {
    s.touched = true;
    bounce(s, { x: dx / d, y: dy / d, f: df / d }, near - d, 0.45, 0.9, "rim");
  }
  // The backboard.
  if (p.f > BOARD.f - BALL_R && p.f < BOARD.f && Math.abs(p.x) < BOARD.width / 2 && p.y > BOARD.low && p.y < BOARD.low + BOARD.height) {
    s.touched = true;
    bounce(s, { x: 0, y: 0, f: -1 }, p.f - (BOARD.f - BALL_R), 0.3, 0.92, "board");
  }
  // Through the ring from above. The net takes most of the speed.
  if (!s.result && v.y < 0 && oldY >= RIM.y && p.y < RIM.y && Math.hypot(p.x, p.f - RIM.f) < RIM.r - 0.03) {
    s.result = "made";
    v.x *= 0.2; v.f *= 0.2; v.y *= 0.45;
  }
  if (p.y < BALL_R) {
    bounce(s, { x: 0, y: 1, f: 0 }, BALL_R - p.y, 0.72, 0.85, "ground");
    s.result ??= "missed";
    if (Math.abs(v.y) < 0.6) v.y = 0;
  }
  // Well below the rim and falling, it cannot go in any more.
  if (!s.result && v.y < 0 && p.y < RIM.y - 0.5) s.result = "missed";
  if (s.seconds > 3.2) { s.result ??= "missed"; s.done = true; }
}

/** Move the ball on. `hits` holds what it touched during this call. */
export function fly(s: Shot, dt: number) {
  s.hits.length = 0;
  s.remainder += dt;
  while (s.remainder >= STEP && !s.done) { step(s); s.remainder -= STEP; }
  return s;
}

/** The power meter while the key is held: it rises, falls and rises again. */
export const FILL = 1.15;
export function powerAt(seconds: number) {
  const t = (seconds / FILL) % 2;
  return t < 1 ? t : 2 - t;
}
