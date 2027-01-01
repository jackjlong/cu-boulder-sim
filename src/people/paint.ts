import {
  bool, cos, cross, dFdx, dFdy, diffuseColor, dot, exp, float, Fn, If, int, ivec2, mix, modelViewMatrix, mx_noise_float, normalView, normalViewGeometry, positionView, positionViewDirection, property, select, sin, smoothstep, textureLoad, time,
  varyingProperty, vec2, vec3, vec4,
} from "three/tsl";
import { Color, PhysicalLightingModel, type DataTexture, type Node, type NodeBuilder } from "three/webgpu";
import { blink, chatter, irises } from "./face.ts";
import { hems as HEM, teeCuff } from "./fit.ts";
import { worn, zone } from "./stock.ts";

// Colours, shine and fine grain of people. Everything is drawn by where it lies on the resting body, so it stays sharp at any
// distance and needs no pictures: eyes and lips, pores and freckles, strands of hair, weave, ribs and seams.

type F = Node<"float">;
type V3 = Node<"vec3">;
type V4 = Node<"vec4">;
type B = Node<"bool">;

// Handed over by the shape part in src/people/figure.ts.
// Packed in fours: a picture takes 16 such values at most, and flags and gear add their own.
/** Place on the resting body, then how far the joint under the cloth is bent, 0 to 1. */
export const restBent = varyingProperty("vec4", "vPersonRest");
export const restAt = restBent.xyz;
export const bentOf = restBent.w;
export const paintOf = varyingProperty("vec4", "vPersonPaint");
/** Zone, shade, a number of their own, and which thing worn. */
export const about = varyingProperty("vec4", "vPersonAbout");
/** For hair: place across a lock, along it, the lock's own number. Then the height of a hat's rim. */
export const hairOf = varyingProperty("vec4", "vPersonHair");
/** The way the hair runs, then the person's row. */
export const strandRow = varyingProperty("vec4", "vPersonStrand");
export const strandOf = strandRow.xyz;
export const rowOf = strandRow.w;

const as = <T>(node: unknown) => node as T;
const near = (size: number, pixel: F) => as<F>(smoothstep(size, size * 0.3, pixel));
const spot = (x: F, wide: number | F) => as<F>(exp((typeof wide === "number" ? x.mul(1 / wide) : x.div(wide)).pow2().negate()));
const chance = (n: F) => as<F>(sin(n.mul(127.1)).mul(43758.5453).fract());
const is = (z: F, ...names: string[]) => names.map((n) => z.equal(zone(n)) as unknown as B).reduce((a, b) => a.or(b) as unknown as B);
const kind = () => as<F>(about.x.add(0.5).floor());
const pixelOf = (p: V3) => as<F>(dFdx(p).length().max(dFdy(p).length()).toVar());

/** Open sky at a point. The carved furrow of the mouth ends in a pit past the corners of the lips, which would look like a mole. */
const skyOf = () => as<F>(about.y.max(select(kind().equal(1), spot(as<F>(vec2(restAt.x.abs().sub(0.0305), restAt.y.sub(1.571)).length()), 0.0046).mul(0.66), 0)));

/** Height above where hair starts to grow, around the head. The same line as in scripts/people/body.mjs. */
const aboveLine = (p: V3) => {
  const a = p.x.abs().atan(p.z.sub(0.012).negate()).toVar();
  const front = smoothstep(0.12, 0.5, a).mul(0.004).add(1.707);
  const line = select(a.lessThan(1.32), mix(front, 1.632, smoothstep(0.58, 1.28, a)), select(a.lessThan(1.95), mix(1.632, 1.655, smoothstep(1.32, 1.6, a)), mix(1.655, 1.568, smoothstep(1.8, 2.2, a))));
  return as<F>(p.y.sub(line));
};
/** Metres along the arm from the shoulder. */
const alongArm = (p: V3) => as<F>(p.x.abs().sub(0.172).mul(0.574).sub(p.y.sub(1.408).mul(0.819)));
const onArm = (p: V3) => as<F>(smoothstep(0.02, 0.05, p.x.abs().sub(0.2).add(p.y.sub(1.2).mul(0.35))));

const hemOf = (item: F) => as<F>(select(item.equal(worn("tee")), HEM.tee, select(item.equal(worn("sweater")), HEM.sweater, select(item.equal(worn("hoodie")), HEM.hoodie, HEM.jacket))));
/** Metres outside the neck opening of a T-shirt or sweater. */
const pastNeck = (p: V3, item: F) => as<F>(vec2(p.x, p.z.sub(0.001).mul(select(p.z.lessThan(0.001), 1.12, 1))).length().sub(select(item.equal(worn("tee")), 0.081, 0.078)));

/** Metres along an arm or leg, and the way round it. */
const limb = (p: V3) => {
  const arm = onArm(p);
  return { arm, along: as<F>(mix(p.y, alongArm(p), arm)), around: as<F>(mix(p.x.abs().mul(5).add(p.z.mul(9)), p.z.mul(17).add(p.y.mul(4)), arm)) };
};
/** Knitted ribs at hems, cuffs and necks: 1 inside the band. */
const ribbing = (p: V3, item: F) => {
  const knit = item.notEqual(worn("tee")), hem = hemOf(item), arm = onArm(p);
  const low = smoothstep(hem.add(0.049), hem.add(0.045), p.y).mul(arm.oneMinus()), cuff = smoothstep(0.503, 0.507, alongArm(p)).mul(arm);
  const neck = smoothstep(0.02, 0.0175, pastNeck(p, item)).mul(smoothstep(1.35, 1.36, p.y)).mul(select(item.equal(worn("tee")).or(item.equal(worn("sweater"))), 1, 0));
  return { band: as<F>(select(knit, low.max(cuff), 0).max(neck)), neck: as<F>(neck) };
};
const ribs = (p: V3) => as<F>(sin(mix(p.x.atan(p.z).mul(95), p.z.sub(p.y.mul(0.3)).mul(1500), onArm(p))));

/** Distance to the edge of a box, below 0 inside. */
const box = (x: F, y: F, wide: number, high: number) => as<F>(x.abs().sub(wide).max(y.abs().sub(high)));
/** The same with its corners cut off at 45 degrees. */
const cutBox = (x: F, y: F, wide: number, high: number, cut: number) => as<F>(box(x, y, wide, high).max(x.abs().add(y.abs()).sub(wide + high - cut).mul(Math.SQRT1_2)));
/** Block figures "01" on the chest, larger on the back: metres to their edge, below 0 inside. Reads the right way round on both. */
const jerseyNumber = (p: V3) => {
  const back = p.z.greaterThan(0.01), size = select(back, 1.18, 1), HIGH = 0.1;
  const x = as<F>(p.x.mul(select(back, 1, -1)).div(size).sub(0.0045).toVar()), y = as<F>(p.y.sub(select(back, 1.25, 1.235)).div(size).toVar());
  const o = as<F>(x.add(0.05)), nought = cutBox(o, y, 0.045, HIGH, 0.024).max(cutBox(o, y, 0.019, HIGH - 0.027, 0.011).negate());
  const i = as<F>(x.sub(0.052)), stem = box(i, y, 0.014, HIGH), foot = box(i, as<F>(y.add(HIGH - 0.012)), 0.034, 0.012);
  const flag = box(as<F>(i.add(0.01)), as<F>(y.sub(HIGH - 0.021)), 0.024, 0.021).max(y.sub(i).sub(HIGH + 0.012).mul(Math.SQRT1_2));
  return as<F>(nought.min(stem).min(foot).min(flag).mul(size));
};
/** A colour that stands out on cloth or leather of the colour `base`. */
const against = (base: V3, pale: V3, dark: V3) => as<V3>(select(dot(base, vec3(0.21, 0.72, 0.07)).lessThan(0.2), pale, dark));

/** Hair close to the skull: the way out from the crown as seen from above, which stays the same all along one hair, then metres along it. */
const fromCrown = (p: V3) => {
  const flow = p.sub(vec3(0.01, 1.775, 0.055)).toVar(), out = as<F>(vec2(flow.x, flow.z).length().max(0.001).toVar());
  return { way: vec2(flow.x, flow.z).div(out), out, along: as<F>(flow.length()), turn: as<F>(flow.x.atan(flow.z)) };
};
/** Curls and stubble do not lie in long lines. */
const coiled = () => { const item = as<F>(about.w.add(0.5).floor()); return item.equal(worn("curls")).or(item.equal(worn("afro"))).or(item.equal(worn("buzz"))) as unknown as B; };
/** Where to read noise for that hair: long fibres running from the crown, or an even frizz. Times less than 1 they become broader ribbons. */
const fibres = (p: V3) => {
  const { way, along } = fromCrown(p);
  return as<V3>(select(coiled(), p.mul(vec3(430, 150, 310)), vec3(way.mul(36), along.mul(34))));
};
/** Fibres crowd together at the crown, so they blur there sooner. */
const crowded = (p: V3, pixel: F) => as<F>(select(coiled(), pixel, pixel.mul(float(0.08).div(fromCrown(p).out).max(1))));

/** Front of a hoodie: metres from the middle of its two drawstrings, with a knot at each end, and from the edge of its pouch pocket, below 0 inside. */
const hoodieFront = (p: V3) => {
  const ax = p.x.abs(), hang = as<F>(p.y.sub(select(p.x.greaterThan(0), 1.262, 1.274)));
  const cord = ax.sub(0.034).sub(sin(p.y.mul(34)).mul(0.0022)).abs().max(hang.negate()).max(p.y.sub(1.405));
  const knot = vec2(ax.sub(0.034).sub(sin(p.y.mul(34)).mul(0.0022)), hang.mul(0.55)).length().sub(0.0021);
  // The same outline as the pocket carved in scripts/people/body.mjs.
  const pocket = ax.sub(mix(0.128, 0.088, smoothstep(1.035, 1.145, p.y))).max(float(HEM.hoodie + 0.053).sub(p.y)).max(p.y.sub(1.153));
  return { cord: as<F>(cord.min(knot)), pocket: as<F>(pocket) };
};

/** Rows of small leaning stitches, -1 to 1: about 4 mm in a sweater and 2 mm in other jersey. A jacket has none. */
const stitches = (p: V3, item: F, pixel: F) => {
  const chunky = item.equal(worn("sweater")), arm = onArm(p), size = select(chunky, 1, 2);
  // Whole numbers of columns around the body, so they meet at the front.
  const across = mix(p.x.atan(p.z).mul(235), p.z.sub(p.y.mul(0.3)).mul(1570), arm), row = mix(p.y, alongArm(p), arm).mul(2100);
  const seen = select(chunky, near(0.0022, pixel), near(0.0011, pixel)).mul(select(item.equal(worn("jacket")), 0, 1));
  return as<F>(sin(across.mul(size).add(sin(row.mul(size)).mul(1.2))).mul(seen));
};

type Row = { a: V4; b: V4; c: V4; wear: V4; mind: V4 };
const facts = (people: DataTexture, column: { wear: number; face: number; mind: number }): Row => {
  const row = int(rowOf.add(0.5)), get = (x: number) => as<V4>(textureLoad(people, ivec2(x, row as never)).toVar());
  return { a: get(column.face), b: get(column.face + 1), c: get(column.face + 2), wear: get(column.wear), mind: get(column.mind) };
};
const COLUMN = { wear: 12, face: 13, mind: 16 };

/** The line of a brow: 0 to 1 along it, the same with a little more at both ends, and metres above it. */
const browAt = (p: V3, lift: F) => {
  const run = as<F>(p.x.abs().sub(0.012).div(0.039).toVar()), along = as<F>(run.clamp(0, 1).toVar());
  return { run, along, arch: as<F>(p.y.sub(float(1.6549).add(sin(along.mul(2.2).add(0.25)).mul(0.0035)).add(lift.mul(-0.0012))).toVar()) };
};

// Nothing in a person takes a compiler longer than noise, which it writes out again wherever it stands. Microsoft's needed 17
// seconds for the 34 places that there were. So every part of a person says first where it needs noise, the ten places that are
// left are worked out once, and the parts read the results by these names.
const skin = { tone: 0, blotch: 1, spots: 2, pores: 3, fine: 4, finest: 5, root: 6, bristle: 7, brow: 8, vessel: 9 };
const hair = { edge: 0, strands: 1, ribbon: 2, furrows: 3 };
const cloth = { fold: 0, crease: 1, cloud: 2, broad: 3, yarn: 4, weave: 5, knit: 6 };
const thing = { weave: 0, grain: 1 };

const found = ["A", "B", "C"].map((name) => property("vec4", `PersonNoise${name}`));
const noise = (n: number) => found[n >> 2][(["x", "y", "z", "w"] as const)[n % 4]] as F;
/** Ridges across a bent limb that lean and run into each other, 0 to about 1. */
const folds = property("float", "PersonFolds") as unknown as F;
/** Metres on the resting body from one pixel to the next. */
const pixelSize = property("float", "PersonPixel") as unknown as F;

/** Works out what the names above stand for. It has to come before anything that reads them. */
const findNoise = (people: DataTexture) => {
  const p = as<V3>(restAt.toVar()), z = as<F>(kind().toVar()), ALWAYS = 1e9;
  const places = Object.values(skin).map(() => as<V4>(vec4(0).toVar()));
  /** Pixels of `size` metres and more show nothing of it, as `near` says where it is used. There it is left out. */
  const ask = (n: number, at: Node, size: number | F = ALWAYS) => places[n].assign(vec4(at as V3, size as F));
  const bent = is(z, "top", "under", "bottom").and(bentOf.greaterThan(0.004)).toVar();
  pixelSize.assign(pixelOf(p));
  If(z.lessThan(1.5), () => {
    ask(skin.tone, p.mul(38));
    ask(skin.blotch, p.mul(95));
    ask(skin.spots, p.mul(330), 0.004);
    ask(skin.pores, p.mul(520), 0.0018);
    ask(skin.fine, p.mul(900), 0.0011);
    ask(skin.finest, p.mul(1500), 0.0008);
    If(z.greaterThan(0.5), () => {
      const { along, arch } = browAt(p, as<F>(textureLoad(people, ivec2(COLUMN.face + 2, int(rowOf.add(0.5)) as never)).y));
      ask(skin.root, p.mul(vec3(700, 240, 700)));
      ask(skin.bristle, p.mul(vec3(760, 520, 760)), 0.0016);
      ask(skin.brow, vec3(p.x.abs().sub(arch.mul(mix(0.35, 2.1, along))).mul(1250), arch.mul(210), 3), 0.0013);
      ask(skin.vessel, vec3(p.x.mul(210), p.y.mul(780), about.z.mul(19)), 0.0007);
    });
  })
    // Locks have strands of their own.
    .ElseIf(is(z, "hair").and(hairOf.y.lessThanEqual(0.01)), () => {
      const at = fibres(p).toVar();
      ask(hair.edge, p.mul(vec3(820, 95, 700)));
      ask(hair.strands, at, 0.0024);
      ask(hair.ribbon, at.mul(0.2));
      ask(hair.furrows, at.mul(0.8), 0.0026);
    })
    .ElseIf(is(z, "top", "under", "bottom"), () => {
      const { along, around } = limb(p), when = as<F>(select(bent, ALWAYS, 0));
      ask(cloth.fold, vec3(around, along.mul(9), p.x.sign().mul(3)), when);
      ask(cloth.crease, vec3(around.mul(1.7), along.mul(24), 4), when);
      ask(cloth.broad, p.mul(vec3(19, 7, 19)), 0.02);
      ask(cloth.weave, p.mul(vec3(260, 200, 260)), 0.0026);
      If(is(z, "bottom"), () => {
        ask(cloth.cloud, p.mul(vec3(15, 9, 15)));
        ask(cloth.yarn, p.mul(vec3(260, 40, 260)), 0.0035);
      }).Else(() => {
        ask(cloth.cloud, p.mul(11));
        ask(cloth.yarn, p.mul(vec3(54, 145, 54)), 0.009);
        ask(cloth.knit, p.mul(vec3(420, 300, 420)), 0.0024);
      });
    })
    .ElseIf(is(z, "bag", "strap", "trim", "shoe"), () => {
      ask(thing.weave, p.mul(vec3(260, 200, 260)), 0.0026);
      If(is(z, "bag"), () => { ask(thing.grain, p.mul(14)); });
      If(is(z, "trim"), () => { ask(thing.grain, p.mul(260), 0.0024); });
    });
  for (const four of found) four.assign(vec4(0));
  // Written out on purpose: as a loop it compiles faster still, but Apple's chips then draw people more slowly.
  places.forEach((at, n) => If(pixelSize.lessThan(at.w), () => { noise(n).assign(mx_noise_float(at.xyz)); }));
  If(bent, () => {
    const { arm, along } = limb(p), wave = along.mul(mix(150, 210, arm)).add(noise(cloth.fold).mul(3.4));
    folds.assign(sin(wave).mul(0.5).add(0.5).pow(1.6).mul(noise(cloth.crease).mul(0.6).add(0.7)));
  });
};

/** Lines that come with age, as how deep they are: forehead, beside the eyes, from nose to mouth. */
const lines = (p: V3, age: F, smile: F) => {
  const ax = p.x.abs(), ahead = smoothstep(-0.045, -0.06, p.z);
  const brow = spot(as<F>(p.y.sub(1.683).add(ax.mul(ax).mul(1.5))), 0.0011).add(spot(as<F>(p.y.sub(1.675).add(ax.mul(ax).mul(1.8))), 0.0011)).mul(smoothstep(0.046, 0.03, ax)).mul(0.6);
  const run = p.y.sub(1.594).div(-0.024), cheek = spot(as<F>(ax.sub(mix(0.0195, 0.031, run.clamp(0, 1)))), 0.0026).mul(smoothstep(-0.15, 0.2, run)).mul(smoothstep(1.0, 0.45, run));
  const eye = sin(p.y.sub(1.6345).div(ax.sub(0.04).max(0.004)).mul(11)).mul(0.5).add(0.5).pow(3).mul(smoothstep(0.047, 0.051, ax)).mul(smoothstep(0.063, 0.056, ax)).mul(spot(as<F>(p.y.sub(1.634)), 0.011));
  const bag = spot(as<F>(p.y.sub(1.6225).sub(ax.sub(0.032).pow2().mul(9))), 0.002).mul(spot(as<F>(ax.sub(0.03)), 0.012));
  return as<F>(brow.mul(age).add(cheek.mul(age.mul(0.8).add(smile.max(0).mul(0.3)).add(0.02))).add(eye.mul(age.mul(0.8).add(smile.max(0).mul(0.2)))).add(bag.mul(age.mul(0.6).add(0.16))).mul(ahead));
};

/** The eye opening: how far inside its lids a point is, and where the iris sits. */
const eyeAt = (p: V3, face: Row, seed: F) => {
  const t = as<F>(time), size = face.b.z.mul(0.11).add(1), ax = p.x.abs();
  // Small glances of their own on top of where they mean to look. The upper lid rides along with them.
  const step = t.mul(0.55).add(seed.mul(31)).floor(), dart = vec2(chance(as<F>(step.add(seed.mul(7)))), chance(as<F>(step.mul(1.7).add(seed)))).sub(0.5);
  const look = face.mind.xy.add(dart.mul(vec2(0.2, 0.1))).clamp(-1, 1).mul(vec2(0.0046, 0.0022)).toVar();
  const shut = blink(t, seed), u = ax.sub(0.032).div(size.mul(0.0149)).toVar(), v = p.y.sub(1.6344).sub(u.mul(0.001)).toVar();
  const open = float(1).sub(u.abs().pow(2.3)).max(0).toVar();
  const above = v.sub(open.mul(size).mul(mix(0.0058, -0.0036, shut)).add(look.y.mul(select(look.y.lessThan(0), 0.42, 0.2)).mul(shut.oneMinus()))).toVar(), below = v.add(open.mul(size).mul(0.0041).add(face.wear.w.max(0).mul(open).mul(-0.0007))).toVar();
  const middle = vec2(p.x.sub(p.x.sign().mul(0.0317)).sub(look.x), v.sub(0.0006).sub(look.y)).toVar();
  return { u: as<F>(u), above: as<F>(above), below: as<F>(below), middle, look, size: as<F>(size) };
};

const colours = (people: DataTexture) => Fn(() => {
  const p = as<V3>(restAt.toVar()), z = as<F>(kind().toVar()), base = as<V3>(paintOf.rgb.toVar()), pattern = as<F>(paintOf.w.toVar()), item = as<F>(about.w.add(0.5).floor().toVar());
  const seed = as<F>(about.z.toVar()), pixel = pixelSize, ax = as<F>(p.x.abs().toVar());
  const out = base.toVar();
  If(z.lessThan(1.5), () => {
    // Skin: warmer where blood runs close, a little yellow on the brow, darker below the jaw.
    const warm = spot(as<F>(vec2(ax.sub(0.045), p.y.sub(1.6)).length()), 0.025).mul(0.36).add(spot(as<F>(vec2(p.x, p.y.sub(1.605)).length()), 0.013).mul(0.4)).add(smoothstep(0.071, 0.08, ax).mul(smoothstep(1.58, 1.6, p.y)).mul(0.6)).add(smoothstep(0.93, 0.86, p.y).mul(0.4)).toVar();
    const pale = smoothstep(0.08, 0.42, base.g);
    out.assign(mix(base, base.mul(mix(vec3(1.08, 0.83, 0.8), vec3(1.05, 0.79, 0.76), pale)), warm.clamp(0, 1)));
    const blotch = noise(skin.tone).mul(0.6).add(noise(skin.blotch).mul(0.4));
    out.mulAssign(vec3(0.055, 0.1, 0.11).mul(blotch).add(1));
    out.mulAssign(noise(skin.fine).mul(near(0.0011, pixel)).mul(0.06).add(1));
    If(z.greaterThan(0.5), () => {
      const face = facts(people, COLUMN), age = face.wear.z, smile = face.wear.w;
      const soft = pixel.max(0.00035).toVar(), edge = (d: Node) => as<F>(smoothstep(soft, soft.negate(), d as F));
      const brows = pattern, hairy = as<V4>(textureLoad(people, ivec2(6, int(rowOf.add(0.5)) as never)));
      const ahead = smoothstep(-0.05, -0.062, p.z).toVar();
      // The roots of the hair colour the skin, so the hairline is not a hard edge.
      const up = aboveLine(p), root = smoothstep(-0.0085, 0.006, up).mul(noise(skin.root).mul(0.5).add(0.62)).mul(smoothstep(0.08, 0.074, ax));
      out.assign(mix(out, hairy.rgb.mul(0.8).add(base.mul(0.1)), root.clamp(0, 1).mul(0.85)));
      // Warm half-tones below the orbital rim and along the sides of the nose.
      // Keep this broad enough to survive the walk camera's pixel footprint.
      const orbit = vec2(ax.sub(0.032).div(0.021), p.y.sub(1.63).div(0.011)).length();
      const noseWing = vec2(ax.sub(0.014).div(0.006), p.y.sub(1.604).div(0.012)).length();
      const hollow = smoothstep(1.4, 0.23, orbit).mul(0.19).add(smoothstep(1.3, 0.2, noseWing).mul(0.13));
      out.mulAssign(vec3(1).sub(vec3(0.72, 1, 0.96).mul(hollow).mul(ahead)));
      // Freckles and beard shadow.
      const marks = smoothstep(0.42, 0.62, noise(skin.spots)).mul(face.c.z.fract().mul(1.1)).mul(spot(as<F>(p.y.sub(1.608)), 0.022)).mul(ahead).mul(near(0.004, pixel));
      out.assign(mix(out, base.mul(vec3(0.72, 0.52, 0.42)), marks.mul(0.6)));
      const jaw = smoothstep(1.592, 1.578, p.y.add(ax.mul(-0.32))).max(smoothstep(0.052, 0.06, ax).mul(smoothstep(1.63, 1.615, p.y))).mul(smoothstep(1.51, 1.535, p.y.add(p.z.mul(0.2)))).mul(smoothstep(0.012, -0.012, p.z)).toVar();
      const lipArea = spot(as<F>(vec2(p.x.mul(0.42), p.y.sub(1.571)).length()), 0.0085);
      const bristle = noise(skin.bristle).mul(near(0.0016, pixel)).mul(0.45).add(0.62);
      out.assign(mix(out, hairy.rgb.mul(0.45).add(base.mul(0.3)), jaw.mul(lipArea.oneMinus()).mul(bristle).mul(face.c.w).mul(0.72).clamp(0, 0.9)));
      // Lips
      const talk = chatter(as<F>(time), seed).mul(face.mind.z), curve = p.y.sub(1.5712).sub(ax.mul(ax).mul(smile.mul(3.2))).toVar(), lx = p.x.div(0.0236).toVar();
      // The corners run out to a point, and the border is a soft one: colour fades into the skin around it.
      const bow = float(1).sub(lx.mul(lx)).max(0).pow(0.78).toVar(), cupid = spot(as<F>(ax.sub(0.0062)), 0.004).mul(0.0011).sub(spot(ax, 0.0028).mul(0.0007));
      const full = face.b.y.mul(0.16).add(1), gap = talk.mul(0.0036).mul(bow).toVar(), rim = soft.max(0.0008).toVar(), within = (d: Node) => as<F>(smoothstep(rim, rim.negate(), d as F));
      const above = curve.sub(gap.add(bow.mul(full).mul(0.0052)).add(cupid.mul(bow))), under = curve.negate().sub(gap.add(bow.mul(full).mul(0.0072))).toVar();
      const lip = within(above).mul(within(under)).mul(smoothstep(-0.066, -0.076, p.z)).mul(smoothstep(0, 0.12, bow)).toVar();
      const red = mix(base.mul(vec3(0.86, 0.58, 0.56)), base.mul(vec3(0.72, 0.45, 0.43)), smoothstep(-0.0008, 0.0022, curve).max(smoothstep(-0.0026, -0.0004, curve).mul(0.6))).toVar();
      const creased = sin(p.x.mul(5200).add(sin(p.x.mul(1900)).mul(2))).mul(near(0.0009, pixel)).mul(0.05).add(1);
      // The full of the lower lip is thinner skin: paler and rosier in the middle, deeper toward the corners and the seam.
      const plump = spot(as<F>(curve.add(0.0036)), 0.0024).mul(bow).toVar();
      red.mulAssign(mix(vec3(0.9, 0.86, 0.86), vec3(1.16, 1.1, 1.09), plump).mul(chance(seed).mul(0.12).add(0.94)));
      out.assign(mix(out, red.mul(creased), lip.mul(0.86)));
      // The skin turns up to the light along the border of the upper lip.
      out.mulAssign(spot(as<F>(above.sub(0.0011)), 0.0007).mul(bow).mul(ahead).mul(near(0.0016, pixel)).mul(0.07).add(1));
      // Shade under the lower lip.
      out.mulAssign(float(1).sub(spot(as<F>(under.sub(0.0028)), 0.0026).mul(bow).mul(ahead).mul(0.13)));
      const parted = edge(curve.abs().sub(gap.add(bow.mul(0.00035).add(0.00012)))).mul(smoothstep(0.0236, 0.019, ax)).mul(ahead);
      const teeth = smoothstep(0.0, 0.0012, curve).mul(smoothstep(0.35, 0.7, talk)).mul(edge(ax.sub(0.014)));
      out.assign(mix(out, mix(mix(base.mul(vec3(0.2, 0.09, 0.08)), vec3(0.05, 0.014, 0.012), smoothstep(0, 0.2, talk)), vec3(0.5, 0.47, 0.42), teeth), parted.mul(0.85)));
      // Brows: single hairs that stand up beside the nose and lie down toward the temple, thin at both ends.
      const { run, along, arch } = browAt(p, face.c.y as F);
      const thick = mix(0.0047, 0.0018, along.pow(1.5)).mul(face.c.y.mul(0.2).add(1));
      const dense = smoothstep(1.45, 0.25, arch.abs().div(thick)).mul(smoothstep(-0.12, 0.2, run)).mul(smoothstep(1.06, 0.72, run)).toVar();
      const brow = mix(dense.mul(0.94), smoothstep(0.28, 0.91, dense.add(noise(skin.brow).mul(0.55))).mul(0.8).add(dense.mul(0.2)), near(0.0013, pixel)).mul(ahead);
      out.assign(mix(out, mix(hairy.rgb.mul(0.7), base.mul(0.11), brows.mul(0.6)), brow.mul(mix(0.74, 0.98, brows))));
      // Eyes
      const eye = eyeAt(p, face, seed), inside = edge(eye.above).mul(edge(eye.below.negate())).mul(smoothstep(1.03, 0.97, eye.u.abs())).mul(ahead).toVar();
      const far = eye.middle.length().toVar();
      // The ball is round: it darkens toward both corners and lies in the shade of the lid and its lashes.
      const lidShade = smoothstep(0.0002, -0.0036, eye.above).mul(0.62).add(0.38).toVar();
      const white = vec3(0.53, 0.495, 0.46).mul(float(1).sub(eye.u.mul(eye.u).mul(0.36))).toVar();
      white.assign(mix(white, vec3(0.4, 0.19, 0.16), smoothstep(-0.74, -0.98, eye.u).mul(0.8).add(smoothstep(0.75, 1, eye.u).mul(0.25))));
      // Close up, fine vessels run in from the corners and fade before the iris.
      If(inside.greaterThan(0.01).and(pixel.lessThan(0.0007)), () => {
        const vessel = spot(noise(skin.vessel), 0.055).mul(smoothstep(0.42, 0.95, eye.u.abs())).mul(near(0.0007, pixel));
        white.assign(mix(white, vec3(0.42, 0.16, 0.13), vessel.mul(0.3)));
      });
      const pick = face.c.z.floor(), tone = irises.map((hex) => { const c = new Color(hex), grey = c.r * 0.21 + c.g * 0.72 + c.b * 0.07, dull = (v: number) => (v * 0.72 + grey * 0.28) * 1.3; return vec3(dull(c.r), dull(c.g), dull(c.b)); }), iris = as<V3>(tone.slice(0, -1).reduceRight((rest, c, i) => select(pick.equal(i), c, rest) as never, tone.at(-1)! as never)).toVar();
      // Uneven fibres, a warmer ring round the pupil and a dark soft rim.
      const round = eye.middle.x.atan(eye.middle.y).toVar(), fibre = sin(round.mul(23).add(sin(round.mul(7).add(seed.mul(20))).mul(2.4))).mul(0.6).add(sin(round.mul(41).add(far.mul(1500))).mul(0.4));
      iris.mulAssign(fibre.mul(0.2).mul(near(0.0012, pixel)).add(1).mul(smoothstep(0.0058, 0.0026, eye.middle.y.add(0.0036)).mul(0.4).add(0.85)));
      iris.assign(mix(iris, iris.mul(vec3(1.35, 1.02, 0.7)), smoothstep(0.0042, 0.0026, far).mul(0.6)));
      const wide = soft.max(0.0006), ball = mix(white, mix(iris, iris.mul(0.16), smoothstep(0.0043, 0.0059, far)), smoothstep(wide, wide.negate(), far.sub(0.0059))).toVar();
      // No two pupils are quite the same size, and none holds still: it breathes a little, with an edge the fibres pull at.
      const pupil = chance(as<F>(seed.add(0.37))).mul(0.0005).add(0.00195).add(sin(time.mul(1.1).add(seed.mul(40))).mul(0.00006)).add(fibre.mul(0.00005));
      ball.assign(mix(ball, vec3(0.004), smoothstep(soft, soft.negate(), far.sub(pupil))));
      ball.mulAssign(lidShade);
      // The sky in the wet eye, up and to one side, and its faint answer low on the other.
      // It lies on the cornea, so it follows only half of a glance.
      const glint = eye.middle.add(eye.look.mul(0.5)).toVar();
      ball.addAssign(smoothstep(0.0011, 0.0004, glint.sub(vec2(-0.0017, 0.0019)).length()).mul(0.72).add(smoothstep(0.0016, 0.0002, glint.sub(vec2(0.0019, -0.0021)).length()).mul(0.05)).mul(near(0.0018, pixel)));
      // Tears gather in a thin bright line where the ball meets the lower lid.
      ball.addAssign(spot(as<F>(eye.below.sub(0.0005)), 0.0003).mul(smoothstep(0.95, 0.5, eye.u.abs())).mul(near(0.001, pixel)).mul(0.11));
      // The rims of the lids have some thickness: a wet pink line along the lower one.
      const across = eye.u.abs(), rimmed = spot(as<F>(eye.below.add(0.0003)), 0.0006).mul(smoothstep(1, 0.8, across)).mul(ahead);
      out.assign(mix(mix(out, ball, inside), base.mul(vec3(0.86, 0.62, 0.57)), rimmed.mul(0.62)));
      // Lashes: a dark root line, thicker toward the outer corner, with single hairs fanning out of it.
      const outer = smoothstep(-0.9, 0.9, eye.u).toVar(), reach = mix(0.0008, 0.0026, outer), comb = sin(eye.u.sub(eye.above.mul(outer.sub(0.35).mul(130))).mul(74).add(sin(eye.u.mul(19)).mul(1.3))).mul(0.5).add(0.5);
      const fan = smoothstep(reach, 0, eye.above).mul(smoothstep(-0.0004, 0.0001, eye.above)).mul(mix(0.45, smoothstep(0.35, 0.8, comb), near(0.0007, pixel))).mul(0.62);
      const lash = spot(as<F>(eye.above), as<F>(mix(0.0006, 0.00095, outer))).mul(0.92).max(fan).mul(smoothstep(1.1, 0.96, across)).add(spot(as<F>(eye.below.add(0.0009)), 0.0005).mul(smoothstep(1.0, 0.7, across)).mul(comb).mul(outer).mul(0.28)).clamp(0, 1).mul(ahead);
      out.assign(mix(out, base.mul(0.06), lash));
      // The fold of the upper lid, and shade in the hollow beside the nose.
      out.mulAssign(float(1).sub(spot(as<F>(eye.above.sub(eye.size.mul(0.0034))), 0.0007).mul(smoothstep(1.06, 0.7, across)).mul(ahead).mul(0.4)));
      out.mulAssign(float(1).sub(spot(as<F>(vec2(ax.sub(0.0155), p.y.sub(1.638)).length()), 0.0065).mul(ahead).mul(0.2)));
      out.mulAssign(float(1).sub(lines(p, age, smile).mul(0.34)));
      // Nostrils
      out.mulAssign(float(1).sub(spot(as<F>(vec2(ax.sub(0.0062), p.y.sub(1.5958).mul(1.4)).length()), 0.0024).mul(smoothstep(-0.098, -0.102, p.z)).mul(0.62)));
      // Inside the ear.
      out.mulAssign(float(1).sub(spot(as<F>(vec2(p.z.sub(0.006), p.y.sub(1.629).mul(0.6)).length()), 0.0085).mul(smoothstep(0.076, 0.079, ax)).mul(0.3)));
    });
  })
    .ElseIf(is(z, "hair"), () => {
      const u = hairOf.x.mul(0.5).add(0.5), v = hairOf.y, own = hairOf.z, lock = v.greaterThan(0.01), grey = textureLoad(people, ivec2(COLUMN.wear, int(rowOf.add(0.5)) as never)).z;
      const strand = u.mul(11).add(own.mul(83)).floor(), r = chance(as<F>(strand)), fine = chance(as<F>(u.mul(29).add(own.mul(47)).floor()));
      const locked = own.mul(0.16).add(0.84).mul(r.mul(0.3).add(0.85)).mul(mix(1, fine.mul(0.44).add(0.78), near(0.0014, pixel))).mul(smoothstep(-0.1, 0.3, v).mul(0.25).add(0.78)).mul(v.mul(0.22).add(0.95));
      // Single hairs over broader ribbons, both running out from the crown.
      const ribbon = noise(hair.ribbon), grain = noise(hair.strands).mul(near(0.0024, crowded(p, pixel))).mul(0.4).add(ribbon.mul(0.26)).add(0.7);
      const plait = own.greaterThan(0.99);
      const wound = sin(v.mul(150).add(sin(u.mul(12.566)).mul(1.7))).mul(0.3).add(0.72);
      // Sun-worn toward the ends, and no two strands quite the same colour.
      const tint = mix(vec3(0.97, 1, 1.04), vec3(1.1, 1.02, 0.92), v.mul(0.7).add(r.mul(0.3)).clamp(0, 1)).toVar();
      // Here and there a whole lock has bleached in the sun, more so toward its end.
      tint.mulAssign(mix(vec3(1), vec3(1.24, 1.15, 1.02), smoothstep(0.62, 0.95, chance(as<F>(own.mul(59)))).mul(smoothstep(0.1, 0.8, v))));
      const cap = mix(vec3(0.98, 1, 1.03), vec3(1.07, 1.01, 0.94), ribbon.add(0.5).clamp(0, 1));
      out.assign(base.mul(select(lock, tint, cap)).mul(select(lock, select(plait, wound, locked), grain).max(0.25)));
      const silver = smoothstep(0.55, 0.95, grey).mul(0.8);
      out.assign(mix(out, vec3(0.34, 0.33, 0.32).mul(select(lock, locked, grain)), silver.mul(select(lock, smoothstep(0.2, 0.7, r.add(silver.mul(0.5))), silver))));
    })
    .ElseIf(is(z, "bottom"), () => {
      // Denim: pale on the thigh and knee, darker at the seams, a twill close up.
      const front = smoothstep(0.02, -0.05, p.z);
      const worked = spot(as<F>(p.y.sub(0.68)), 0.17).mul(0.34).add(spot(as<F>(p.y.sub(0.5)), 0.06).mul(0.16)).mul(front.mul(0.7).add(0.3)).mul(pattern);
      const slub = noise(cloth.yarn).mul(near(0.0035, pixel)).mul(0.16), cloud = noise(cloth.cloud).mul(0.1);
      out.assign(mix(base, base.add(vec3(0.13, 0.145, 0.16)), worked).mul(slub.add(cloud).mul(pattern.mul(0.7).add(0.3)).add(1)));
      out.mulAssign(sin(p.y.add(ax).mul(2600)).mul(near(0.0012, pixel)).mul(pattern).mul(0.12).add(1));
      // Folds rub pale on their ridges.
      If(bentOf.greaterThan(0.004), () => { out.mulAssign(folds.sub(0.45).mul(bentOf).mul(0.34).add(1)); });
      // Follow the pointed patch pockets on the back of the jeans.
      If(pattern.greaterThan(0.5).and(p.z.greaterThan(0.03)), () => {
        const side = ax.sub(0.082).abs();
        const pocket = side.sub(0.052).max(p.y.sub(0.955)).max(side.mul(0.36).add(0.844).sub(p.y));
        const thread = spot(as<F>(pocket.add(0.006)), 0.0015).mul(near(0.006, pixel));
        out.mulAssign(float(1).sub(spot(as<F>(pocket), 0.002).mul(0.28)));
        out.addAssign(vec3(0.15, 0.105, 0.06).mul(thread));
      });
      // Fly, front pockets and the turned-up hem.
      const stitch = spot(as<F>(p.y.sub(0.076)), 0.0011).add(spot(as<F>(p.x.sub(0.021)), 0.0011).mul(smoothstep(0.9, 0.92, p.y)).mul(front)).add(spot(as<F>(p.y.sub(0.972).add(ax.sub(0.075).mul(0.9))), 0.0013).mul(smoothstep(0.07, 0.078, ax)).mul(front));
      out.mulAssign(float(1).sub(stitch.mul(near(0.004, pixel)).mul(0.3)));
    })
    .ElseIf(is(z, "top", "under"), () => {
      const side = alongArm(p).toVar(), arm = onArm(p).toVar();
      const line = (d: F, half: number) => as<F>(smoothstep(float(half).add(pixel), float(half).sub(pixel), d.abs()));
      const mark = float(0).toVar(), mine = pattern.greaterThan(3.5).and(pattern.lessThan(4.5)).toVar();
      If(pattern.greaterThan(0.5).and(pattern.lessThan(1.5)), () => { mark.assign(smoothstep(0.02, -0.02, p.y.mul(15).fract().sub(0.42))); });
      If(pattern.greaterThan(1.5).and(pattern.lessThan(2.5)), () => {
        const a = smoothstep(0.05, -0.05, p.y.mul(11).fract().sub(0.5).abs().sub(0.2)), b = smoothstep(0.05, -0.05, p.x.mul(11).add(p.z.mul(5)).fract().sub(0.5).abs().sub(0.2));
        mark.assign(a.add(b).mul(0.42));
      });
      If(pattern.greaterThan(2.5).and(pattern.lessThan(3.5)), () => { mark.assign(smoothstep(-0.003, 0.003, p.y.sub(1.24))); });
      // The player's jacket: two gold bands at the cuffs and the hem, and a zip.
      If(mine, () => {
        const cuff = line(as<F>(side.sub(0.516)), 0.0045).add(line(as<F>(side.sub(0.534)), 0.0045)).mul(arm), hem = line(as<F>(p.y.sub(0.951)), 0.0042).add(line(as<F>(p.y.sub(0.934)), 0.0042)).mul(arm.oneMinus());
        mark.assign(cuff.add(hem).clamp(0, 1));
      });
      const ink = as<V3>(select(mine, vec3(0.62, 0.42, 0.12), base.mul(0.35).add(0.32)).toVar());
      // A varsity jersey: a block number with a thin line round it, and two bands on each sleeve.
      If(pattern.greaterThan(4.5).and(pattern.lessThan(5.5)).and(item.equal(worn("tee")).or(item.equal(worn("sweater")))), () => {
        const d = jerseyNumber(p).toVar(), soft = pixel.mul(0.6).max(0.0002), within = (reach: number) => smoothstep(soft, soft.negate(), d.sub(reach));
        const number = within(0).add(within(0.0072)).sub(within(0.0042));
        const bands = line(as<F>(side.sub(select(item.equal(worn("tee")), 0.136, 0.25)).abs().sub(0.0115)), 0.0065).mul(smoothstep(0.4, 0.6, arm));
        mark.assign(number.max(bands).clamp(0, 1));
        ink.assign(against(base, vec3(0.78, 0.75, 0.67), vec3(0.018, 0.018, 0.021)));
      });
      out.assign(mix(base, ink, mark));
      const knit = noise(cloth.knit).mul(near(0.0024, pixel)).mul(0.1).add(noise(cloth.cloud).mul(0.05));
      // Larger variations along the yarn still read when individual stitches disappear.
      const yarn = noise(cloth.yarn).mul(near(0.009, pixel));
      const rib = ribbing(p, item);
      // Shade lies between the stitches. Ribbed bands have their own.
      out.mulAssign(knit.add(yarn.mul(0.095)).add(stitches(p, item, pixel).mul(rib.band.oneMinus()).mul(0.07)).add(1));
      out.mulAssign(float(1).sub(rib.band.mul(ribs(p).mul(near(0.003, pixel)).mul(0.13).add(0.05))));
      // Seams: the edge of a neckband, a stitched hem, the shoulder.
      const tee = item.equal(worn("tee")), hem = p.y.sub(hemOf(item)).sub(select(tee, 0.02, 0.047));
      const seam = spot(as<F>(pastNeck(p, item).sub(0.0185)), 0.0011).mul(smoothstep(1.36, 1.37, p.y)).mul(select(tee.or(item.equal(worn("sweater"))), 1, 0)).add(spot(as<F>(hem), 0.0011).mul(arm.oneMinus())).add(spot(as<F>(side.sub(select(tee, teeCuff - 0.012, 0.504))), 0.0011).mul(arm));
      out.mulAssign(float(1).sub(seam.mul(near(0.005, pixel)).mul(0.32)));
      If(bentOf.greaterThan(0.004), () => { out.mulAssign(folds.sub(0.5).mul(bentOf).mul(0.4).add(1)); });
      If(item.equal(worn("hoodie")).and(p.z.lessThan(-0.04)).and(ax.lessThan(0.15)), () => {
        const { cord, pocket } = hoodieFront(p), hem = as<F>(pocket.add(0.006));
        out.mulAssign(float(1).sub(spot(pocket, 0.0014).mul(0.3).add(spot(hem, 0.0009).mul(0.18)).mul(near(0.005, pixel))));
        // A soft shadow beside each cord, then the cord.
        out.mulAssign(float(1).sub(smoothstep(0.0062, 0.002, cord).mul(near(0.006, pixel)).mul(0.28)));
        const seen = smoothstep(pixel.mul(0.6), pixel.mul(-0.6), cord.sub(0.0021)).mul(near(0.007, pixel));
        out.assign(mix(out, against(base, as<V3>(base.mul(0.4).add(0.42)), as<V3>(base.mul(0.72).add(0.12))).mul(sin(p.y.mul(2600)).mul(near(0.001, pixel)).mul(0.12).add(1)), seen));
      });
      If(mine.or(item.equal(worn("jacket"))).and(p.z.lessThan(0)), () => {
        const zip = smoothstep(0.0042, 0.0032, ax), teeth = sin(p.y.mul(2100)).mul(near(0.0018, pixel)).mul(0.35).add(0.75);
        out.assign(mix(out, vec3(0.2, 0.19, 0.17).mul(teeth), zip.mul(0.85)));
        out.mulAssign(float(1).sub(spot(as<F>(ax.sub(0.0145)), 0.001).mul(0.3).mul(near(0.004, pixel))));
      });
    })
    .ElseIf(is(z, "bag"), () => {
      const grid = sin(p.x.mul(1900)).mul(sin(p.y.mul(1900))).mul(near(0.0016, pixel)).mul(0.16);
      out.assign(base.mul(grid.add(noise(thing.grain).mul(0.07)).add(1)));
      // Stitched seams round the pockets.
      const pocket = vec2(ax.sub(0.107), p.y.sub(1.108).abs().sub(0.099)), seam = spot(as<F>(pocket.x.max(pocket.y)), 0.0011).mul(smoothstep(0.27, 0.29, p.z));
      out.assign(mix(out, base.mul(1.7).add(0.02), seam.mul(near(0.003, pixel)).mul(sin(p.x.add(p.y).mul(1400)).mul(0.5).add(0.5)).mul(0.6)));
    })
    .ElseIf(is(z, "strap"), () => {
      const weave = sin(p.y.mul(1500)).mul(sin(p.x.add(p.z).mul(1500))).mul(near(0.0018, pixel)).mul(0.2);
      out.assign(base.mul(weave.add(0.66)));
    })
    .ElseIf(is(z, "shoe"), () => {
      // A low trainer: knit over the toes, smooth panels round the foot, a slanted flash on each side and a heel piece.
      const across = as<F>(ax.sub(0.107).abs().toVar()), inside = (d: F) => as<F>(smoothstep(pixel, pixel.negate(), d));
      const second = against(base, as<V3>(base.mul(0.5).add(0.3)), as<V3>(base.mul(0.56))).toVar();
      // Metres outside each panel.
      const guard = as<F>(p.y.sub(0.049).sub(smoothstep(-0.13, -0.18, p.z).mul(0.008)).toVar());
      const heel = as<F>(float(0.036).sub(p.z).add(p.y.sub(0.07).mul(0.55)).toVar());
      const stay = as<F>(across.sub(0.0255).abs().sub(0.0055).max(p.z.add(0.066).abs().sub(0.052)).max(float(0.05).sub(p.y)).toVar());
      const flash = as<F>(p.z.add(0.022).add(p.y.sub(0.07).mul(0.8)).abs().sub(0.0095).max(p.y.sub(0.088)).max(float(0.0235).sub(across)).toVar());
      const holes = sin(p.x.mul(1250)).mul(sin(p.z.mul(1250))).mul(near(0.0024, pixel)).mul(0.13).add(0.9);
      out.assign(base.mul(holes));
      out.assign(mix(out, base.mul(0.78), inside(guard)));
      out.assign(mix(out, base, inside(stay)));
      out.assign(mix(out, second, inside(flash).max(inside(heel))));
      // The soft lining round the ankle.
      out.mulAssign(float(1).sub(smoothstep(0.108, 0.114, p.y).mul(0.3)));
      // Laces over the tongue, and the stitched edge of every panel.
      const top = smoothstep(0.045, 0.055, p.y);
      const tongue = smoothstep(0.021, 0.018, across).mul(smoothstep(-0.115, -0.11, p.z)).mul(smoothstep(-0.02, -0.03, p.z)).mul(top).toVar();
      const bars = smoothstep(0.15, 0.35, sin(p.z.mul(420))).mul(tongue).mul(near(0.006, pixel));
      out.mulAssign(float(1).sub(tongue.mul(0.45)));
      out.assign(mix(out, vec3(0.74, 0.73, 0.7), bars.mul(0.85)));
      out.mulAssign(float(1).sub(spot(as<F>(guard.abs().min(heel.abs()).min(stay.abs()).min(flash.abs())), 0.0011).mul(near(0.005, pixel)).mul(0.38)));
    })
    .ElseIf(is(z, "trim"), () => {
      // Caps and beanies: six panels and a stitched bill, or knitted ribs.
      const knit = item.equal(worn("beanie")), turn = p.x.atan(p.z.sub(0.01));
      const panel = spot(as<F>(turn.mul(0.95493).add(0.5).fract().sub(0.5)), 0.012).mul(smoothstep(1.7, 1.705, p.y)), bill = sin(vec2(p.x, p.z.add(0.075)).length().mul(1250)).mul(smoothstep(-0.112, -0.118, p.z)).mul(near(0.004, pixel)).mul(0.1);
      out.assign(base.mul(select(knit, sin(turn.mul(66)).mul(near(0.004, pixel)).mul(0.2).add(0.9), float(1).sub(panel.mul(0.35)).add(bill)).add(noise(thing.grain).mul(near(0.0024, pixel)).mul(0.1))));
    })
    .ElseIf(is(z, "sole"), () => { out.assign(select(p.y.greaterThan(0.045), vec3(0.72), mix(vec3(0.3, 0.29, 0.27), vec3(0.78, 0.76, 0.71), smoothstep(0.004, 0.012, p.y)).mul(float(1).sub(spot(as<F>(p.y.sub(0.025)), 0.0013).mul(near(0.005, pixel)).mul(0.35))))); })
    .ElseIf(is(z, "metal"), () => { out.assign(vec3(0.62, 0.42, 0.12)); })
    .ElseIf(is(z, "lace"), () => { out.assign(vec3(0.8, 0.79, 0.76)); })
    .ElseIf(is(z, "frame"), () => { out.assign(select(seed.lessThan(0.6), vec3(0.014, 0.012, 0.012), vec3(0.1, 0.05, 0.026))); })
    .ElseIf(is(z, "bottle"), () => { out.assign(select(p.y.greaterThan(1.178), vec3(0.03), vec3(0.42, 0.45, 0.46))); });
  // Creases and overlaps keep a little of their shade even in full sun.
  return vec4(out.mul(skyOf().mul(0.45).add(0.55)), 1);
})();

const gloss = (people: DataTexture) => Fn(() => {
  const z = kind(), p = as<V3>(restAt), out = float(0.92).toVar();
  If(z.lessThan(1.5), () => {
    const pixel = pixelSize;
    const pores = noise(skin.pores).mul(near(0.0018, pixel)).toVar();
    out.assign(pores.mul(0.12).add(0.68));
    If(z.greaterThan(0.5).and(p.z.lessThan(-0.05)), () => {
      const face = facts(people, COLUMN), eye = eyeAt(p, face, as<F>(about.z)), ax = p.x.abs();
      // Brow, nose and lips shine a little, and eyes are wet.
      const oily = spot(as<F>(ax), 0.018).mul(smoothstep(1.592, 1.6, p.y)).mul(0.13).add(spot(as<F>(vec2(p.x.mul(0.3), p.y.sub(1.5674)).length()), 0.0036).mul(0.24)).add(spot(as<F>(vec2(p.x.mul(0.3), p.y.sub(1.5738)).length()), 0.003).mul(0.1));
      // Pores break the shine up, so it does not lie on the face like a coat of varnish.
      out.subAssign(oily.mul(pores.mul(0.5).add(1)));
      // Sharp close up, softer far off, where a hard glint would only flicker.
      out.assign(mix(out, mix(0.12, 0.24, smoothstep(0.0007, 0.002, pixel)), smoothstep(0.0004, -0.0004, eye.above).mul(smoothstep(-0.0004, 0.0004, eye.below)).mul(smoothstep(1.03, 0.97, eye.u.abs()))));
    });
  })
    .ElseIf(is(z, "hair"), () => { out.assign(0.87); })
    .ElseIf(is(z, "top", "under", "bottom"), () => {
      // A smooth jacket catches light differently from brushed fleece or denim.
      const item = about.w.add(0.5).floor();
      out.assign(select(item.equal(worn("jacket")), 0.7, select(item.equal(worn("tee")), 0.87, 0.94)));
      If(bentOf.greaterThan(0.004), () => { out.subAssign(folds.mul(bentOf).mul(0.08)); });
    })
    .ElseIf(is(z, "metal", "bottle", "frame"), () => { out.assign(0.32); })
    .ElseIf(is(z, "sole", "shoe"), () => { out.assign(0.7); });
  return out;
})();

/** Threads, pores, lines and folds: tilt the normal by a small height drawn on the resting shape. */
const grain = (people: DataTexture) => Fn(() => {
  const p = as<V3>(restAt), z = kind(), item = as<F>(about.w.add(0.5).floor()), pixel = pixelSize, height = float(0).toVar();
  If(z.lessThan(1.5), () => {
    // Pores are finer than the soft unevenness under them, and there are none on the wet of the eye.
    const eye = select(z.greaterThan(0.5).and(p.z.lessThan(-0.05)), smoothstep(0.8, 1.15, vec2(p.x.abs().sub(0.032).div(0.0155), p.y.sub(1.6348).div(0.0062)).length()), 1);
    height.assign(noise(skin.finest).mul(near(0.0008, pixel)).mul(0.00005).add(noise(skin.spots).mul(near(0.003, pixel)).mul(0.00005)).mul(eye));
    If(z.greaterThan(0.5).and(p.z.lessThan(-0.045)), () => { const wear = textureLoad(people, ivec2(COLUMN.wear, int(rowOf.add(0.5)) as never)); height.subAssign(lines(p, as<F>(wear.z), as<F>(wear.w)).mul(near(0.004, pixel)).mul(0.0006));
      // The lips are creased from top to bottom.
      height.addAssign(sin(p.x.mul(5200).add(sin(p.x.mul(1900)).mul(2))).mul(spot(as<F>(vec2(p.x.mul(0.3), p.y.sub(1.5705)).length()), 0.0058)).mul(near(0.0009, pixel)).mul(0.000016));
    });
  })
    .ElseIf(is(z, "hair"), () => {
      // Each strand of a lock is round, and hair on the skull lies in fine furrows from the crown.
      If(hairOf.y.greaterThan(0.01), () => { height.assign(cos(hairOf.x.mul(0.5).add(0.5).mul(11).add(hairOf.z.mul(83)).mul(Math.PI * 2)).mul(near(0.0011, pixel)).mul(-0.00006)); })
        .Else(() => { height.assign(noise(hair.furrows).mul(near(0.0026, crowded(p, pixel))).mul(0.0003)); });
    })
    .ElseIf(is(z, "top", "under", "bottom"), () => {
      height.assign(noise(cloth.weave).mul(near(0.0026, pixel)).mul(0.00016));
      // Cloth never hangs quite smooth: broad, soft unevenness that runs downward.
      height.addAssign(noise(cloth.broad).mul(near(0.02, pixel)).mul(0.0026));
      If(bentOf.greaterThan(0.004), () => { height.addAssign(folds.mul(bentOf).mul(0.0042)); });
      If(is(z, "bottom").not(), () => {
        const band = ribbing(p, item).band.toVar();
        height.addAssign(band.mul(ribs(p)).mul(near(0.003, pixel)).mul(0.0005));
        If(item.equal(worn("hoodie")).and(p.z.lessThan(-0.04)).and(p.x.abs().lessThan(0.06)), () => { height.addAssign(smoothstep(0.0026, 0.0005, hoodieFront(p).cord).mul(near(0.0024, pixel)).mul(0.0011)); });
        height.addAssign(stitches(p, item, pixel).mul(band.oneMinus()).mul(select(item.equal(worn("sweater")), 0.00016, 0.00005)));
      }).Else(() => { height.addAssign(sin(p.y.add(p.x.abs()).mul(2600)).mul(near(0.0012, pixel)).mul(paintOf.w).mul(0.00005)); });
    })
    .ElseIf(is(z, "bag", "strap", "trim", "shoe"), () => { height.assign(noise(thing.weave).mul(near(0.0026, pixel)).mul(0.00018)); });
  const n = normalViewGeometry.normalize().toVar();
  // Locks are flat strips. Turned a little to the eye they shade as one head of hair and not as chips.
  n.assign(select(is(z, "hair").and(hairOf.y.greaterThan(0.01)), n.add(positionViewDirection.mul(0.4)).normalize(), n));
  const dx = dFdx(positionView), dy = dFdy(positionView);
  const r1 = cross(dy, n), r2 = cross(n, dx), det = dot(dx, r1);
  const tilt = r1.mul(dFdx(height)).add(r2.mul(dFdy(height))).mul(det.sign());
  return n.mul(det.abs()).sub(tilt).normalize();
})();

/** Which pixels are there: strands of a lock, the ragged edge of a hairline, and cloth up to its hem and neckline. */
const kept = (people: DataTexture) => Fn(() => {
  findNoise(people);
  const z = kind(), p = as<V3>(restAt), keep = bool(true).toVar();
  If(is(z, "hair"), () => {
    const u = hairOf.x.mul(0.5).add(0.5), v = hairOf.y, own = hairOf.z, pixel = pixelSize;
    If(v.greaterThan(0.01).and(own.lessThan(0.99)), () => {
      const many = 11, at = u.mul(many).add(own.mul(83)), r = chance(as<F>(at.floor())), end = r.mul(0.52).add(0.45);
      const thin = smoothstep(0.25, 1, v.div(end)), across = at.fract().sub(0.5).abs();
      // Far off, the strands are finer than a pixel and only the lock's own taper is left.
      const close = near(0.0011, pixel), taper = hairOf.x.abs().lessThan(float(1).sub(v.pow(1.6).mul(0.92)).min(mix(1, v.mul(2.2).add(0.1), close)));
      keep.assign(v.lessThan(mix(0.97, end, close.mul(0.8).add(0.2))).and(across.lessThan(mix(0.6, mix(0.52, 0.16, thin), close))).and(taper));
    }).ElseIf(v.lessThanEqual(0.01), () => {
      keep.assign(noise(hair.edge).mul(0.5).add(0.55).greaterThan(own.mul(1.05)));
    });
  }).ElseIf(is(z, "top").and(about.w.greaterThan(0.5)), () => {
    const item = as<F>(about.w.add(0.5).floor()), tee = item.equal(worn("tee")), plain = tee.or(item.equal(worn("sweater")));
    const arm = onArm(p), hem = p.y.greaterThan(hemOf(item)).or(arm.greaterThan(0.5));
    const neck = plain.not().or(p.y.lessThan(1.36)).or(pastNeck(p, item).greaterThan(0));
    keep.assign(hem.and(neck).or(item.lessThan(worn("tee"))).or(item.greaterThan(worn("jacket"))));
  });
  return keep;
})();

type Direct = Parameters<PhysicalLightingModel["direct"]>[0] & { lightDirection: V3; lightColor: V3; reflectedLight: { directDiffuse: V3; directSpecular: V3 } };
/** Light goes a little way into skin and through ears, and runs along hair in two bands. */
class PersonLight extends PhysicalLightingModel {
  direct(input: Direct, builder: NodeBuilder) {
    const { lightDirection: l, lightColor, reflectedLight } = input, z = kind(), n = normalView, facing = dot(n, l).toVar();
    const skin = select(z.lessThan(1.5), 1, 0), hair = select(is(z, "hair"), 1, 0);
    const deep = vec3(0.2, 0.09, 0.062), round = facing.add(deep).div(deep.add(1)).clamp(0, 1).sub(facing.clamp(0, 1)).max(0);
    const p = restAt, thin = smoothstep(0.077, 0.083, p.x.abs()).mul(smoothstep(1.585, 1.6, p.y)).mul(select(is(z, "face"), 1, 0)).add(smoothstep(0.1, 0.112, p.z.negate()).mul(0.12).mul(select(is(z, "face"), 1, 0)));
    const glow = facing.negate().clamp(0, 1).mul(thin).mul(vec3(0.62, 0.17, 0.09));
    reflectedLight.directDiffuse.addAssign(lightColor.mul(diffuseColor.rgb).mul(round.mul(skin).add(glow)).div(Math.PI));
    // Down too fine to see catches light along the edge of a cheek, and loose fibres do the same on cloth. A jacket has few.
    const fuzz = select(is(z, "face"), 0.22, select(is(z, "top", "under", "bottom"), select(about.w.add(0.5).floor().equal(worn("jacket")), 0.06, 0.2), select(is(z, "skin"), 0.1, 0)));
    const edge = dot(n, positionViewDirection).clamp(0, 1).oneMinus().pow(4);
    reflectedLight.directDiffuse.addAssign(lightColor.mul(diffuseColor.rgb.mul(0.6).add(0.05)).mul(edge).mul(facing.mul(0.7).add(0.3).clamp(0, 1)).mul(fuzz).div(Math.PI));
    // Hair: a pale band near the light, and a wider one in the hair's own colour behind it.
    const dx = dFdx(positionView), dy = dFdy(positionView), u = hairOf.x, own = dx.mul(dFdy(u)).sub(dy.mul(dFdx(u))), flow = modelViewMatrix.mul(vec4(strandOf, 0)).xyz;
    const t = select(hairOf.y.greaterThan(0.01).and(own.length().greaterThan(1e-9)), own.div(own.length().max(1e-9)), flow.div(flow.length().max(1e-6))).toVar();
    t.assign(t.sub(n.mul(dot(t, n))).normalize());
    const h = l.add(positionViewDirection).normalize();
    // No two strands lean alike, which frays the bands. On the skull the lean changes around the crown, or they would close into a smooth ring.
    const turn = fromCrown(p).turn, tight = crowded(p, pixelSize);
    const loose = sin(turn.mul(43).add(sin(turn.mul(17)).mul(2))).mul(near(0.007, tight)).mul(0.045).add(sin(turn.mul(211).add(sin(turn.mul(61)).mul(2))).mul(near(0.0013, tight)).mul(0.05));
    const wobble = select(hairOf.y.greaterThan(0.01), chance(as<F>(u.mul(0.5).add(0.5).mul(11).add(hairOf.z.mul(83)).floor())).sub(0.5).mul(0.18), loose).toVar();
    const band = (shift: number, power: number) => { const a = dot(t.add(n.mul(wobble.add(shift))).normalize(), h); return a.mul(a).oneMinus().max(0).sqrt().pow(power); };
    const lit = facing.mul(0.75).add(0.25).clamp(0, 1), tint = diffuseColor.rgb;
    // Curls scatter the bands, and hair tucked under other hair sees little of the sky.
    const sheen = hair.mul(select(coiled(), 0.45, 1)).mul(about.y.mul(0.6).add(0.4));
    reflectedLight.directSpecular.addAssign(lightColor.mul(lit).mul(sheen).mul(vec3(0.01).add(tint.mul(0.13)).mul(band(-0.1, 70)).add(tint.mul(0.22).mul(band(0.12, 14)))));
    super.direct(input as never, builder);
  }
}

/** The nodes of a figure's material. `mask` and `shadowMask` hide whole people. */
export function drawing(people: DataTexture, mask: Node | null, shadowMask: Node | null) {
  // The mask is the first thing that three works out for a pixel, so the noise is found there.
  const there = kept(people);
  return {
    colorNode: colours(people), normalNode: grain(people), roughnessNode: gloss(people), aoNode: skyOf(),
    maskNode: mask ? (mask as B).and(there) : there, maskShadowNode: shadowMask ?? bool(true),
    setupLightingModel: () => new PersonLight(),
  };
}
