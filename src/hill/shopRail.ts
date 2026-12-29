import { block, type Frame, type Part, type Pt } from "../kit/index.ts";
import { strip } from "./metal.ts";
import { blackFrame } from "./shopWindows.ts";

// Short handrails with an arched top on the inner edge of 13th Street.
export function bowedRail(f: Frame, length: number, count: number, rise = 0): Part {
  return ({ sink, low, ground }) => {
    const p = (u: number, d: number): Pt => { const [x, , z] = f.at(u, 0, d); return [x, z]; };
    low([p(0, -0.039), p(length, -0.039), p(length, 0.039), p(0, 0.039)]);
    const h = (u: number) => ground(...p(u, 0));
    const span = length / count;
    for (let i = 0; i <= count; i++) {
      const u = i * span, v = u + span;
      block(sink, blackFrame, f, [u - 0.036, u + 0.036], [h(u) - 0.08, h(u) + 0.95 + rise], [-0.036, 0.036], { back: true });
      if (!sink.far) block(sink, blackFrame, f, [u - 0.047, u + 0.047],
        [h(u) + 0.946 + rise, h(u) + 0.977 + rise], [-0.047, 0.047], { back: true });
      if (i === count) continue;
      strip(sink, blackFrame, f, [[u, h(u) + 0.128], [v, h(v) + 0.128]], 0.018);
      strip(sink, blackFrame, f, Array.from({ length: 11 }, (_, j) => {
        const t = u + span * j / 10;
        return [t, h(t) + 0.873 + rise + 0.097 * Math.sin(j * Math.PI / 10)];
      }), 0.019);
      if (sink.far) continue;
      const g = f.shift(u + span / 2, h(u + span / 2));
      for (const sign of [-1, 1]) {
        strip(sink, blackFrame, g, [[0, 0.365], [sign * 0.116, 0.348], [sign * 0.194, 0.272], [sign * 0.239, 0.115]], 0.011);
        strip(sink, blackFrame, g, [[sign * 0.206, 0.252], [sign * 0.122, 0.46], [sign * 0.151, 0.589 + rise * 0.43], [sign * 0.26, 0.763 + rise], [sign * 0.248, 0.933 + rise]], 0.009);
      }
    }
  };
}
