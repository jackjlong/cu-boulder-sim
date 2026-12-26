// What a stadium crowd does next. The same sums run here and in the shader, so near and far fans agree. No three.js here.

/** The few sums `rise` needs, for plain numbers here and for shader nodes in the stand. */
export const plain = {
  add: (a: number, b: number) => a + b, sub: (a: number, b: number) => a - b, mul: (a: number, b: number) => a * b, sin: Math.sin, cos: Math.cos,
  max: (a: number, b: number) => Math.max(a, b), step: (e: number, x: number) => (x < e ? 0 : 1), fract: (x: number) => x - Math.floor(x),
  clamp: (x: number, a: number, b: number) => Math.min(b, Math.max(a, x)),
  smoothstep: (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); },
};
export type Sums<T> = { [K in keyof typeof plain]: (...a: (T | number)[]) => T };
export type Mood<T> = { time: T; mood: T; cheer: T; wave: T; waving: T };

/** How far a fan has risen. `luck` and `taste` are steady random numbers, `angle` is the place around the ground, 0 to 1. */
export function rise<T>({ add, sub, mul, sin, cos, max, step, fract, clamp, smoothstep }: Sums<T>, luck: T, taste: T, angle: T, stands: T, { time, mood, cheer, wave, waving }: Mood<T>): T {
  // Now and then a share of the fans, `mood`, gets up.
  const swell = sin(add(mul(time, add(mul(taste, 0.2), 0.22)), mul(luck, 91)));
  const limit = cos(mul(mood, Math.PI));
  const some = mul(smoothstep(limit, add(limit, 0.16), swell), add(0.5, mul(0.5, step(0.45, taste))));
  // A score: nearly everyone, each a little sooner or later.
  const all = mul(clamp(sub(mul(cheer, 1.5), mul(luck, 0.5)), 0, 1), add(0.5, mul(0.5, step(0.12, taste))));
  const behind = fract(sub(wave, add(angle, mul(luck, 0.006))));
  const passing = mul(waving, mul(smoothstep(0, 0.014, behind), sub(1, smoothstep(0.03, 0.055, behind))));
  const up = max(max(mul(stands, 0.5), some), max(all, passing));
  // Raised arms pump, and people sitting shift about.
  const beat = sin(add(mul(time, add(5, mul(luck, 2.4))), mul(taste, 40)));
  const idle = mul(0.03, add(1, sin(add(mul(time, add(0.4, mul(taste, 0.5))), mul(luck, 57)))));
  return clamp(add(sub(up, mul(max(sub(up, 0.5), 0), add(0.16, mul(0.16, beat)))), mul(idle, sub(1, up))), 0, 1);
}
