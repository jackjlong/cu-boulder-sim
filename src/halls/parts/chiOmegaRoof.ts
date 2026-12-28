import { block, facing, turnedShaft, vents, type Frame, type Part, type Pt, type Sink, type Vec } from "../../kit/index.ts";
import { hood, louvre } from "./chiOmegaDormers.ts";
import { blackPaint, brick, brickOnEdge, brown, roofing, strip, white } from "./chiOmegaTrim.ts";

// The pointed tower roof of Chi Omega, the white gutters with the sloping boards under them, the pale valleys, the downpipes, and
// the raised courses of brick at the corners.

const axis = { x: -167.92, z: 329.35 };
/** Half width of the tower roof at each height, and the share of it that is cut from each corner. */
const spire: readonly (readonly [y: number, half: number, corner: number])[] = [
  [18.2, 2.64, 0.45], [18.42, 2.4, 0.47], [18.7, 2.15, 0.49], [19, 1.92, 0.52], [19.4, 1.67, 0.55], [19.8, 1.46, 0.57], [20.4, 1.235, 0.586], [21.66, 0.85, 0.586], [22.5, 0.63, 0.586], [24.25, 0.06, 0.586],
];
/** Its eight corners, from the north end of the east side round by south. */
const ring = ([y, half, corner]: readonly [number, number, number], out = 0): Vec[] => {
  const h = half + out, c = h - half * corner - out * 0.586;
  return ([[h, -c], [h, c], [c, h], [-c, h], [-h, c], [-h, -c], [-c, -h], [c, -h]] as const).map(([x, z]) => [axis.x + x, y, axis.z + z]);
};
/** Front of the dormer that breaks the eave of the tower. */
const break_ = { x: -166.06, z: 329.3, half: 0.54, top: 19 };

function towerRoof(sink: Sink) {
  const rows = sink.far ? [spire[0], spire[3], spire[6], spire[9]] : spire;
  for (let i = 1; i < rows.length; i++) {
    const [low, high] = [ring(rows[i - 1]), ring(rows[i])];
    for (let k = 0; k < 8; k++) {
      const j = (k + 1) % 8;
      const [a, b, c, d] = [low[k], low[j], high[j], high[k]], out: Vec = [a[0] + b[0] - 2 * axis.x, 1, a[2] + b[2] - 2 * axis.z];
      if (k || rows[i][0] > break_.top || sink.far) {
        sink.face(roofing, [a, b, c, d], out);
        continue;
      }
      // The east side leaves a gap in front of the dormer.
      const north = break_.z - break_.half - 0.02, south = break_.z + break_.half + 0.02;
      sink.face(roofing, [a, [a[0], a[1], north], [d[0], d[1], north], d], out);
      sink.face(roofing, [[a[0], a[1], south], b, c, [c[0], c[1], south]], out);
      for (const [z, side] of [[north, 1], [south, -1]]) sink.face(white, [[a[0], a[1], z], [d[0], d[1], z], [break_.x - 0.05, d[1], z], [break_.x - 0.05, a[1] - 0.3, z], [a[0], a[1] - 0.16, z]], [0, 0, side]);
    }
    if (sink.far) continue;
    // Shingles folded over the eight ridges.
    for (let k = 0; k < 8; k++) {
      const [a, d] = [low[k], high[k]], o: Pt = [a[0] - axis.x, a[2] - axis.z], long = Math.hypot(...o), s: Pt = [-o[1] / long, o[0] / long];
      for (const side of [-1, 1]) {
        const put = ([x, y, z]: Vec, u: number, up: number): Vec => [x + (s[0] * u * side) + (o[0] / long) * (up - u * 0.41), y + up * 0.6, z + (s[1] * u * side) + (o[1] / long) * (up - u * 0.41)];
        sink.face(roofing, [put(a, 0, 0.022), put(a, 0.1, 0.022), put(d, i === rows.length - 1 ? 0.02 : 0.1, 0.022), put(d, 0, 0.022)], [o[0] + s[0] * side * long, long * 0.6, o[1] + s[1] * side * long]);
      }
    }
  }
  // Eave: gutter, face board and the sloping board down to the wall. The last side of the ring runs into the main roof.
  const wall: readonly Pt[] = [[-166.1, 327.97], [-166.1, 330.63], [-166.62, 331.15], [-170.6, 331.15], [-170.6, 331.15], [-170.6, 327.45], [-170.6, 327.45], [-166.62, 327.45]];
  const base = spire[0], lines = [
    ...(sink.far ? [] : [ring([base[0] + 0.02, base[1], base[2]], -0.03), ring([base[0] + 0.03, base[1], base[2]], 0.09), ring([base[0] - 0.04, base[1], base[2]], 0.09), ring([base[0] - 0.13, base[1], base[2]], 0.02)]),
    ring([base[0] - 0.17, base[1], base[2]], 0.02), wall.map(([x, z]): Vec => [x, 17.72, z]),
  ];
  if (sink.far) lines.unshift(ring(base));
  for (const k of [0, 1, 2, 6, 7]) for (let i = 1; i < lines.length; i++) {
    const j = (k + 1) % 8, [a, b, c, d] = [lines[i - 1][k], lines[i - 1][j], lines[i][j], lines[i][k]];
    const front: Vec = [a[0] + b[0] - 2 * axis.x, i === 1 && !sink.far ? 9 : i === lines.length - 1 ? -9 : 0, a[2] + b[2] - 2 * axis.z];
    if (k || sink.far) { sink.face(white, [a, b, c, d], front); continue; }
    const cut = ([x, y]: Vec, z: number): Vec => [x, y, z], north = break_.z - break_.half - 0.02, south = break_.z + break_.half + 0.02;
    sink.face(white, [a, cut(a, north), cut(d, north), d], front);
    sink.face(white, [cut(b, south), b, c, cut(c, south)], front);
  }
  // Lead cap and rod.
  turnedShaft(sink, "steel", [axis.x, 24.08, axis.z], sink.far ? [[0, 0.12], [0.55, 0.02]] : [[0, 0.14], [0.05, 0.14], [0.3, 0.06], [0.55, 0.022]], 8);
  if (sink.far) return;
  turnedShaft(sink, "metal", [axis.x, 24.6, axis.z], [[0, 0.013], [1.15, 0.009]], 6, true);
  turnedShaft(sink, "metal", [axis.x, 25.42, axis.z], [[0, 0.01], [0.04, 0.05], [0.1, 0.06], [0.16, 0.045], [0.2, 0.01]], 8);
  for (const [dx, dz, way] of [[1, 0, 90], [-1, 0, 270], [0, 1, 180], [0, -1, 0]] as const) louvre(sink, facing(axis.x + dx * 0.97, 21.45, axis.z + dz * 0.97, way), 0.27, 0.78, 0.55);
  hood(sink, facing(break_.x, 0, break_.z, 90), break_.half, 18.62, 0.26, 0.45);
  block(sink, brickOnEdge, facing(break_.x, 0, break_.z, 90), [-0.62, 0.62], [17.18, 17.3], [-0.04, 0.05]);
  block(sink, white, facing(break_.x, 0, break_.z, 90), [-0.58, 0.58], [17.3, 17.38], [0, 0.06]);
}

/** Gutter, face board and the sloping board under an eave. `f` stands on the wall. `ends` say how each end is cut: the metres it runs on for every metre outward. */
function eave(sink: Sink, f: Frame, [u0, u1]: Pt, over: number, [m0, m1]: Pt, y = 17.4) {
  const o = over, line: readonly Pt[] = sink.far
    ? [[0.02, y - 0.42], [o, y - 0.18], [o + 0.1, y + 0.05]]
    : [[0.012, y - 0.44], [0.05, y - 0.44], [0.05, y - 0.36], [o - 0.06, y - 0.2], [o, y - 0.2], [o + 0.015, y - 0.13], [o + 0.09, y - 0.07], [o + 0.115, y + 0.02], [o + 0.115, y + 0.05], [o + 0.03, y + 0.05]];
  const at = (k: number, end: number) => { const [w, v] = line[k]; return end ? f.at(u1 + m1 * w, v, w) : f.at(u0 - m0 * w, v, w); };
  for (let k = 1; k < line.length; k++) {
    const [w0, v0] = line[k - 1], [w1, v1] = line[k];
    sink.face(white, [at(k - 1, 0), at(k - 1, 1), at(k, 1), at(k, 0)], [f.out[0] * (v1 - v0), -(w1 - w0), f.out[2] * (v1 - v0)]);
  }
}

/** Bricks laid proud in groups of five courses, with a shadow line between the groups. */
function corner(sink: Sink, f: Frame, [u0, u1]: Pt) {
  const high = 0.4075, n = 15;
  for (let i = 0; i < n; i++) block(sink, brick, f, [u0, u1], [10.9 + i * high, 10.9 + (i + 1) * high - 0.0815], [0, 0.03]);
}

/** Square brown downpipe with a white elbow and a wide head under the gutter. */
function downpipe(sink: Sink, f: Frame, u: number, over: number, foot = 9.7) {
  block(sink, brown, f, [u - 0.05, u + 0.05], [foot, 16.8], [0.03, 0.13], { top: false, bottom: false });
  if (sink.far) return;
  for (const [v0, v1, r, w] of [[16.62, 16.7, 0.075, 0.16], [16.7, 16.88, 0.1, 0.2], [16.88, 16.93, 0.12, 0.22]]) block(sink, brown, f, [u - r, u + r], [v0, v1], [0.01, w]);
  for (const v of [11.2, 13.1, 15]) block(sink, brown, f, [u - 0.075, u + 0.075], [v, v + 0.05], [0, 0.14]);
  const side = f.shift(u).turned(90);
  for (const [a, b] of [[[-0.1, 16.93], [-0.1, 17.03]], [[-0.1, 17.03], [-over - 0.03, 17.22]], [[-over - 0.03, 17.2], [-over - 0.03, 17.32]]] as const) strip(sink, white, side, [a[0], a[1]], [b[0], b[1]], 0.1, 0.05, -0.05);
}

/** A band that lies on a slope. `at` gives points on the slope and `rise` lifts it off. */
function lying(sink: Sink, finish: Parameters<Sink["face"]>[0], a: Vec, b: Vec, across: Vec, half: number, rise: number) {
  const p = ([x, y, z]: Vec, s: number): Vec => [x + across[0] * s * half, y + across[1] * s * half + rise, z + across[2] * s * half];
  sink.face(finish, [p(a, -1), p(b, -1), p(b, 1), p(a, 1)], [0, 1, 0]);
}

export const roofwork: Part = (site) => {
  const { sink } = site;
  towerRoof(sink);
  const north = 313.68, south = 337.7, wing = 321.92, up = 0.42;
  const N = facing(0, 0, north, 0), S = facing(0, 0, south, 180);
  eave(sink, facing(-164.85, 0, 0, 90), [-wing, -north], up, [1, 1]);
  eave(sink, facing(0, 0, wing, 180), [-170, -164.85], up, [-0.72 / up, 1]);
  eave(sink, facing(-170, 0, 0, 90), [-327.45, -wing], 0.72, [0, -up / 0.72]);
  eave(sink, facing(-167.27, 0, 0, 90), [-south, -331.15], up, [0.52 / up, 0]);
  eave(sink, S, [-182.3, -179.05], 0.52, [0, 0]);
  eave(sink, S, [-177.47, -167.27], 0.52, [0, up / 0.52]);
  eave(sink, N, [164.85, 173.6], up, [1, 0]);
  eave(sink, N, [175.25, 178.6], up, [0, 0]);
  eave(sink, facing(-179.16, 0, 0, 270), [321.62, 330.95], 0.34, [0, 0], 19.02);
  // Downpipes, from the photographs of the front. The two on the north side are a guess.
  for (const [f, u, over] of [
    [facing(-167.27, 0, 0, 90), -336.89, up], [facing(-167.27, 0, 0, 90), -331.42, up], [facing(-164.85, 0, 0, 90), -321, up], [facing(-164.85, 0, 0, 90), -314.36, up],
    [facing(0, 0, wing, 180), -165.4, up], [S, -168.05, 0.52], [N, 165.8, up], [N, 178.2, up],
  ] as const) downpipe(sink, f, u, over);
  // The metal of the two valleys on the street side shows as a pale line.
  const across = (x: number, z: number): Vec => { const long = Math.hypot(x, z); return [x / long, 0, z / long]; };
  if (sink.far) return;
  lying(sink, "steel", [-169.2, 17.29, 322.4], [-173.62, 23.42, 317.88], across(-4.5, 4.42), 0.055, 0.075);
  lying(sink, "steel", [-170.9, 19.62, 332.25], [-172.93, 22.45, 334.4], across(2.15, 2.03), 0.055, 0.075);
  for (const [f, span] of [
    [facing(-164.85, 0, 0, 90), [-wing, -wing + 0.82]], [facing(0, 0, wing, 180), [-165.3, -164.85]],
    [facing(-164.85, 0, 0, 90), [-north - 0.58, -north]], [N, [164.85, 165.68]],
    [facing(-167.27, 0, 0, 90), [-south, -south + 0.7]], [S, [-167.93, -167.27]],
  ] as const) corner(sink, f, [span[0], span[1]]);
  // A dark raised course of shingles crosses every slope above the dormers.
  const crease = (a: Vec, b: Vec, x: number, z: number) => { lying(sink, "dark", a, b, [x * 0.59, -0.8, z * 0.59], 0.03, 0.035); lying(sink, roofing, a, b, [x * 0.59, -0.8, z * 0.59], 0.022, 0.06); };
  crease([-171.6, 20.6, 326.4], [-171.6, 20.6, 320.5], 1, 0);
  crease([-166.86, 20.62, 318.4], [-166.86, 20.62, 317.1], 1, 0);
  crease([-170.9, 20.62, 319.96], [-167.6, 20.62, 319.96], 0, 1);
  crease([-169.5, 20.9, 333.75], [-169.5, 20.9, 335], 1, 0);
  crease([-178.2, 20.9, 335.58], [-170.2, 20.9, 335.58], 0, 1);
  // Lightning rods on the ends of the main ridge, and a vent pipe.
  for (const z of [318.5, 333]) turnedShaft(sink, "metal", [-174.28, 24.25, z], [[0, 0.03], [0.1, 0.012], [0.75, 0.008]], 6, true);
  vents({ at: [[-175.5, 329.2]], y: 22.7, high: 0.6, radius: 0.09 })(site);
  // Strips of brick on end run from the upper windows to the eave.
  for (const [f, us] of [
    [facing(-164.85, 0, 0, 90), [-319.76, -315.61]], [facing(-167.27, 0, 0, 90), [-335.79, -332.66]], [facing(-170, 0, 0, 90), [-324.58, -322.72]],
    [S, [-170.8, -173.05, -175.3]],
  ] as const) for (const u of us) for (const s of [-1, 1]) block(sink, brickOnEdge, f, [u + s * 0.11 - 0.09, u + s * 0.11 + 0.09], [16.5, 16.98], [0, 0.004], { top: false, bottom: false, left: false, right: false });
  // The small floodlights on both wings.
  for (const [f, u, v] of [[facing(-164.85, 0, 0, 90), -318.1, 14.6], [facing(-167.27, 0, 0, 90), -334.26, 14.55]] as const) {
    block(sink, white, f, [u - 0.13, u + 0.13], [v - 0.08, v + 0.08], [0.06, 0.2]);
    block(sink, blackPaint, f, [u - 0.05, u + 0.05], [v - 0.02, v + 0.12], [0, 0.07]);
  }
};
