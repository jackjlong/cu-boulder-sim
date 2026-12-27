import sites from "../../data/processed/boulder/districts/sites.json" with { type: "json" };
import { block, facing, flat, hallSite, type Finish, type Mass, type Part, type Pt } from "../kit/index.ts";
import { paint } from "./parts/west.ts";

// Chemistry and Applied Mathematics as it stands in 2026: a bare concrete frame, due to open in the fall of 2027.
// Outline: district data (an estimate from the campus plan). CU's page has photographs of June 2026: slabs on square
// columns, timber guard rails, red props under the lower floors, an orange deck on the roof, one tall concrete core at the
// west end and a red tower crane. No photograph could be solved, so storey heights, column spacing, core and crane are guesses.
// The work fence and the yard are drawn with the district and stay as they are.

const floor = -11.9, storey = 4.2, floors = 4;
const ring = (sites as { id: number; ring: number[][] }[]).find((site) => site.id === 1436763895)!.ring as unknown as Pt[];
const timber = paint(0.52, 0.36, 0.17), red = paint(0.5, 0.025, 0.03), deck = paint(0.42, 0.2, 0.085), crane = paint(0.42, 0.03, 0.035);
const TURN = 29; // the long sides run 29 degrees east of north

/** Distance to the nearest side, less than nothing outside. */
function room(x: number, z: number) {
  let inside = false, near = Infinity;
  ring.forEach(([ax, az], i) => {
    const [bx, bz] = ring[(i + 1) % ring.length], dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz)));
    near = Math.min(near, Math.hypot(x - ax - t * dx, z - az - t * dz));
    if (az > z !== bz > z && x < ax + ((z - az) * dx) / dz) inside = !inside;
  });
  return inside ? near : -near;
}

const wind = Math.sign(ring.reduce((sum, [x, z], i) => { const [u, v] = ring[(i + 1) % ring.length]; return sum + x * v - u * z; }, 0));
/** Every side: its left end as seen from outside, its length and the way it faces. */
const sides = ring.map((a, i) => {
  const b = ring[(i + 1) % ring.length], [p, q] = wind > 0 ? [b, a] : [a, b], long = Math.hypot(q[0] - p[0], q[1] - p[1]);
  const nx = (wind * (b[1] - a[1])) / long, nz = (-wind * (b[0] - a[0])) / long;
  return { p, long, dx: (q[0] - p[0]) / long, dz: (q[1] - p[1]) / long, nx, nz, faces: (Math.atan2(nx, -nz) * 180) / Math.PI };
});

const posts: Pt[] = [];
for (const s of sides) for (let n = Math.max(1, Math.round(s.long / 8.4)), i = 0; i < n; i++) {
  const u = (s.long * (i + 0.5)) / n, x = s.p[0] + s.dx * u - s.nx * 0.75, z = s.p[1] + s.dz * u - s.nz * 0.75;
  posts.push([x, z]);
}
const c = Math.cos((TURN * Math.PI) / 180), n = Math.sin((TURN * Math.PI) / 180);
const props: Pt[] = [];
for (let u = -70; u <= 70; u += 2.8) for (let v = -70; v <= 70; v += 2.8) {
  const x = 738 + u * c + v * n, z = 377 + u * n - v * c, post = Math.round(u / 2.8) % 3 === 0 && Math.round(v / 2.8) % 3 === 0;
  if (post && room(x, z) > 5) posts.push([x, z]);
  else if (room(x, z) > 1.2 && !post) props.push([x, z]);
}

const shaft = (finish: Finish, [x, z]: Pt, half: number, y0: number, y1: number, turn = TURN): Part => ({ sink }) => block(sink, finish, facing(x, 0, z, turn), [-half, half], [y0, y1], [-half, half], { back: true, top: false, bottom: false });
const top = (level: number) => floor + level * storey;

const slabs: Mass[] = Array.from({ length: floors }, (_, i) => ({
  name: `slab ${i + 1}`, outline: ring, foot: top(i + 1) - 0.42, soffit: "concrete", walls: "concrete",
  roof: flat({ y: top(i + 1), parapet: 0, cover: i === floors - 1 ? deck : "concrete", coping: "concrete" }),
}));

/** Two timber rails and posts along every open edge. */
const guards: Part = ({ sink }) => {
  for (let level = 1; level <= floors; level++) for (const s of sides) {
    const f = facing(s.p[0], top(level), s.p[1], s.faces);
    // From afar one board stands for the two rails.
    for (const y of sink.far ? [1.0] : [0.52, 1.02]) block(sink, timber, f, [0, s.long], [y, y + 0.12], [-0.2, -0.15], { back: !sink.far, left: false, right: false, bottom: false });
    if (sink.far) continue;
    for (let k = Math.ceil(s.long / 2.4), i = 0; i <= k; i++) { const u = (s.long * i) / k; block(sink, timber, f, [Math.max(0, u - 0.05), Math.min(s.long, u + 0.05)], [0, 1.16], [-0.3, -0.2], { back: true, bottom: false }); }
  }
};

/** A lattice mast with a jib. The mast stands in a box of orange plywood, as in the photographs. */
const towerCrane = (at: Pt, high: number, turn: number): Part => ({ sink, ground }) => {
  const y0 = ground(at[0], at[1]), f = facing(at[0], y0, at[1], turn), h = 0.9, t = sink.far ? 0.16 : 0.09;
  block(sink, deck, f, [-2.6, 2.6], [-0.5, 2.5], [-2.6, 2.6], { back: true, bottom: false });
  for (const u of [-h, h]) for (const w of [-h, h]) block(sink, crane, f, [u - t, u + t], [0, high], [w - t, w + t], { back: true, bottom: false });
  const bay = sink.far ? 9 : 1.8, thin = sink.far ? 0.1 : 0.05;
  // Leaning bars, one a bay on each of the four sides.
  for (let y = 2.5, i = 0; y + bay <= high; y += bay, i++) for (const w of [-h, h]) for (const other of [false, true]) {
    const at2 = (u: number, v: number) => (other ? f.at(w, v, u) : f.at(u, v, w)), s = i % 2 ? 1 : -1;
    for (const side of [1, -1]) sink.face(crane, [at2(-h * s, y - thin), at2(h * s, y + bay - thin), at2(h * s, y + bay + thin), at2(-h * s, y + thin)], other ? [f.nz * side, 0, -f.nx * side] : [f.nx * side, 0, f.nz * side]);
  }
  // Cab, jib and the short arm with its weights.
  block(sink, crane, f, [-1.1, 1.1], [high, high + 1.1], [-1.1, 1.1], { back: true });
  block(sink, "steel", f, [1.1, 2.5], [high - 1.4, high + 0.9], [-0.8, 0.8], { back: true });
  for (const [v, w] of [[high + 1.1, -0.7], [high + 1.1, 0.7], [high + 2.5, 0]] as const) block(sink, crane, f, [-14, v > high + 2 ? 46 : 50], [v, v + 2 * t], [w - t, w + t], { back: true });
  for (let u = -13, i = 0; u < 46; u += sink.far ? 8 : 2, i++) for (const w of [-0.7, 0.7]) for (const side of [1, -1]) {
    const step = sink.far ? 8 : 2, s = i % 2 ? 1 : -1, a = s > 0 ? [high + 1.2, w] : [high + 2.6, 0], b = s > 0 ? [high + 2.6, 0] : [high + 1.2, w];
    sink.face(crane, [f.at(u, a[0] - thin, a[1]), f.at(u + step, b[0] - thin, b[1]), f.at(u + step, b[0] + thin, b[1]), f.at(u, a[0] + thin, a[1])], [f.nx * side, 0, f.nz * side]);
  }
  block(sink, "concrete", f, [-13.6, -10.6], [high - 1.2, high + 1.2], [-0.65, 0.65], { back: true });
};

const core = (u0: number, u1: number, w0: number, w1: number, y: number): Part => ({ sink }) => block(sink, "concrete", facing(705, 0, 397, TURN + 90), [u0, u1], [floor - 1, y], [w0, w1], { back: true, bottom: false });

export const chap = hallSite(
  {
    name: "Chemistry and Applied Mathematics",
    floor,
    walls: "concrete",
    masses: slabs,
    parts: [
      ...posts.map((at) => shaft("concrete", at, 0.32, floor - 1.2, top(floors) - 0.3)),
      ({ sink, ground }) => { if (!sink.far) { sink.quiet = true; for (const at of props) for (const level of [0, 1]) shaft(red, at, 0.05, level ? top(1) : floor - 0.4, top(level + 1) - 0.4, 0)({ sink, ground } as Parameters<Part>[0]); sink.quiet = false; } },
      guards,
      core(-1, 9, -7, 0, top(floors) + 3.2), core(9, 12.5, -6, 0, top(floors) + 4.6),
      towerCrane([719.5, 357.5], 42, 60),
    ],
  },
  { footprints: [1436763895] },
);
