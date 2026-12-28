import { block, box, facing, hip, lamp, plant, scanned, type Frame, type Mass, type Part, type Pt, type Sink } from "../../kit/index.ts";
import { blackPaint, brickOnEdge, brown, newerBrick, strip, white } from "./chiOmegaTrim.ts";

// The 1962 addition behind Chi Omega: the fire escape, the carport under its corner, the glazed roofs in the light well, and the
// deck chairs on the roof. All of it was read from two aerial photographs and the laser survey.

export const carport = { west: -190.49, east: -182.3, north: 331, south: 337.81, head: 13.85 };

const glazed = { cover: "glass", over: 0.03, overRake: 0.03, thick: 0.05, edge: white, gutter: null, caps: white } as const;
/** The sloping glass over the stair in the light well, and a small skylight north of it. */
export const skylights: readonly Mass[] = [
  { name: "glazed stair roof", outline: box(-182.2, -179.8, 323.8, 329.8), foot: 14.28, walls: white, roof: scanned([[-181, 21.4, 323.8, 35, 180]], glazed), far: false },
  { name: "skylight", outline: box(-181.3, -179.8, 319.5, 321), foot: 20.2, walls: white, roof: hip({ eave: 20.5, pitch: 38, ...glazed }), far: false },
];

/** Open iron stair against the west wall. `u` runs south along it. */
function fireEscape(sink: Sink) {
  const f = facing(-190.49, 0, 0, 270), out = 1.35, slab = (u0: number, u1: number, v: number) => block(sink, blackPaint, f, [u0, u1], [v - 0.06, v], [0.05, out], { back: true });
  const [high, low] = [17.25, 14.5];
  slab(312.2, 318.2, high);
  slab(312.2, 318.2, low);
  const rail = (a: Pt, b: Pt, w: number) => {
    for (const h of [1, 0.55]) strip(sink, blackPaint, f, [a[0], a[1] + h], [b[0], b[1] + h], 0.04, w + 0.018, w - 0.018);
    if (sink.far) return;
    const n = Math.max(1, Math.round(Math.abs(b[0] - a[0]) / 0.75));
    for (let i = 0; i <= n; i++) { const t = i / n, u = a[0] + (b[0] - a[0]) * t, v = a[1] + (b[1] - a[1]) * t; block(sink, blackPaint, f, [u - 0.015, u + 0.015], [v, v + 1], [w - 0.015, w + 0.015], { back: true, bottom: false }); }
  };
  const flight = (a: Pt, b: Pt, w0: number, w1: number) => {
    for (const w of [w0, w1]) strip(sink, blackPaint, f, a, b, 0.2, w + 0.015, w - 0.015);
    rail(a, b, w1);
    if (sink.far) return;
    const n = Math.round(Math.abs(a[1] - b[1]) / 0.2);
    for (let i = 0; i < n; i++) { const t = (i + 0.5) / n, u = a[0] + (b[0] - a[0]) * t, v = a[1] + (b[1] - a[1]) * t; block(sink, blackPaint, f, [u - 0.12, u + 0.12], [v - 0.02, v + 0.012], [w0, w1], { back: true }); }
  };
  flight([316.6, high], [313, low], 0.72, out);
  flight([313.2, low], [316.8, 11.7], 0.72, out);
  for (const v of [high, low]) {
    rail([312.2, v], [318.2, v], out);
    for (const u of [312.2, 318.2]) { const g: Frame = f.shift(u).turned(90); for (const h of [1, 0.55]) strip(sink, blackPaint, g, [-0.05, v + h], [-out, v + h], 0.04, 0.018, -0.018); }
  }
  if (!sink.far) for (const u of [312.3, 315.2, 318.1]) block(sink, blackPaint, f, [u - 0.04, u + 0.04], [10.6, high], [out - 0.08, out], { back: true });
}

/** White deck chairs, scattered as in the aerial. */
function deckChairs(sink: Sink) {
  for (const [x, z, turn] of [[-188.4, 319.2, 40], [-186.9, 320.3, 60], [-184.4, 319.1, 10], [-184.9, 322.8, 80], [-186.8, 323.8, 95], [-184.3, 327.1, 50], [-187.9, 330.6, 120], [-186.5, 331.6, 140]]) {
    const f = facing(x, 20.2, z, turn);
    block(sink, white, f, [-0.32, 0.32], [0.26, 0.32], [-0.75, 0.6], { back: true });
    sink.face(white, [f.at(-0.32, 0.32, -0.75), f.at(0.32, 0.32, -0.75), f.at(0.32, 0.85, -1.2), f.at(-0.32, 0.85, -1.2)], [f.nx, 1, f.nz]);
    sink.face(white, [f.at(-0.32, 0.29, -0.75), f.at(0.32, 0.29, -0.75), f.at(0.32, 0.82, -1.22), f.at(-0.32, 0.82, -1.22)], [-f.nx, -1, -f.nz]);
    for (const u of [-0.3, 0.3]) for (const w of [-0.7, 0.5]) block(sink, white, f, [u - 0.02, u + 0.02], [0, 0.27], [w - 0.02, w + 0.02], { back: true, top: false, bottom: false });
  }
}

export const back: Part = (site) => {
  const { sink, ground, low, step } = site, { west, east, north, south } = carport;
  fireEscape(sink);
  low(box(-191.9, -190.4, 312.2, 318.2));
  // Paving under the carport, a finger above the highest ground there, and the low wall along its south front.
  const y = Math.max(...[west, east].flatMap((x) => [north, south].map((z) => ground(x, z)))) + 0.03;
  sink.tone = [0.5, 0.48, 0.47];
  block(sink, "concrete", facing((west + east) / 2, 0, south, 180), [-(east - west) / 2, (east - west) / 2], [y - 0.8, y], [north - south, 0], { back: true, bottom: false });
  sink.tone = [1, 1, 1];
  step(box(west, east, north, south), () => y);
  const wall = facing(0, 0, south, 180);
  block(sink, newerBrick, wall, [west + 0.6, -186.9], [y - 0.6, y + 1.25], [-0.28, -0.02], { back: true, bottom: false });
  block(sink, brickOnEdge, wall, [west + 0.6, -186.86], [y + 1.25, y + 1.33], [-0.32, 0.02], { back: true });
  low(box(west, -186.9, south - 0.3, south));
  if (sink.far) return;
  deckChairs(sink);
  // Downpipes on the west wall.
  for (const z of [319.3, 332.6]) block(sink, brown, facing(-190.49, 0, z, 270), [-0.045, 0.045], [z > carport.north ? carport.head : 10.8, 20.1], [0.01, 0.1], { top: false, bottom: false });
  plant({ at: [-181, 314], y: 20.2, size: [1.3, 0.9, 1] })(site);
  plant({ at: [-184.6, 335.2], y: 20.2, size: [0.9, 0.6, 0.9] })(site);
  lamp({ at: [-190.49, 316.2], style: "wall", faces: "w", y: 13.2 })(site);
};
