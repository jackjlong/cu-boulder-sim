import { block, facing, paintedRail, railing, ramp, turnedShaft, type Part, type Pt } from "../kit/index.ts";
import { awning, charcoal, creamBrick } from "./kit.ts";
import { step } from "./plan.ts";

// Open steel stairs against the west walls. The inventory locates the
// upper doors. The lengths of the runs and the landing sizes are estimates.
export function outsideStair(x: number, z: number, top: number, end: number, bottom: number, count: number): Part {
  return site => {
    const { sink, low } = site;
    const sign = Math.sign(end - z), length = Math.abs(end - z), landing = 1.55;
    const tread = (length - landing) / count, rise = (top - bottom) / count;
    const f = facing(x, 0, z, sign > 0 ? 180 : 0);
    const box = (a: number, b: number, c: number, d: number): Pt[] =>
      [[x + a, z + sign * c], [x + b, z + sign * c], [x + b, z + sign * d], [x + a, z + sign * d]];
    const index = (pz: number) => Math.max(0, ((pz - z) * sign - landing) / tread);
    site.step(box(-0.76, 0.76, 0, length), (_, pz) => top - index(pz) * rise,
      (_, pz) => top - Math.ceil(index(pz)) * rise);
    low(box(-0.79, -0.7, 0, length));
    low(box(-0.75, 0.75, -0.04, 0.04));
    block(sink, "metal", f, [-0.76, 0.76], [top - 0.13, top], [0, landing], { back: true });
    for (const w of [0.07, landing - 0.07])
      block(sink, "metal", f, [-0.74 * sign - 0.04, -0.74 * sign + 0.04], [bottom - 1, top], [w - 0.04, w + 0.04], { back: true });
    if (sink.far) {
      sink.face("metal", [f.at(-0.75, top, landing), f.at(0.75, top, landing), f.at(0.75, bottom, length), f.at(-0.75, bottom, length)], [0, 1, 0]);
      return;
    }
    for (let i = 0; i < count; i++) {
      const y = top - (i + 1) * rise, w = landing + i * tread;
      block(sink, "metal", f, [-0.74, 0.74], [y - 0.05, y], [w, w + tread + 0.015], { back: true });
    }
    for (const s of [-1, 1]) {
      const u = s * 0.73;
      sink.face("metal", [f.at(u, top, landing), f.at(u, top - 0.26, landing), f.at(u, bottom - 0.26, length), f.at(u, bottom, length)], [s * sign, 0, 0]);
    }
    railing({ path: [[x + 0.72, top, z], [x - 0.72, top, z], [x - 0.72, top, z + sign * landing], [x - 0.72, bottom, end]], stops: false })(site);
  };
}

const brass = paintedRail(0xb89a66);

// A table and two narrow chairs behind the rail. Count and spacing are
// estimates. Feet follow the grade unless they stand on a level platform.
export function seating(xs: number[], z: number, platform?: number): Part {
  return ({ sink, low }) => {
    const floor = (x: number) => platform ?? step([x, z]);
    for (const x of xs) {
      low([[x - 0.85, z - 0.38], [x + 0.85, z - 0.38], [x + 0.85, z + 0.38], [x - 0.85, z + 0.38]]);
      if (sink.far) continue;
      turnedShaft(sink, "metal", [x, floor(x), z], [[0, 0.25], [0.04, 0.25], [0.08, 0.04], [0.71, 0.04], [0.71, 0.38], [0.75, 0.38]], 12, true);
      for (const s of [-1, 1]) {
        const seat = x + 0.62 * s, f = facing(seat, floor(seat), z, 90 * s);
        const frame = platform ? brass : "metal";
        block(sink, frame, f, [-0.2, 0.2], [0.42, 0.45], [-0.19, 0.19], { back: true });
        for (const u of [-0.17, 0.17]) for (const w of [-0.16, 0.16])
          block(sink, frame, f, [u - 0.014, u + 0.014], [-0.017, w > 0 ? 0.9 : 0.42], [w - 0.014, w + 0.014], { back: true });
        for (const y of [0.76, 0.88])
          block(sink, frame, f, [-0.18, 0.18], [y, y + 0.03], [0.145, 0.175], { back: true });
      }
    }
  };
}

const south = ["s", -11.38] as const;
export const terrace = 9.15;
export const sideLanding = 9.12;
const middle = -444.2;

// 1301 Pennsylvania. The canopy spans the two seating areas. The
// shuttered windows and the stepped coping share the entrance centreline.
export const southFront: Part = site => {
  const { sink } = site;
  const f = facing(middle, terrace, south[1], 180);
  block(sink, "concrete", f, [-6.4, 6.4], [-0.83, 0], [-0.08, 2.24]);
  site.step([[-450.6, -11.45], [-437.8, -11.45], [-437.8, -9.14], [-450.6, -9.14]], () => terrace, () => terrace);
  for (const s of [-1, 1]) {
    const x = (u: number) => middle + s * u;
    const rail = [[x(1.19), terrace, -9.2], [x(6.33), terrace, -9.2], [x(6.33), terrace, -11.29]] as const;
    railing({ path: rail, finish: "metal", stops: false })(site);
    site.low([[x(1.14), -9.25], [x(6.39), -9.25], [x(6.39), -9.15], [x(1.14), -9.15]]);
    site.low([[x(6.28), -9.2], [x(6.38), -9.2], [x(6.38), -11.32], [x(6.28), -11.32]]);
    const pier = s * 6.13;
    block(sink, creamBrick, f, [pier - 0.28, pier + 0.28], [0, 4.91], [-0.07, 0.2]);
    const window = s * 1.52;
    block(sink, "metal", f, [window - 1.01, window + 1.01], [3.84, 3.96], [-0.09, 0.13]);
    for (const u of [window - 1.12, window + 1.12]) {
      block(sink, "metal", f, [u - 0.17, u + 0.17], [3.95, 5.61], [-0.05, 0.086]);
      if (!sink.far) for (let i = 0; i < 17; i++)
        block(sink, "black", f, [u - 0.13, u + 0.13], [4.02 + i * 0.09, 4.06 + i * 0.09], [0.085, 0.11]);
    }
    // Two wall lights behind the line of the awning.
    const arm = f.shift(s * 4.54, 5.03);
    block(sink, "metal", arm, [-0.024, 0.024], [-0.025, 0.025], [-0.05, 0.48], { back: true });
    turnedShaft(sink, "metal", arm.at(0, -0.29, 0.45), [[0, 0.19], [0.045, 0.19], [0.19, 0.055], [0.31, 0.03]], 12, true);
  }
  const up = terrace + 3.76 - step([middle, -10.78]);
  awning(south, -450.58, -437.82, { up, drop: 1.09, out: 2.22, cloth: charcoal })(site);
  if (sink.far) return;
  for (const u of [-6.26, -3.98, -1.19, 1.19, 3.98, 6.26])
    block(sink, "metal", f, [u - 0.05, u + 0.05], [0, 2.67], [2.1, 2.2], { back: true });
  // The canvas has a scalloped hem with a narrow light binding.
  const edge = (i: number, dy: number) => f.at(-6.38 + i * 12.76 / 192, 2.46 - 0.068 * Math.sin(i % 4 * Math.PI / 4) + dy, 2.225);
  for (let i = 0; i < 192; i++) {
    sink.face(charcoal, [edge(i, 0), edge(i + 1, 0), edge(i + 1, 0.11), edge(i, 0.11)], f.out);
    sink.face("whitePaint", [edge(i, 0), edge(i + 1, 0), edge(i + 1, -0.015), edge(i, -0.015)], f.out);
  }
};

export const westRamp: Part = site => {
  const start = -451.76, y = step([start, -12.3]);
  ramp({ path: [[start, sideLanding, -18.95], [start, sideLanding, -17.45], [start, y, -12.3]], wide: 1.54, rails: false })(site);
  site.low([[-452.58, -18.95], [-452.48, -18.95], [-452.48, -12.3], [-452.58, -12.3]]);
  railing({ path: [[-452.51, sideLanding, -18.95], [-452.51, sideLanding, -17.45], [-452.51, y, -12.3]], gap: 1.18, stops: false })(site);
};
