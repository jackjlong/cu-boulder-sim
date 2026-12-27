// The shapes of the figures: people, clothes, hair, shoes and bags, drawn from ordinary body measurements. No scan or model is read.
import { rest, bone } from "../../src/people/skeleton.ts";
import { ball, box, bump, clamp, crease, cut, join, lerp, loft, meet, noise, oval, rod, smooth } from "./sdf.mjs";

export const zones = ["skin", "face", "top", "trim", "bottom", "shoe", "sole", "hair", "bag", "strap", "under", "metal", "lace", "bottle", "frame"];
const J = (name) => [0, 1, 2].map((k) => rest[bone[name] * 3 + k]);
const S = J("armR"), E = J("foreR"), W = J("handR"), HIP = J("thighR"), KNEE = J("shinR"), ANK = J("footR");
const UP = [0, 0, 0], TOP = [0, 1, 0];

/** Rows for the trunk: height, half width, front, back, 0, forward shift. */
const trunks = {
  m: [
    [0.84, 0.15, 0.085, 0.1, 0, 0], [0.9, 0.166, 0.098, 0.12, 0, 0], [0.95, 0.166, 0.1, 0.12, 0, 0], [1.0, 0.156, 0.1, 0.1, 0, 0], [1.07, 0.146, 0.102, 0.084, 0, 0],
    [1.15, 0.15, 0.106, 0.088, 0, 0], [1.24, 0.163, 0.116, 0.1, 0, 0], [1.32, 0.168, 0.114, 0.108, 0, -0.002], [1.385, 0.163, 0.092, 0.1, 0, -0.008], [1.425, 0.138, 0.074, 0.084, 0, -0.014],
    [1.455, 0.095, 0.06, 0.068, 0, -0.018], [1.5, 0.055, 0.052, 0.056, 0, -0.014],
  ],
  f: [
    [0.84, 0.155, 0.085, 0.1, 0, 0], [0.9, 0.177, 0.095, 0.125, 0, 0], [0.95, 0.174, 0.095, 0.122, 0, 0], [1.0, 0.155, 0.092, 0.096, 0, 0], [1.08, 0.127, 0.088, 0.074, 0, 0],
    [1.15, 0.13, 0.092, 0.078, 0, 0], [1.24, 0.144, 0.116, 0.09, 0, 0], [1.3, 0.149, 0.112, 0.096, 0, 0], [1.38, 0.147, 0.08, 0.09, 0, -0.006], [1.425, 0.122, 0.064, 0.076, 0, -0.014],
    [1.455, 0.082, 0.053, 0.06, 0, -0.018], [1.5, 0.047, 0.045, 0.049, 0, -0.014],
  ],
};
const thick = { m: { arm: 1, leg: 1, neck: 0.95 }, f: { arm: 0.86, leg: 0.98, neck: 0.8 } };

const mirror = (f) => (x, y, z) => f(Math.abs(x), y, z);
/** Trunk with room under the cloth. `loose(y)` adds metres. */
function trunk(kind, loose, power = 2.35) {
  const rows = trunks[kind].map(([y, w, f, b, s, a]) => { const e = loose(y); return [y, w + e, f + e, b + e, s, a]; });
  return loft([0, 0, 0.012], [0, 1, 0.012], rows, { power, round: 0.025 });
}
/** Sleeve or bare arm on the right side. Rows are metres past the shoulder, half width, half depth. */
function arm(upper, lower) {
  const a = loft(S, E, upper, { round: 0.03 });
  const b = loft(E, W, lower, { round: 0.02 });
  const f = (x, y, z) => { const p = a(x, y, z), q = b(x, y, z); f.s = q < p ? 0.2851 + b.along : a.along; f.turn = q < p ? b.turn : a.turn; return join(p, q, 0.03); };
  return f;
}
function leg(upper, lower) {
  const a = loft(HIP, KNEE, upper, { round: 0.04 });
  const b = loft(KNEE, ANK, lower, { round: 0.02 });
  const f = (x, y, z) => { const p = a(x, y, z), q = b(x, y, z); f.s = q < p ? 0.418 + b.along : a.along; f.turn = q < p ? b.turn : a.turn; return join(p, q, 0.035); };
  return f;
}
const thighRows = (k, e) => [[-0.07, 0.07 * k + e, 0.075 * k + e, 0.09 * k + e], [0.0, 0.086 * k + e, 0.088 * k + e, 0.1 * k + e], [0.08, 0.086 * k + e, 0.09 * k + e, 0.092 * k + e], [0.2, 0.073 * k + e, 0.08 * k + e, 0.076 * k + e], [0.33, 0.059 * k + e, 0.064 * k + e, 0.058 * k + e], [0.42, 0.054 * k + e, 0.058 * k + e, 0.05 * k + e], [0.45, 0.052 * k + e, 0.055 * k + e, 0.05 * k + e]];
const shinRows = (k, e) => [[-0.03, 0.053 * k + e, 0.056 * k + e, 0.05 * k + e], [0.04, 0.05 * k + e, 0.05 * k + e, 0.054 * k + e], [0.12, 0.052 * k + e, 0.046 * k + e, 0.066 * k + e], [0.2, 0.046 * k + e, 0.042 * k + e, 0.056 * k + e], [0.31, 0.035 * k + e, 0.037 * k + e, 0.04 * k + e], [0.4, 0.034 * k + e, 0.04 * k + e, 0.042 * k + e]];

/** Creases around a limb. `s` metres along it, `turn` radians around it. */
const rings = (s, turn, tight, tilt, seed) => crease(Math.cos(turn) * 0.75 + seed, Math.sin(turn) * 0.75 + Math.cos(turn) * tilt, s * tight + Math.sin(turn + 0.6) * tilt * 1.2);

// Head

/** Metres inside the opening of the eye, below 0 outside. The same opening as `eyeAt` in src/people/paint.ts for ordinary eyes that look ahead. */
export function eyeOpening(x, y) {
  const u = (Math.abs(x) - 0.032) / 0.0149, v = y - 1.6344 - u * 0.001, open = Math.max(0, 1 - Math.abs(u) ** 2.3);
  return Math.min(open * 0.0058 - v, v + open * 0.0041, (1 - Math.abs(u)) * 0.012);
}
/** A young adult's head. src/people/face.ts and src/people/paint.ts place eyes, brows, lips and nostrils by height and width, so those stay put. */
function skull(kind) {
  const m = kind === "m" ? 1 : 0, nape = thick[kind].neck;
  return mirror((x, y, z) => {
    // Paired forms use a width with no kink in the middle, or a crease runs down the face.
    const wide = Math.hypot(x, 0.006);
    let d = oval(x, y - 1.657, z - 0.012, 0.0755, 0.093, 0.098);
    d = join(d, oval(x, y - 1.605, z + 0.028, 0.0555 + 0.0035 * m, 0.074, 0.061), 0.05);
    // The forehead rises before it rounds back.
    d = join(d, oval(x, y - 1.688, z + 0.024, 0.052, 0.036, 0.0525), 0.04);
    // Jaw: down from the ear to its corner, then forward and in to the chin.
    d = join(d, rod(wide, y, z, [0.0525, 1.606, 0.0], [0.0345 + 0.006 * m, 1.57 - 0.005 * m, -0.014], 0.009, 0.0095 + 0.0005 * m), 0.03);
    d = join(d, rod(wide, y, z, [0.0345 + 0.006 * m, 1.57 - 0.005 * m, -0.014], [0.0085 + 0.0055 * m, 1.5435 - 0.003 * m, -0.069], 0.0095 + 0.0005 * m, 0.0125), 0.03);
    // Teeth and cheeks fill the front between the cheekbones and the chin.
    d = join(d, oval(wide - 0.006, y - 1.5665, z + 0.0435, 0.0305 + 0.0045 * m, 0.034, 0.0445), 0.036);
    d = join(d, oval(x, y - 1.5385 + 0.003 * m, z + 0.0805, 0.012 + 0.0065 * m, 0.0125 + 0.001 * m, 0.0115 + 0.0028 * m), 0.026);
    // Cheekbone, highest under the outer corner of the eye and running back toward the ear.
    d = join(d, rod(x, y, z, [0.0425 - 0.001 * m, 1.608, -0.0625], [0.058, 1.618, -0.026], 0.0168 - 0.0005 * m, 0.011), 0.03);
    // The back of the skull runs down into the neck.
    d = join(d, rod(wide, y, z, [0.02, 1.612, 0.034], [0.012 * nape, 1.546, 0.024], 0.038, 0.0365 * nape), 0.03);
    // The bone behind the ear, where the neck muscle ends.
    d = join(d, rod(x, y, z, [0.052, 1.614, 0.017], [0.0465, 1.578, 0.0185], 0.0135, 0.0125), 0.024);
    d = join(d, oval(wide - 0.023, y - 1.6555, z + 0.0765 + 0.003 * m, 0.028, 0.0095, 0.0095 + 0.005 * m), 0.028);
    // Eyes sit in shallow hollows.
    d = cut(d, oval(x - 0.0325, y - 1.6345, z + 0.107, 0.021, 0.0125, 0.0155), 0.022);
    d = join(d, ball(x - 0.0318, y - 1.6345, z + 0.0735, 0.0134), 0.005);
    d = join(d, oval(x - 0.032, y - 1.643, z + 0.0815, 0.0185, 0.0052, 0.0082), 0.006);
    d = join(d, oval(x - 0.032, y - 1.6255, z + 0.081, 0.0165, 0.0038, 0.007), 0.007);
    // The lids stand a little proud of the ball, so the opening has a rim that takes the light, and the upper one folds above it.
    if (z < -0.055 && Math.abs(x - 0.032) < 0.024 && Math.abs(y - 1.635) < 0.02) {
      const inside = eyeOpening(x, y), fold = y - 1.6344 - 0.0098 + 26 * (x - 0.031) ** 2;
      d += 0.0017 * smooth(-0.0006, 0.0011, inside) - 0.0007 * bump(inside, -0.0012, 0.0013) + 0.0011 * bump(fold, 0, 0.0016) * smooth(0.019, 0.012, Math.abs(x - 0.032));
    }
    // Nose: a narrow bridge, a rounded tip, wings set back beside it and the strip between the nostrils.
    d = join(d, rod(x, y, z, [0, 1.647, -0.0915], [0, 1.612, -0.1045 - 0.001 * m], 0.0048 + 0.0011 * m, 0.0057 + 0.0012 * m), 0.017);
    d = join(d, oval(x, y - 1.6048 - 0.0008 * (1 - m), z + 0.107 + 0.0017 * m, 0.0077 + 0.0013 * m, 0.0072, 0.0088), 0.009);
    d = join(d, oval(x - 0.0106 - 0.0012 * m, y - 1.6012, z + 0.0985, 0.0053 + 0.0007 * m, 0.0064, 0.0098), 0.009);
    d = join(d, rod(x, y, z, [0, 1.5972, -0.107], [0, 1.593, -0.093], 0.0026, 0.0034), 0.006);
    d = cut(d, oval(x - 0.0064, y - 1.5945, z + 0.108, 0.0031, 0.0026, 0.0048), 0.003);
    // Lips, with the corners set back.
    d = join(d, oval(wide - 0.008, y - 1.5752, z + 0.0885 - x * x * 17, 0.0175, 0.0042 + 0.0006 * (1 - m) - 0.0016 * smooth(0.0, 0.012, wide - 0.008), 0.0092 - 0.003 * smooth(0.009, 0.02, x)), 0.0085);
    d = join(d, oval(x, y - 1.5665, z + 0.0885 - x * x * 17, 0.0205, 0.0054 + 0.0013 * (1 - m) - 0.0026 * smooth(0.006, 0.019, x), 0.0098 + 0.0007 * (1 - m) - 0.0035 * smooth(0.009, 0.02, x)), 0.0085);
    // The furrow between them runs out before the corners, or it would end in a pit in the cheek.
    d = cut(d, oval(x, y - 1.5712, z + 0.1015 - x * x * 14, 0.0215, 0.0032 - 0.001 * smooth(0.008, 0.02, x), 0.0045) + 0.012 * smooth(0.0205, 0.03, x), 0.0075);
    // The groove under the nose.
    d += 0.0009 * bump(x, 0, 0.0028) * smooth(1.578, 1.5815, y) * smooth(1.592, 1.588, y) * smooth(-0.07, -0.08, z);
    // Ears: broad above and narrow at the lobe, with a rolled rim, an inner fold, a bowl and the flap in front of it.
    const ex = x - 0.0755, ey = y - 1.6255, ez = z - 0.0075;
    const lean = ex * 0.94 - ez * 0.34, back = ez * 0.94 + ex * 0.34 - ey * 0.2;
    const broad = lerp(0.0125, 0.0188, smooth(-0.03, 0.008, ey));
    let ear = oval(lean, ey, back, 0.0078, 0.0315, broad);
    ear = cut(ear, oval(lean - 0.0085, ey - 0.0045, back + 0.001, 0.0072, 0.0222, broad - 0.0052), 0.003);
    ear = join(ear, rod(lean, ey, back, [0.0022, 0.012, 0.0035], [0.0026, -0.0115, 0.006], 0.0021, 0.0027), 0.003);
    ear = cut(ear, oval(lean - 0.006, ey + 0.002, back + 0.003, 0.0082, 0.0088, 0.0062), 0.003);
    ear = join(ear, oval(lean - 0.002, ey + 0.0035, back + 0.0118, 0.0034, 0.0052, 0.003), 0.004);
    d = join(d, ear, 0.008);
    return d;
  });
}
const neckShape = (kind) => {
  const k = thick[kind].neck, chest = trunk(kind, () => 0.004);
  return mirror((x, y, z) => {
    let d = rod(x, y, z, [0, 1.43, 0.026], [0, 1.585, 0.012], 0.0585 * k, 0.0535 * k);
    d = join(d, rod(x, y, z, [0.012, 1.45, -0.026], [0.05, 1.585, 0.018], 0.012 * k, 0.014 * k), 0.03);
    d = join(d, rod(x, y, z, [0.075, 1.425, 0.03], [0.025, 1.52, 0.04], 0.018 * k, 0.018 * k), 0.05);
    // The top of the chest shows inside a neckline.
    return join(d, meet(meet(chest(x, y, z), Math.hypot(x, z - 0.004) - 0.104, 0.01), 1.345 - y, 0.004), 0.02);
  });
};

/**
 * Height of the hairline around the head: a low peak over the brow, corners that run back above the temples, then down to the
 * sideburn, over the ear and to the nape. `aboveLine` in src/people/paint.ts colours the roots along the same line.
 */
export function hairline(x, z) {
  const a = Math.atan2(Math.abs(x), -(z - 0.012));
  const front = 1.707 + 0.004 * smooth(0.12, 0.5, a);
  return a < 1.32 ? lerp(front, 1.632, smooth(0.58, 1.28, a)) : a < 1.95 ? lerp(1.632, 1.655, smooth(1.32, 1.6, a)) : lerp(1.655, 1.568, smooth(1.8, 2.2, a));
}
/** Hair hugs the scalp. `calm` leaves out the ripples of single locks, for people far away. Thickness runs from below zero, where skin shows, to a few centimetres. */
function hair(kind, style, calm = false) {
  const top_ = skull(kind), below = neckShape(kind);
  const head = (x, y, z) => join(top_(x, y, z), below(x, y, z), 0.02);
  const parted = style === "long" || style === "bob" || style === "wavy";
  // Parted hair falls from the parting across the corners of the forehead and joins the curtain in front of the ear.
  const line = (x, z) => {
    const y = hairline(x, z);
    if (!parted || z > 0.012) return y;
    const from = Math.abs(x - 0.012 * smooth(0.05, 0, Math.abs(x)));
    return Math.min(y, Math.max(y - 0.026, 1.715 - 13 * from * from));
  };
  const strands = (x, y, z, fine) => {
    if (calm) return 0;
    const a = Math.atan2(x, -(z - 0.03)), h = y - 1.6;
    // Hair falls away from a crown at the back and sweeps to one side in front.
    return 0.55 * noise(a * fine + h * 6, h * 9 + 3, 2) + 0.45 * noise(a * fine * 2.1 - h * 9, h * 14, 7);
  };
  const styles = {
    short: (x, y, z, up) => 0.0015 + 0.0135 * smooth(0.01, 0.13, y - 1.61) + 0.011 * smooth(0.02, -0.07, z) * smooth(1.712, 1.745, y) + (0.0025 + 0.006 * smooth(1.68, 1.74, y)) * strands(x, y, z, 6) * smooth(0.0, 0.04, up),
    neat: (x, y, z, up) => 0.002 + 0.013 * smooth(0.0, 0.12, y - 1.62) + 0.006 * smooth(1.71, 1.745, y) * lerp(1, 0.35, smooth(0.018, 0.026, x)) + 0.0025 * strands(x, y, z, 9),
    buzz: (x, y, z, up) => 0.0035 + 0.002 * smooth(0, 0.05, up),
    curls: (x, y, z, up) => 0.004 + 0.027 * smooth(0.0, 0.07, up) + (0.003 + 0.007 * smooth(0, 0.04, up)) * noise(x * 52, y * 52, z * 52) + 0.0022 * noise(x * 95, y * 95, z * 95),
    afro: (x, y, z, up) => 0.006 + 0.012 * smooth(0, 0.03, up),
    swept: (x, y, z, up) => 0.006 + 0.016 * smooth(0.0, 0.07, up) + 0.004 * strands(x, y, z, 8),
  };
  const base = styles[{ long: "swept", wavy: "swept", bob: "swept", bun: "swept", tail: "swept", braids: "swept" }[style] ?? style];
  const pulled = style === "bun" || style === "tail" || style === "braids";
  const f = (x, y, z) => {
    const h = head(x, y, z);
    const up = y - line(x, z);
    // Over the brow hair leans back off the skin a little at a time. Without that the front edge stands out like the peak of a cap.
    const brow = smooth(-0.015, -0.055, z);
    const grow = smooth(-0.006, z > 0.03 ? 0.016 : lerp(0.01, style === "buzz" ? 0.012 : pulled || parted ? 0.03 : 0.022, brow), up);
    const full = pulled ? base(x, y, z, up) * 0.62 : base(x, y, z, up);
    // At the temples parted hair lies close, or it would jut out in front of the curtain.
    let d = h - lerp(-0.006, parted ? lerp(full, Math.min(full, 0.0075), brow * smooth(1.722, 1.695, y)) : full, grow);
    // Below the hairline there is nothing, or it would show at the throat when the head tips.
    d += 0.075 * smooth(-0.012, -0.045, up);
    if (style === "afro") {
      // A round cloud, flat where the face is.
      const cloud = oval(x, y - 1.692, z - 0.03, 0.113, 0.108, 0.114) - 0.005 * noise(x * 38, y * 38, z * 38) - 0.003 * noise(x * 80, y * 80, z * 80);
      d = join(d, meet(cloud, -(up + 0.004) * 0.9 + 0.03 * smooth(-0.02, 0.05, z) * -1, 0.03), 0.02);
      return d;
    }
    if (parted) {
      const end = style === "bob" ? 1.5 : style === "long" ? 1.35 : 1.375;
      // A curtain behind the ears: it follows the head, draws in at the neck and spreads over the shoulders.
      const drop = smooth(1.56, 1.42, y), near = smooth(1.735, 1.655, y);
      const wide = 0.07 + 0.0245 * near - 0.008 * smooth(1.62, 1.53, y) + 0.026 * drop, deep = 0.07 + 0.026 * near - 0.014 * smooth(1.62, 1.52, y) + 0.014 * drop;
      let fall = oval(x, 0, z - 0.026 - 0.032 * drop, wide, 1, deep);
      fall = meet(fall, end - y + (calm ? 0 : 0.012 * noise(x * 40, 3, z * 40)), 0.03);
      fall = meet(fall, y - 1.735, 0.03);
      fall = cut(fall, oval(x, (y - 1.56) * 0.35, z + 0.055, 0.0685, 1, 0.092), 0.02);
      if (!calm) fall = fall - 0.0055 * noise(Math.atan2(x, z) * 8, y * 3.2, 1) - 0.003 * noise(Math.atan2(x, z) * 19, y * 4, 5);
      d = join(d, fall, 0.022);
    }
    if (style === "bun") {
      const b = ball(x, y - 1.738, z - 0.098, 0.04) - 0.004 * noise(Math.atan2(x, y - 1.738) * 3, z * 60, 4);
      d = join(d, b, 0.012);
    }
    if (style === "tail") {
      let t = rod(x, y, z, [0, 1.69, 0.103], [0, 1.655, 0.142], 0.014, 0.022);
      t = join(t, rod(x, y, z, [0, 1.655, 0.142], [0, 1.52, 0.14], 0.023, 0.022), 0.02);
      t = join(t, rod(x, y, z, [0, 1.52, 0.14], [0.004, 1.42, 0.128], 0.022, 0.007), 0.02);
      d = join(d, t - 0.004 * noise(Math.atan2(x, z - 0.14) * 2.5, y * 7, 1), 0.01);
    }
    return d;
  };
  f.above = (x, y, z) => y - line(x, z);
  f.thick = (x, y, z) => head(x, y, z);
  return f;
}
/** A short full beard: along the jaw and chin, up to the ears, and over the lip. */
function beard(kind) {
  const head = skull(kind);
  const above = (x, y, z) => {
    const ax = Math.abs(x);
    // Lower edge under the jaw, upper edge from the sideburn down the cheek and round the mouth.
    const cheek = lerp(1.57, 1.644, smooth(0.034, 0.072, ax)), lip = 1.5925 - 0.004 * smooth(0.004, 0.0, ax) - 0.006 * smooth(0.014, 0.03, ax);
    const top = Math.max(ax < 0.031 ? lip : 0, cheek) - y, low = y - lerp(1.528, 1.552, smooth(-0.06, 0.0, z));
    const mouth = Math.hypot(x / 0.0245, (y - 1.5695) / 0.0085) - 1;
    return Math.min(top, low, mouth * 0.016, (0.008 - z) * 0.7);
  };
  const f = (x, y, z) => head(x, y, z) - lerp(-0.006, 0.0026 + 0.0042 * smooth(1.565, 1.535, y) * smooth(0.04, 0.01, Math.abs(x)), smooth(-0.001, 0.0065, above(x, y, z)));
  f.above = above;
  return f;
}
/** Knit beanie and a plain ball cap. Hair is pressed flat inside them, so they stand a little off the skull. */
function beanie(kind) {
  const head = skull(kind);
  return (x, y, z) => {
    const low = 1.669 + 0.014 * smooth(0.02, -0.09, z) - 0.02 * smooth(0.02, 0.1, z), turn = Math.atan2(x, z);
    const crown = join(oval(x, y - 1.692, z - 0.018, 0.0905, 0.106, 0.113), oval(x, y - 1.765, z - 0.038, 0.055, 0.042, 0.066), 0.05);
    let d = Math.min(crown, head(x, y, z) - 0.009) - 0.0011 * Math.cos(turn * 44) - 0.0022 * crease(turn * 1.7, y * 16, 3) * smooth(1.72, 1.76, y);
    d = meet(d, low + 0.02 - y, 0.01);
    const cuff = meet(meet(Math.min(crown, head(x, y, z) - 0.009) - 0.0062 - 0.0011 * Math.cos(turn * 44), low - y, 0.007), y - low - 0.05, 0.008);
    return join(d, cuff, 0.003);
  };
}
function cap(kind) {
  const head = skull(kind);
  return (x, y, z) => {
    const low = 1.686 + 0.01 * smooth(0.02, -0.09, z) - 0.026 * smooth(0.0, 0.1, z), turn = Math.atan2(x, z - 0.01);
    const seam = 0.0011 * Math.exp(-((Math.sin(turn * 3) * 7) ** 2));
    // The front panels stand up straight before they round over.
    const crown = join(oval(x, y - 1.69, z - 0.012, 0.0905, 0.103, 0.111), oval(x, y - 1.728, z + 0.03, 0.062, 0.056, 0.062), 0.04);
    let d = meet(Math.min(crown, head(x, y, z) - 0.007) + seam, low - y, 0.004);
    d = join(d, ball(x, y - 1.794, z - 0.012, 0.0062), 0.004);
    // A bill, bent down at the sides.
    const out = clamp((-z - 0.085) / 0.085), sag = 1.6985 - 5.6 * x * x - 0.012 * out, plan = Math.pow(Math.pow(Math.abs(x) / 0.083, 2.5) + Math.pow(Math.max(0, -z - 0.075) / 0.103, 2.5), 0.4) - 1;
    const bill = meet(meet(Math.abs(y - sag) - 0.002, plan * 0.07, 0.003), z + 0.07, 0.008);
    return join(d, bill, 0.006);
  };
}

// Hands

function hand(kind) {
  const k = kind === "m" ? 1 : 0.9;
  const F = J("fingersR");
  const a = [F[0] - W[0], F[1] - W[1], F[2] - W[2]], l = Math.hypot(...a);
  const along = a.map((v) => v / l);
  // The palm faces the thigh, so the hand is thin across the body and wide from front to back.
  const wide = [0, 0, -1];
  let n = [along[1] * wide[2] - along[2] * wide[1], along[2] * wide[0] - along[0] * wide[2], along[0] * wide[1] - along[1] * wide[0]];
  const nl = Math.hypot(...n); n = n.map((v) => v / nl);
  const w = [n[1] * along[2] - n[2] * along[1], n[2] * along[0] - n[0] * along[2], n[0] * along[1] - n[1] * along[0]];
  const flipW = w[2] > 0 ? -1 : 1;
  const local = (x, y, z) => { const p = [x - W[0], y - W[1], z - W[2]]; const d = (v) => p[0] * v[0] + p[1] * v[1] + p[2] * v[2]; return [d(n) / k, d(along) / k, (d(w) * flipW) / k]; };
  // Which way along `n` is the palm: toward the body.
  const palm = n[0] > 0 ? -1 : 1;
  const fingers = [[0.029, 0.066, 0.0086], [0.0098, 0.074, 0.009], [-0.0095, 0.069, 0.0086], [-0.027, 0.054, 0.0076]];
  return (x, y, z) => {
    const [u, s, v] = local(Math.abs(x), y, z), q = u * palm;
    let d = box(q, s - 0.05, v - 0.002, 0.0125, 0.046, 0.0385 - 0.006 * smooth(0.06, 0.0, s), 0.0118);
    d = join(d, rod(q, s, v, [0, -0.045, 0.0], [0, 0.012, 0.002], 0.024, 0.022), 0.022);
    d = join(d, oval(q - 0.007, s - 0.034, v - 0.022, 0.013, 0.03, 0.014), 0.014);
    for (const [c, len, r] of fingers) {
      const b = 0.088 - Math.abs(c) * 0.18;
      let f = rod(q, s, v, [0.0, b, c], [0.0065, b + len * 0.46, c * 0.99], r, r * 0.94);
      f = join(f, rod(q, s, v, [0.0065, b + len * 0.46, c * 0.99], [0.021, b + len * 0.96, c * 0.95], r * 0.94, r * 0.8), 0.004);
      d = join(d, f, 0.0055);
    }
    let t = rod(q, s, v, [0.004, 0.022, 0.028], [0.012, 0.056, 0.0475], 0.0125, 0.0108);
    t = join(t, rod(q, s, v, [0.012, 0.056, 0.0475], [0.018, 0.088, 0.0475], 0.0104, 0.0085), 0.006);
    return join(d, t, 0.012);
  };
}

// Shoes. `z` runs from the heel at 0.075 to the toe at -0.205.
const soleWide = (z) => { const t = (0.075 - z) / 0.28; return 0.0465 * Math.pow(Math.max(0, 1 - Math.pow(Math.abs(t * 2 - 1), 3.2)), 0.42) * (0.8 + 0.22 * smooth(0.35, 0.75, t)); };
const soleMid = (z) => { const t = (0.075 - z) / 0.28; return 0.104 + 0.006 * smooth(0.3, 0.8, t) - 0.008 * smooth(0.75, 1, t); };
function shoe(part) {
  return mirror((x, y, z) => {
    const cx = x - soleMid(z), t = (0.075 - z) / 0.28;
    const spring = 0.012 * smooth(0.78, 1.02, t) + 0.003 * smooth(0.12, 0, t);
    const w = soleWide(clamp(z, -0.2, 0.07));
    const plan = Math.max(Math.abs(cx) - w, -0.03) + Math.max(0, Math.max(z - 0.072, -0.202 - z)) * 1.5;
    if (part === "sole") {
      const top = 0.03 + 0.006 * smooth(0.4, 0, t) - 0.003 * smooth(0.5, 0.9, t);
      const h = y - spring;
      let d = meet(plan, Math.abs(h - top / 2 - 0.0005) - top / 2, 0.009);
      return d + 0.0012 * smooth(0.0015, 0, Math.abs(h - 0.012));
    }
    // Upper: a last that rises from the toe box to the collar.
    const tall = lerp(0.118, 0.052, smooth(0.22, 0.82, t)) + 0.004 * smooth(0.12, 0, t);
    let d = oval(cx, y - 0.026, 0, w * 0.99 + 0.0005, tall - 0.026 + spring * 0.6, 10);
    d = Math.max(d, Math.max(z - 0.07, -0.198 - z) * 0.7);
    d = meet(d, plan - 0.0005, 0.02);
    d = meet(d, 0.02 - y, 0.004);
    if (part === "laces") {
      const on = smooth(0.35, 0.4, t) * smooth(0.72, 0.66, t);
      const row = Math.abs(((t - 0.38) * 17) % 1 - 0.5) / 17 * 0.28;
      return Math.max(d - 0.0042, row - 0.0036, Math.abs(cx) - 0.021, 0.36 - t, t - 0.7, 0.04 - y) + (1 - on) * 0.002;
    }
    // Tongue and eyelet edge, toe cap line, heel tab.
    d -= 0.0032 * smooth(0.024, 0.02, Math.abs(cx)) * smooth(0.74, 0.7, t) * smooth(0.28, 0.34, t);
    d += 0.0012 * Math.exp(-(((t - 0.79) / 0.012) ** 2));
    d -= 0.003 * smooth(0.13, 0.08, t) * smooth(0.05, 0.07, y);
    return d;
  });
}

// Clothes. Each returns the solid, its box, and cloth creases already pressed in.

const pocketLine = (d, k = 0.0022) => k * Math.exp(-((d / 0.003) ** 2));

export function jeans(kind, { hem = 0.085, ease = 0.009, low = 0.0, fit = 1, long = true } = {}) {
  const k = thick[kind].leg;
  const hips = trunk(kind, (y) => 0.007 + 0.004 * smooth(1.0, 0.9, y), 2.2);
  // Keep the seat fitted and let the denim fall almost straight below the knee.
  const relaxed = smooth(0.72, 0.91, fit);
  const knee = 0.058 * k + ease + 0.009 * relaxed;
  const cuff = 0.042 + ease + 0.019 * relaxed + 0.006 * (fit - 0.84);
  const thigh = thighRows(k, ease).map(([s, width, front, back]) => {
    const extra = (0.004 + 0.009 * relaxed) * smooth(0.07, 0.39, s);
    return [s, width + extra, front + extra, back + extra];
  });
  const legs = leg(thigh, [
    [-0.03, knee, knee + 0.004, knee - 0.004],
    [0.05, knee - 0.002, knee - 0.002, knee + 0.001],
    [0.13, knee - 0.003, knee - 0.005, 0.066 * k + ease + 0.004 * relaxed],
    [0.25, lerp(knee, cuff, 0.7), cuff + 0.005, cuff + 0.01],
    [0.34, cuff + 0.002, cuff + 0.009, cuff + 0.004],
    [0.4 - low, cuff, cuff + 0.012, cuff + 0.002],
    [0.44, cuff, cuff + 0.012, cuff + 0.002],
  ]);
  return (x, y, z) => {
    const ax = Math.abs(x);
    let d = meet(hips(x, y, z), 0.83 - y, 0.05);
    const l = legs(ax, y, z), s = legs.s, turn = legs.turn;
    d = join(d, l, 0.045 * smooth(0.8, 0.95, y) + 0.004);
    d = meet(d, y - 1.03, 0.006);
    const seed = x > 0 ? 3.1 : 11.7;
    // Creases: behind and beside the knee, stacked at the hem, fanned from the crotch, slack under the seat.
    const back = 0.5 - 0.5 * Math.cos(turn);
    let c = (0.0042 * bump(s, 0.42, 0.075) * (0.5 + 0.8 * back) + (long ? 0.004 * bump(s, 0.77, 0.062) : 0) + 0.0016 * smooth(0.1, 0.25, s)) * rings(s, turn, 17, 0.55, seed);
    // A diagonal break over the shoe, fading out behind the ankle.
    if (long) {
      const fold = s + 0.024 * Math.sin(turn + seed);
      c += (1 - back) * (0.003 + 0.003 * relaxed) * (bump(fold, 0.778, 0.021) - 0.7 * bump(fold, 0.748, 0.014));
    }
    c += 0.0022 * smooth(0.12, 0.3, s) * crease(Math.cos(turn) * 1.3 + seed, Math.sin(turn) * 1.3, s * 6);
    const fan = Math.hypot(ax, y - 0.86);
    c += 0.0042 * smooth(1.0, 0.93, y) * smooth(0.74, 0.86, y) * crease(Math.atan2(y - 0.86, ax + 0.01) * 2.6 + (z > 0 ? 5 : 0), fan * 3, seed) * (z < 0 ? 1 : 0.8);
    d -= c * smooth(1.02, 0.97, y);
    // Side seam, back pockets and yoke.
    d += pocketLine(Math.sin(turn) > 0.6 && y < 0.93 ? Math.cos(turn) * 0.06 : 1, 0.0016);
    if (z > 0.03 && y > 0.82) {
      const px = Math.abs(ax - 0.082) - 0.052, py = Math.max(y - 0.955, 0.835 + 0.012 * smooth(0.03, 0, Math.abs(ax - 0.082)) - y);
      const edge = Math.max(px, py);
      d -= 0.0028 * smooth(0.002, -0.002, edge);
      d += pocketLine(y - 0.985 + ax * 0.12, 0.0015);
    }
    // Waistband
    d -= 0.002 * smooth(0.988, 0.992, y);
    if (!long) return meet(d, hem - y, 0.004);
    return meet(d, 0.073 + 0.022 * smooth(0, -0.06, z) + 0.004 * noise(x * 30, 1, z * 30) - y, 0.005);
  };
}
export const shorts = (kind) => {
  const k = thick[kind].leg;
  const hips = trunk(kind, () => 0.009, 2.2);
  const legs = loft(HIP, KNEE, [[-0.07, 0.08 * k, 0.082 * k, 0.1 * k], [0.02, 0.09 * k, 0.095 * k, 0.106 * k], [0.14, 0.098 * k, 0.103 * k, 0.106 * k], [0.3, 0.086 * k, 0.094 * k, 0.092 * k], [0.4, 0.086 * k, 0.094 * k, 0.092 * k]]);
  return (x, y, z) => {
    let d = meet(hips(x, y, z), 0.83 - y, 0.05);
    const l = legs(Math.abs(x), y, z);
    d = join(d, l, 0.035 * smooth(0.8, 0.92, y) + 0.003);
    d -= 0.006 * smooth(1.0, 0.8, y) * crease(Math.cos(legs.turn) * 1.7 + (x > 0 ? 2 : 9), Math.sin(legs.turn) * 1.7, legs.along * 3.2) * 0.8;
    d = meet(d, y - 1.03, 0.006);
    return meet(d, 0.6 + 0.006 * noise(x * 14, 4, z * 14) - y, 0.005);
  };
};
export function bareLegs(kind) {
  const k = thick[kind].leg;
  const f = leg(thighRows(k * 0.97, 0), shinRows(k, 0));
  return mirror((x, y, z) => { let d = f(x, y, z); d = join(d, oval(x - 0.099, y - 0.5, z + 0.036, 0.026, 0.032, 0.02), 0.03); d = join(d, oval(x - 0.102, y - 0.092, z - 0.012, 0.037, 0.014, 0.02), 0.02); return meet(d, 0.055 - y, 0.01); });
}
export const socks = (kind) => { const f = bareLegs(kind); return (x, y, z) => meet(f(x, y, z) - 0.0035 - 0.0008 * Math.cos(y * 900), y - 0.155, 0.004); };

const sleeveLong = (k, e) => [
  [[-0.035, 0.026 * k + e * 0.6, 0.044 * k + e, 0.044 * k + e, -0.016], [0.0, 0.041 * k + e * 0.8, 0.056 * k + e, 0.056 * k + e, -0.012], [0.045, 0.051 * k + e, 0.062 * k + e, 0.062 * k + e, -0.004], [0.11, 0.052 * k + e, 0.059 * k + e], [0.2, 0.047 * k + e, 0.052 * k + e], [0.3, 0.043 * k + e, 0.048 * k + e]],
  [[-0.02, 0.043 * k + e, 0.048 * k + e], [0.07, 0.044 * k + e, 0.047 * k + e], [0.15, 0.04 * k + e, 0.042 * k + e], [0.205, 0.037 * k + e, 0.039 * k + e], [0.232, 0.031 * k + e * 0.5, 0.033 * k + e * 0.5], [0.262, 0.0285 * k + e * 0.3, 0.031 * k + e * 0.3]],
];
/** Upper garment. `kindOf`: hoodie, sweater, jacket or tee. */
export function top(kind, kindOf) {
  const k = thick[kind].arm;
  const set = { tee: [0.02, 0.012, 0.925], sweater: [0.024, 0.016, 0.93], hoodie: [0.03, 0.022, 0.92], jacket: [0.033, 0.025, 0.915] }[kindOf];
  const [room, sleeveRoom, hem] = set, skin = neckShape(kind);
  const rib = kindOf !== "tee";
  // Bridge the waist hollow, then gather heavier fabric into a fitted band.
  const body = trunk(kind, (y) => {
    const waist = (kind === "m" ? 0.014 : kindOf === "tee" ? 0.013 : 0.018) * bump(y, 1.094, 0.107);
    const band = rib ? 0.009 * bump(y, 1.0, 0.041) - 0.009 * smooth(1, 0.95, y) : 0;
    return room * (1 - 0.58 * smooth(1.34, 1.48, y)) + waist + band;
  }, 2.4);
  const [upper, lower] = sleeveLong(k, sleeveRoom);
  const sleeves = rib ? arm(upper, lower) : loft(S, E, [
    ...upper.slice(0, 3),
    [0.12, 0.052 * k + sleeveRoom, 0.061 * k + sleeveRoom],
    [0.23, 0.053 * k + sleeveRoom, 0.064 * k + sleeveRoom],
  ], { round: 0.022 });
  // Whatever is worn below, the hem hangs clear of it.
  const under = [jeans(kind, kind === "m" ? {} : { ease: 0.006, fit: 0.84 }), kindOf === "tee" ? shorts(kind) : () => 1];
  const f = (x, y, z) => {
    const ax = Math.abs(x);
    let b = body(x, y, z);
    if (y < 1.03 && y > 0.86 && ax < 0.26 && b < 0.05) b = join(b, meet(Math.min(under[0](x, y, z), under[1](x, y, z)) - 0.0045, y - 1.0, 0.02), 0.012);
    let a = sleeves(ax, y, z);
    const s = rib ? sleeves.s : sleeves.along, turn = sleeves.turn, seed = x > 0 ? 1.7 : 8.3;
    f.body = b; f.sleeve = a; f.s = s;
    if (kindOf !== "tee") {
      const inner = 0.6 + 0.4 * Math.cos(turn);
      a -= (0.0052 * bump(s, 0.285, 0.07) * inner + 0.0058 * bump(s, 0.47, 0.05) + 0.0022) * rings(s, turn, 18, 0.6, seed) * smooth(0.505, 0.492, s) * smooth(-0.02, 0.06, s);
      const fold = s + 0.017 * Math.sin(turn + seed);
      a -= 0.004 * (bump(fold, 0.464, 0.02) - 0.75 * bump(fold, 0.438, 0.014));
      a += 0.0009 * smooth(0.505, 0.512, s) * (1 + Math.cos(turn * 22));
    } else a -= 0.0024 * crease(Math.cos(turn) * 1.1 + seed, Math.sin(turn) * 1.1, s * 7) * smooth(0.0, 0.06, s);
    if (kindOf === "tee") a = meet(a, s - 0.208, 0.003);
    let d = join(b, a, kindOf === "tee" ? 0.036 : 0.05);
    // Cloth hangs from the shoulders, gathers over the hem and pulls at the armpit.
    // Drawn on a circle, so the pattern meets itself in the middle of the front.
    const t = Math.atan2(x, z), round = Math.sin(t), ahead = Math.cos(t);
    // Over the chest the folds are broad. A thin valley there would catch one corner of a coarse mesh and show as a stain.
    const fold = [round * 2.3 + 7, y * 3 + ax * 3, ahead * 2.3 + 4], sharp = smooth(1.17, 1.05, y);
    const drape = smooth(1.4, 1.2, y) * 0.0044 * ((1 - sharp) * 0.7 * noise(...fold) + (sharp > 0 ? sharp * crease(...fold) : 0)) + (rib ? 0.0034 : 0.0022) * bump(y, rib ? 1.012 : 0.99, 0.04) * crease(round * 3.6 + 5, y * 12 + 0.6 * Math.sin(t * 3), ahead * 3.6 + 9);
    const pit = Math.hypot(ax - 0.172, (y - 1.31) * 0.8);
    const pull = 0.0017 * bump(pit, 0.07, 0.05) * smooth(0.03, 0.07, pit) * crease(Math.atan2(y - 1.31, ax - 0.172) * 2.6 + seed, pit * 9, z * 5);
    d -= (drape + pull) * smooth(0.02, 0.0, b - a) * smooth(hem + 0.048, hem + 0.078, y) + pull * smooth(0, 0.02, b - a);
    if (rib) d += 0.0036 * smooth(hem + 0.052, hem + 0.044, y);
    // Shoulder seam
    d += 0.0011 * Math.exp(-(((s - 0.028) / 0.0035) ** 2)) * smooth(0.05, 0.02, Math.abs(b - a));
    if (kindOf === "hoodie") {
      // Front pouch pocket
      if (z < 0) { const e = Math.max(ax - lerp(0.135, 0.095, smooth(0.99, 1.1, y)), Math.max(1.108 - 0.0 - 0.165 - y, y - 1.108)); d -= 0.0042 * smooth(0.003, -0.003, e); }
    }
    if (kindOf === "jacket" && z < 0) { d -= 0.0015 * smooth(0.0145, 0.0125, ax) * smooth(1.44, 1.42, y); d += 0.0025 * smooth(0.003, 0.001, ax); }
    const sag = (rib ? 0.003 : 0.006) * Math.cos(2 * t) + 0.002 * Math.sin(3 * t);
    d = meet(d, hem - 0.011 - sag - y, 0.003);
    // Neck opening
    const plain = kindOf === "tee" || kindOf === "sweater";
    const open = plain
      ? Math.hypot(x, (z - 0.001) * (z < 0.001 ? 1.12 : 1)) - (kindOf === "tee" ? 0.073 : 0.075)
      : Math.hypot(x * 0.95, z - 0.004 + (y - 1.47) * 0.45) - 0.07 * (kind === "m" ? 1 : 0.94);
    // A flat band of ribbing around it.
    if (plain && y > 1.36) { const wide = kindOf === "tee" ? 0.017 : 0.022; d -= (kindOf === "tee" ? 0.0016 : 0.003) * smooth(wide + 0.003, wide - 0.003, open); }
    // Cloth stays just under the skin of the chest, so nothing dark shows between them.
    d = cut(d, meet(open + (plain ? 0.009 : 0), plain ? Math.max(1.36 - y, -0.011 - skin(x, y, z)) : 1.44 - y, 0.01), 0.008);
    return d;
  };
  return f;
}
/** A hood lying down the back: a thick roll behind the neck that thins toward the throat, with the bag of it hanging below. */
export function hood(kind, lift = 0) {
  const w = kind === "m" ? 1 : 0.9;
  return (x, y, z) => {
    const ax = Math.abs(x) / w, a = Math.atan2(ax, z - 0.002);
    y -= lift;
    const back = smooth(2.6, 0.5, a);
    // In front the two edges drop and cross low on the throat, so the neck shows. A level ring there reads as a roll neck.
    const throat = smooth(1.9, 2.95, a);
    const cy = lerp(1.44, 1.468, back) - 0.03 * throat, r = lerp(0.071, 0.083, back) + 0.012 * back + 0.007 * throat;
    const thin = lerp(0.015, 0.039, back) - 0.0045 * throat, tall = lerp(0.022, 0.041, back) - 0.004 * throat;
    const u = Math.hypot(ax, z - 0.002 - 0.01 * back) - r, v = y - cy;
    // The roll leans outward behind, as cloth does over a collar.
    const lean = 0.42 * back, p = u * Math.cos(lean) + v * Math.sin(lean), q = v * Math.cos(lean) - u * Math.sin(lean);
    const k0 = Math.hypot(p / thin, q / tall), k1 = Math.hypot(p / (thin * thin), q / (tall * tall));
    let d = k1 < 1e-6 ? -thin : (k0 * (k0 - 1)) / k1;
    let bag = oval(ax, y - 1.41 + 1.2 * ax * ax, z - 0.123, 0.132, 0.08, 0.046);
    bag = join(bag, oval(ax, y - 1.354, z - 0.134, 0.078, 0.055, 0.035), 0.06);
    d = join(d, bag, 0.045);
    // The mouth is a soft furrow along the top of the roll.
    d += 0.0135 * back * Math.exp(-(((p - 0.004) / 0.0085) ** 2)) * smooth(-0.004, 0.012, q) * smooth(1.75, 1.2, a);
    const tuck = y - 1.395 - 2.5 * ax * ax + 0.04 * x;
    d += 0.005 * bump(tuck, 0, 0.014) * smooth(0.12, 0.16, z);
    d -= 0.0042 * back * crease(x * 9 + 3, y * 13 - ax * 12, 3) + 0.0012 * crease(a * 2.2, y * 9, 12);
    d += 0.0018 * Math.exp(-((x / 0.0024) ** 2)) * smooth(0.06, 0.1, z);
    return cut(d, meet(Math.hypot(x * 0.96, z - 0.004) - 0.0585 * w, 1.36 - y, 0.01), 0.008);
  };
}
/** Collar of a zipped jacket, open at the throat. */
export const collar = (kind) => (x, y, z) => {
  const w = kind === "m" ? 1 : 0.92, a = Math.atan2(Math.abs(x), z);
  const h = lerp(1.452, 1.482, smooth(2.6, 0.5, a));
  const u = Math.hypot(x / w, z - 0.004) - 0.081 + (y - 1.45) * 0.2;
  let d = box(u, y - h, 0, 0.0055, 0.024, 9, 0.005);
  d = Math.max(d, 0.021 + (1.5 - y) * 0.16 - Math.abs(x) - Math.max(0, z) * 9);
  return d - 0.0012 * crease(a * 3, y * 18, 2);
};

// Bags

export function pack(part, kind = "m", worn = "jacket") {
  const body = trunk(kind, () => 0.03);
  const shell = (x, y, z) => {
    // Hugs the back: hollowed to the spine, fuller low down.
    const lean = z - 0.206 - 0.018 * smooth(1.32, 1.0, y) + 0.02 * smooth(1.3, 1.45, y);
    const wide = 0.143 - 0.012 * smooth(1.25, 1.44, y) + 0.004 * bump(y, 1.08, 0.12);
    return box(x, y - 1.205, lean, wide, 0.232, 0.076, 0.048);
  };
  const front = (x, y, z) => box(x, y - 1.108, z - 0.296 - 0.006 * smooth(1.2, 1.0, y), 0.113, 0.106, 0.034, 0.026);
  const small = (x, y, z) => box(x, y - 1.303, z - 0.27 + 0.02 * smooth(1.28, 1.36, y), 0.098, 0.058, 0.026, 0.02);
  if (part === "bag") return (x, y, z) => {
    const ax = Math.abs(x);
    let d = shell(x, y, z);
    const sag = (0.0034 * smooth(1.35, 1.0, y) + 0.0012) * crease(x * 9, y * 10 + z * 6, 5);
    d = join(d, front(x, y, z), 0.008);
    d = join(d, small(x, y, z), 0.008);
    d = join(d, box(ax - 0.147, y - 1.052, z - 0.21, 0.016, 0.07, 0.052, 0.014), 0.012);
    d -= sag * 0.75;
    // Zip tracks: over the top of the shell, across the pockets.
    d += 0.0034 * Math.exp(-(((z - 0.246 + 0.02 * smooth(1.3, 1.45, y)) / 0.0036) ** 2)) * smooth(1.15, 1.19, y);
    if (z > 0.27) d += 0.003 * Math.exp(-(((y - 1.188 - 0.012 * Math.cos(x * 14)) / 0.0032) ** 2)) * smooth(0.115, 0.1, ax) + 0.003 * Math.exp(-(((y - 1.338) / 0.0032) ** 2)) * smooth(0.1, 0.085, ax);
    return cut(d, body(x, y, z) - 0.002, 0.012);
  };
  if (part === "metal") return (x, y, z) => {
    let d = rod(x, y, z, [0.082, 1.187, 0.331], [0.083, 1.158, 0.334], 0.0042, 0.0032);
    d = Math.min(d, rod(x, y, z, [-0.06, 1.336, 0.297], [-0.061, 1.309, 0.3], 0.0042, 0.0032));
    d = Math.min(d, rod(x, y, z, [0.13, 1.375, 0.232], [0.134, 1.347, 0.236], 0.0042, 0.0032));
    return d;
  };
  if (part === "bottle") return (x, y, z) => Math.min(rod(x, y, z, [-0.168, 1.03, 0.208], [-0.166, 1.165, 0.212], 0.0335), rod(x, y, z, [-0.166, 1.2, 0.213], [-0.166, 1.222, 0.213], 0.019));
  // Straps lie on the clothes: over the shoulder, down the chest, back under the arm.
  const cloth = top(kind, worn);
  return (x, y, z) => {
    const ax = Math.abs(x);
    const c = cloth(x, y, z);
    const inFront = z < 0.02;
    const run = inFront ? lerp(0.094, 0.128, smooth(1.36, 1.12, y)) : lerp(0.098, 0.082, smooth(0.02, 0.13, z));
    const half = (kind === "m" ? 0.028 : 0.023) - 0.01 * smooth(1.2, 1.13, y) * (inFront ? 1 : 0);
    let strap = meet(Math.max(Math.abs(ax - run) - half), c - 0.0125, 0.008);
    strap = Math.max(strap, 1.115 - y, z - 0.15, -c - 0.012);
    // Thin webbing from the strap's end back to the foot of the bag.
    const web = Math.max(Math.abs(y - (1.12 - 0.12 * smooth(-0.1, 0.16, z)) ) - 0.011, c - 0.0055, -c - 0.01, 0.105 - ax, z - 0.17, -0.118 - z);
    let d = Math.min(strap, web);
    // Handle, side straps and front loop.
    const loop = Math.hypot(Math.hypot(x, (y - 1.437) * 1.15) - 0.036, z - 0.158) - 0.0065;
    d = Math.min(d, Math.max(loop, 1.43 - y));
    return d;
  };
}

/** A canvas tote on the right shoulder. */
export const tote = () => (x, y, z) => {
  const u = x - 0.262 - (1.0 - y) * 0.02, v = z - 0.03;
  let d = box(u, y - 0.93, v, 0.028 + 0.012 * smooth(1.05, 0.8, y), 0.17, 0.165, 0.02) - 0.004 * crease(v * 12, y * 8, 6);
  const strap = Math.max(Math.abs(Math.hypot((y - 1.09) * 0.42, v) - 0.135) - 0.011, Math.abs(x - 0.21 - 0.02 * smooth(1.35, 1.1, y)) - 0.004, 1.08 - y);
  return Math.min(d, strap);
};

/** A phone in the right hand, or nothing much smaller than one: a flat box along the palm. */
export function phone() {
  const F = J("fingersR"), a = [F[0] - W[0], F[1] - W[1], F[2] - W[2]], l = Math.hypot(...a), along = a.map((v) => v / l);
  // The palm faces the body.
  const wide = [0, 0, 1], d = wide[2] * along[2], w = wide.map((v, i) => v - along[i] * d), wl = Math.hypot(...w), side = w.map((v) => v / wl);
  const palm = [along[1] * side[2] - along[2] * side[1], along[2] * side[0] - along[0] * side[2], along[0] * side[1] - along[1] * side[0]], flip = palm[0] > 0 ? -1 : 1;
  return (x, y, z) => { const p = [x - W[0], y - W[1], z - W[2]], dot = (v) => p[0] * v[0] + p[1] * v[1] + p[2] * v[2]; return box(dot(palm) * flip - 0.021, dot(along) - 0.098, dot(side) + 0.004, 0.0042, 0.073, 0.036, 0.004); };
}
export const shapes = { skull, neckShape, hair, beard, beanie, cap, hand, shoe, arm, leg, trunk, thick };
/** Bare arms for short sleeves. They start 48 mm inside the hem, where the closed sleeve hides them. Any higher and a runner's armpit pushes them out through the cloth. */
export const bareArms = (kind) => { const k = thick[kind].arm; const f = arm([[-0.02, 0.03 * k, 0.045 * k, 0.045 * k, -0.014], [0.04, 0.049 * k, 0.058 * k, 0.058 * k, -0.004], [0.12, 0.049 * k, 0.056 * k], [0.2, 0.042 * k, 0.048 * k], [0.29, 0.038 * k, 0.041 * k]], [[-0.02, 0.038 * k, 0.041 * k], [0.05, 0.042 * k, 0.045 * k], [0.13, 0.036 * k, 0.038 * k], [0.22, 0.026 * k, 0.029 * k], [0.262, 0.024 * k, 0.029 * k]]); return mirror((x, y, z) => { const d = f(x, y, z); return meet(d, 0.16 - f.s, 0.01); }); };
void UP; void TOP;
