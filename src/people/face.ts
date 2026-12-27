import { float, Fn, smoothstep, vec3 } from "three/tsl";
import type { Node } from "three/webgpu";

// Faces. One head is carved for each build, and sixteen numbers bend it into a person of their own. Hair, hats and glasses lie on
// the same resting head, so they follow every change.

type F = Node<"float">;
type V3 = Node<"vec3">;
type V4 = Node<"vec4">;

/** What makes a face. Most run from -1 to 1 with 0 in the middle of ordinary faces. */
export type Face = {
  jaw: number; chin: number; noseWide: number; noseLong: number;
  cheek: number; lips: number; eyes: number; long: number;
  width: number; brow: number;
  /** 0 is 18 years old and 1 is 60. */
  age: number;
  /** 0 shaved to 1 a dark shadow of beard. */
  stubble: number;
  freckles: number;
  /** Which colour of iris, see `irises`. */
  iris: number;
  /** -0.3 stern to 1 a smile. */
  smile: number;
};
export const irises = [0x1d110a, 0x3a2212, 0x5a4020, 0x5c5a34, 0x51636a, 0x4b6c88] as const;

const f = (jaw: number, chin: number, noseWide: number, noseLong: number, cheek: number, lips: number, eyes: number, long: number, width: number, brow: number): Partial<Face> => ({ jaw, chin, noseWide, noseLong, cheek, lips, eyes, long, width, brow });
/** Ordinary, made-up faces. Everyone starts from one of these and is then changed a little. None is drawn after a real person. */
export const faces: Record<"m" | "f", Partial<Face>[]> = {
  m: [
    f(0.7, 0.7, -0.2, 0.1, -0.3, -0.3, -0.3, 0.2, 0.2, 0.8), f(-0.7, -0.3, -0.5, 0.7, -0.7, -0.5, 0.2, 0.9, -0.7, 0.2), f(0.3, -0.5, 0.8, -0.4, 0.9, 0.5, 0.0, -0.8, 0.8, -0.2), f(-0.1, 0.4, 0.9, 0.2, 0.0, 1.0, 0.3, 0.3, 0.0, 0.3),
    f(-0.5, 0.1, 0.1, -0.6, 0.4, 0.1, -0.5, -0.2, 0.4, -0.6), f(1.0, 0.2, 0.4, 0.9, 0.3, -0.7, -0.6, -0.1, 0.6, 1.0),
  ],
  f: [
    f(-0.6, -0.2, -0.5, -0.4, 0.4, 0.3, 0.7, -0.2, -0.2, -0.5), f(0.2, 0.3, -0.1, 0.6, -0.5, -0.2, 0.1, 0.8, -0.5, 0.1), f(0.4, -0.5, 0.6, -0.5, 1.0, 0.5, 0.2, -0.8, 0.7, -0.4), f(-0.3, 0.2, 0.8, 0.1, 0.2, 1.0, 0.5, 0.1, 0.1, -0.1),
    f(-0.9, 0.6, -0.3, 0.3, -0.3, -0.4, 0.3, 0.4, -0.6, 0.2), f(0.7, 0.1, 0.2, -0.1, 0.1, 0.0, -0.4, 0.0, 0.4, 0.3),
  ],
};
export const plainFace: Face = { jaw: 0, chin: 0, noseWide: 0, noseLong: 0, cheek: 0, lips: 0, eyes: 0, long: 0, width: 0, brow: 0, age: 0.1, stubble: 0, freckles: 0, iris: 1, smile: 0.1 };

/** An S-curve with no kink where it starts or ends. A plain smoothstep leaves a faint line across the cheeks there. */
const eased = (from: number, to: number, x: F) => { const t = x.sub(from).div(to - from).clamp(0, 1); return t.mul(t).mul(t).mul(t.mul(t.mul(6).sub(15)).add(10)) as unknown as F; };
const away = (p: V3, x: number, y: number, z: number, rx: number, ry: number, rz: number) => p.sub(vec3(x, y, z)).div(vec3(rx, ry, rz)).length().pow2().negate().exp() as unknown as F;

/**
 * Where a point of the resting head goes for a face. `a` is jaw, chin, nose width, nose length. `b` is cheek, lips, eyes, length.
 * `c` is width, brow, and two that only change colours. `smile` and `open` are the expression.
 */
export const bendFace = Fn(([at, a, b, c, smile, open]: [V3, V4, V4, V4, F, F]) => {
  const side = at.x.sign().toVar(), p = vec3(at.x.abs(), at.yz).toVar();
  // Nothing below the throat moves, so the neck still meets the collar.
  const free = smoothstep(1.5, 1.545, p.y).toVar(), low = eased(1.646, 1.556, p.y as unknown as F).mul(free).toVar();
  const ahead = smoothstep(0.03, -0.04, p.z);
  const move = vec3(0).toVar();
  move.x.addAssign(p.x.mul(c.x.mul(0.05).mul(free).add(a.x.mul(0.115).mul(low))));
  const chin = away(p, 0, 1.536, -0.08, 0.03, 0.022, 0.034);
  move.addAssign(vec3(p.x.mul(a.x).mul(0.12), a.y.mul(-0.005), a.y.mul(-0.0055)).mul(chin));
  const nose = away(p, 0, 1.604, -0.103, 0.021, 0.013, 0.022), ridge = away(p, 0, 1.622, -0.1, 0.012, 0.021, 0.024);
  move.x.addAssign(p.x.mul(a.z).mul(0.27).mul(nose));
  move.addAssign(vec3(0, a.w.mul(-0.0022), a.w.mul(-0.0042)).mul(nose.max(ridge.mul(0.9))));
  move.z.addAssign(c.y.mul(-0.0034).mul(away(p, 0.02, 1.656, -0.088, 0.026, 0.011, 0.02)));
  const cheek = away(p, 0.049, 1.594, -0.058, 0.02, 0.022, 0.03);
  move.addAssign(vec3(0.0052, 0, -0.0026).mul(b.x).mul(cheek));
  const mouth = away(p, 0, 1.5708, -0.092, 0.021, 0.0095, 0.018).toVar();
  move.addAssign(vec3(0, p.y.sub(1.5712).mul(0.26), -0.0021).mul(b.y).mul(mouth));
  move.y.addAssign(p.y.sub(1.662).min(0).mul(b.w).mul(0.062).mul(free));
  // Fill the pit where the carved furrow of the mouth ends, past the corners of the lips.
  move.z.subAssign(away(p, 0.0305, 1.571, -0.082, 0.0046, 0.004, 0.02).mul(0.00012));
  // Expression: corners of the mouth out and up, cheeks up, and the jaw down.
  const corner = away(p, 0.0235, 1.5712, -0.084, 0.0125, 0.0125, 0.02), apple = away(p, 0.04, 1.599, -0.078, 0.018, 0.013, 0.024);
  move.addAssign(vec3(0.0034, 0.0042, 0.0012).mul(corner).add(vec3(0.001, 0.0018, -0.0026).mul(apple)).mul(smile));
  move.y.addAssign(open.mul(-0.0085).mul(smoothstep(1.5735, 1.563, p.y)).mul(free).mul(ahead));
  const q = p.add(move);
  return vec3(q.x.mul(side), q.yz);
});

/** A mouth that talks: how far open it is at a moment. */
export const chatter = (seconds: F, seed: F) => {
  const t = seconds.add(seed.mul(61));
  const word = t.mul(9.1).sin().mul(0.5).add(t.mul(13.7).sin().mul(0.5)).abs();
  // Pauses between sentences.
  return word.mul(smoothstep(-0.25, 0.25, t.mul(0.9).sin().add(t.mul(2.3).sin().mul(0.5)))) as unknown as F;
};
/** Eyelids: 1 for the moment they are shut. They fall fast and rise slower, never on a steady beat. */
export const blink = (seconds: F, seed: F) => {
  const every = float(3.1).add(seed.mul(2.7)), at = seconds.add(seed.mul(97)), turn = at.div(every).floor();
  const late = turn.mul(0.618).add(seed).fract().mul(every).mul(0.6), t = at.mod(every).sub(late);
  return smoothstep(0.0, 0.07, t).mul(smoothstep(0.28, 0.1, t)) as unknown as F;
};
