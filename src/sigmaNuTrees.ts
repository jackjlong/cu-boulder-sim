import { BufferGeometry, Color, DoubleSide, Float32BufferAttribute, IcosahedronGeometry, Mesh, Vector3 } from "three";
import { dice } from "./people/dice.ts";
import { bark, leaves, plain, type Species } from "./surfaces/index.ts";

// Trees, evergreens and stones for the chapter's yard. The campus forest has one full crown for each kind and starts it low.
// These crowns begin where the laser saw them, and daylight shows between the boughs. Leaves use the campus leaf picture.

type Roll = () => number;
const up = new Vector3(0, 1, 0);
const jitter = (roll: Roll, by: number) => new Vector3(roll() - 0.5, roll() - 0.5, roll() - 0.5).multiplyScalar(2 * by);

export type Spray = {
  at: Vector3; along: Vector3;
  /** Away from the middle of the plant. */
  out: Vector3;
  size: number;
  /** Place in leaves.webp, counted from the top left, four in a row. */
  cell: number;
  /** 0 deep in the crown, 1 under open sky. */
  open: number;
  sway?: number;
};
/** Turned 0 to 1, warmth, brightness. */
export type Season = [turned: number, warm: number, light: number];

/** Sprays of leaves that share one draw. */
export function foliage(seed: number) {
  const roll = dice(seed);
  const position: number[] = [], normal: number[] = [], uv: number[] = [], tangent: number[] = [], leaf: number[] = [], season: number[] = [], index: number[] = [];
  return {
    put({ at, along, out, size, cell, open, sway = 0 }: Spray, [turned, warm, light]: Season) {
      const stem = along.clone().normalize();
      const side = new Vector3().crossVectors(stem, out.clone().multiplyScalar(0.8).add(jitter(roll, 0.45)).addScaledVector(up, 0.35));
      if (side.lengthSq() < 1e-4) side.set(1, 0, 0);
      side.normalize();
      const face = new Vector3().crossVectors(side, stem);
      if (face.dot(out) < 0) face.negate();
      // Leaves of one bough take light together, so bend each spray toward the way the bough faces.
      const n = face.multiplyScalar(0.55).addScaledVector(out, 0.55).addScaledVector(up, 0.3).normalize();
      const u = cell % 4 / 4, v0 = 0.75 - Math.floor(cell / 4) / 4, first = position.length / 3, tone = roll(), flip = roll() < 0.5 ? -1 : 1;
      // The way the picture's right runs on the spray, and on which side of it, seen along the normal, up lies.
      const hand = n.clone().cross(side).dot(stem) * flip < 0 ? -1 : 1;
      for (const [c, v] of [[-0.5, 0], [0.5, 0], [0.5, 1], [-0.5, 1]]) {
        const p = at.clone().addScaledVector(side, c * size).addScaledVector(stem, v * size);
        position.push(p.x, p.y, p.z);
        normal.push(n.x, n.y, n.z);
        tangent.push(side.x * flip, side.y * flip, side.z * flip, hand);
        uv.push(u + (0.5 + c * flip) / 4, v0 + v / 4);
        leaf.push(open, tone, sway, v);
        season.push(turned, warm, light, 1);
      }
      index.push(first, first + 1, first + 2, first, first + 2, first + 3);
    },
    mesh(species: Species, name: string) {
      const geometry = new BufferGeometry();
      for (const [key, values, size] of [["position", position, 3], ["normal", normal, 3], ["uv", uv, 2], ["tangent", tangent, 4], ["leaf", leaf, 4], ["season", season, 4]] as const)
        geometry.setAttribute(key, new Float32BufferAttribute(values, size));
      geometry.setIndex(index);
      const mesh = new Mesh(geometry, leaves(species));
      mesh.name = name;
      mesh.castShadow = mesh.receiveShadow = true;
      return mesh;
    },
  };
}

/** Rings of points round a stem, each with its outward direction. The first side comes again at the end. */
function rings(path: Vector3[], radii: number[], sides: number) {
  return path.map((p, i) => {
    const along = path[Math.min(path.length - 1, i + 1)].clone().sub(path[Math.max(0, i - 1)]).normalize();
    const a = new Vector3().crossVectors(along, Math.abs(along.x) > 0.8 ? up : new Vector3(1, 0, 0)).normalize(), b = new Vector3().crossVectors(along, a);
    return Array.from({ length: sides + 1 }, (_, j) => {
      const t = j % sides / sides * 2 * Math.PI, n = a.clone().multiplyScalar(Math.cos(t)).addScaledVector(b, Math.sin(t));
      return { p: p.clone().addScaledVector(n, radii[i]), n };
    });
  });
}

/** Trunks and limbs in the campus bark, one draw. */
export function timbers() {
  const position: number[] = [], normal: number[] = [], uv: number[] = [], sway: number[] = [], season: number[] = [], index: number[] = [];
  return {
    /** `loose` is how far each end follows the wind. */
    stem(path: Vector3[], radii: number[], sides: number, loose: readonly [number, number]) {
      let travelled = 0;
      for (const [i, ring] of rings(path, radii, sides).entries()) {
        if (i) travelled += path[i].distanceTo(path[i - 1]);
        const t = i / (path.length - 1);
        for (const [j, { p, n }] of ring.entries()) {
          const k = position.length / 3;
          position.push(p.x, p.y, p.z);
          normal.push(n.x, n.y, n.z);
          uv.push(j / sides, travelled / 1.2);
          sway.push(loose[0] + (loose[1] - loose[0]) * t);
          season.push(0, 0, 1, 1);
          if (i && j) index.push(k - sides - 2, k - sides - 1, k, k - sides - 2, k, k - 1);
        }
      }
    },
    mesh(name: string) {
      const geometry = new BufferGeometry();
      for (const [key, values, size] of [["position", position, 3], ["normal", normal, 3], ["uv", uv, 2], ["sway", sway, 1], ["season", season, 4]] as const)
        geometry.setAttribute(key, new Float32BufferAttribute(values, size));
      geometry.setIndex(index);
      const mesh = new Mesh(geometry, bark("maple"));
      mesh.name = name;
      mesh.castShadow = mesh.receiveShadow = true;
      return mesh;
    },
  };
}

/** Painted solids that share one draw: pale bark, blades and stones. */
export function solids() {
  const position: number[] = [], normal: number[] = [], color: number[] = [], tint = new Color();
  const corner = (p: Vector3, n: Vector3, hex: number, light = 1) => {
    position.push(p.x, p.y, p.z);
    normal.push(n.x, n.y, n.z);
    tint.setHex(hex).multiplyScalar(light);
    color.push(tint.r, tint.g, tint.b);
  };
  return {
    /** A round stem through `path`. `paint` gives the bark for a ring and a side. */
    stem(path: Vector3[], radii: number[], sides: number, paint: (ring: number, side: number) => number) {
      const round = rings(path, radii, sides), hexes = path.map((_, i) => Array.from({ length: sides }, (_, j) => paint(i, j)));
      for (let i = 1; i < round.length; i++) for (let j = 0; j < sides; j++)
        for (const [r, k] of [[i - 1, j], [i - 1, j + 1], [i, j + 1], [i - 1, j], [i, j + 1], [i, j]]) corner(round[r][k].p, round[r][k].n, hexes[r][k % sides]);
    },
    /** A long leaf that rises and bows over. */
    blade(root: Vector3, turn: number, length: number, width: number, bow: number, hex: number) {
      const out = new Vector3(Math.cos(turn), 0, Math.sin(turn)), side = new Vector3(-out.z, 0, out.x), n = up.clone().addScaledVector(out, -0.4).normalize();
      const at = (t: number) => root.clone().addScaledVector(out, length * bow * t * t).addScaledVector(up, length * (t - bow * 0.72 * t * t));
      const steps = [0, 0.4, 0.75, 1], wide = [0.7, 1, 0.75, 0.02];
      for (let i = 1; i < steps.length; i++) {
        const [a, b, c, d] = [[i - 1, -1], [i - 1, 1], [i, 1], [i, -1]].map(([k, s]) => at(steps[k]).addScaledVector(side, s * width * wide[k] / 2));
        for (const p of [a, b, c, a, c, d]) corner(p, n, hex, 0.72 + 0.28 * steps[i]);
      }
    },
    /** A weathered stone. `block` runs from 0 for a round one to 1 for a squared one. Its faces are part flat, part worn. */
    rock(x: number, y: number, z: number, [w, h, d]: readonly [number, number, number], hexes: readonly number[], seed: number, detail = 2, block = 0.35) {
      const roll = dice(seed), shape = new IcosahedronGeometry(0.5, detail).getAttribute("position");
      const [a, b, c] = [roll() * 6, roll() * 6, roll() * 6];
      const point = (i: number) => {
        const p = new Vector3().fromBufferAttribute(shape, i);
        const rough = 1 + 0.17 * Math.sin(p.x * 7 + a + 2 * p.y) * Math.sin(p.z * 6 + b) + 0.09 * Math.sin(p.y * 17 + c + p.x * 9) + 0.05 * Math.sin(p.z * 31 + p.x * 23 + a);
        p.multiplyScalar(rough * (1 - block + block * 0.42 / Math.max(Math.abs(p.x), Math.abs(p.y), Math.abs(p.z))));
        // Broken off flat in places.
        p.y = Math.min(p.y, 0.4 + 0.2 * p.x);
        return p.set(x + p.x * w, y + p.y * h, z + p.z * d);
      };
      for (let i = 0; i < shape.count; i += 3) {
        const p = [point(i), point(i + 1), point(i + 2)], n = p[1].clone().sub(p[0]).cross(p[2].clone().sub(p[0])).normalize();
        const hex = hexes[Math.floor(roll() * hexes.length)], light = 0.92 + roll() * 0.16;
        for (const q of p) corner(q, n.clone().add(new Vector3((q.x - x) / w, (q.y - y) / h, (q.z - z) / d).normalize().multiplyScalar(0.9)).normalize(), hex, light);
      }
    },
    mesh(name: string) {
      const geometry = new BufferGeometry();
      for (const [key, values] of [["position", position], ["normal", normal], ["color", color]] as const) geometry.setAttribute(key, new Float32BufferAttribute(values, 3));
      const mesh = new Mesh(geometry, plain({ vertexColors: true, side: DoubleSide }));
      mesh.name = name;
      mesh.castShadow = mesh.receiveShadow = true;
      return mesh;
    },
  };
}
export type Solids = ReturnType<typeof solids>;

export interface Tree {
  x: number; z: number; height: number;
  /** Crown radius. */
  crown: number;
  /** Bottom of the crown above the ground, as the laser saw it. */
  base: number;
  kind: "maple" | "young" | "hackberry" | "aspen";
  stems?: number;
  /** How far the middle of the crown stands from the trunk. */
  lean?: readonly [number, number];
  /** A wall close behind, as its z and height. Stems stay in front of it until they are over it. */
  wall?: readonly [number, number];
}

// `from` is where the first limb leaves the trunk, as a share of the crown's underside. Silver maples fork low and their
// limbs climb. `stout` is how thick a limb is for its reach.
const looks = {
  maple: { spray: 0.62, cells: [4, 5], each: 7.8, rise: 1.3, from: 0.6, stout: 0.021, turned: 0.05 },
  young: { spray: 0.42, cells: [4, 5], each: 12, rise: 0.8, from: 0.86, stout: 0.012, turned: 0.03 },
  hackberry: { spray: 0.42, cells: [12, 13], each: 12, rise: 0.55, from: 0.84, stout: 0.014, turned: 0.08 },
  aspen: { spray: 0.36, cells: [12, 13], each: 19, rise: 0.6, from: 0.98, stout: 0.01, turned: 0.02 },
};
/** Aspen bark is nearly white, with grey-green shade in it. */
const pale = [0xd2cebd, 0xc4c1b0, 0xdcd8c8, 0xbfbca9], scar = 0x49453d;

/** What `grow` asks for: a stem through `path` in bark or in paint. `limb` runs from 0 for a trunk to 2 for a twig. */
export type Wood = (path: Vector3[], radii: number[], limb: number, paint?: (ring: number, side: number) => number) => void;

/** Grows a tree at ground height `y`. `leaf` and `wood` are called for every spray and stem, from thick to thin. */
export function grow(tree: Tree, y: number, seed: number, leaf: (spray: Spray, season: Season) => void, wood: Wood) {
  const roll = dice(seed), { height, crown, base, kind, stems = 1, lean = [0, 0], wall } = tree, look = looks[kind], clump = stems > 1;
  const season: Season = [look.turned + roll() * 0.07, (roll() - 0.5) * 0.2, kind === "aspen" ? 0.88 : 1.02 + roll() * 0.12];
  // White bark is broken by dark eyes where lower limbs have dropped.
  const white = kind === "aspen" ? () => roll() < 0.09 ? scar : pale[Math.floor(roll() * 4)] : undefined;
  for (let s = 0; s < stems; s++) {
    const around = s * 2.4 + roll() * 0.7, apart = clump ? 0.1 + 0.09 * Math.sqrt(s) : 0;
    const foot = new Vector3(tree.x + Math.cos(around) * apart, y - 0.12, tree.z + Math.sin(around) * apart * 0.7);
    const tall = height * (s ? 0.74 + roll() * 0.2 : 1), wide = crown * (clump ? 0.68 : 1), spread = clump ? crown * (s ? 0.62 + roll() * 0.3 : 0.25) : 0;
    // Stems of a clump leave one foot in a wide V and then turn up to the light.
    const tip = new Vector3(tree.x + lean[0] + Math.cos(around) * spread, y + tall * 0.97, tree.z + lean[1] + Math.sin(around) * spread * 0.85);
    const bend = [roll() * 6, roll() * 6], sweep = Math.min(0.15, 0.018 * tall);
    const trunk = (t: number) => {
      const p = foot.clone().lerp(tip, t), ahead = clump ? t ** 0.62 : t;
      p.x = foot.x + (tip.x - foot.x) * ahead + sweep * (Math.sin(t * 4.1 + bend[0]) - Math.sin(bend[0]) * (1 - t));
      p.z = foot.z + (tip.z - foot.z) * ahead + sweep * (Math.sin(t * 3.7 + bend[1]) - Math.sin(bend[1]) * (1 - t));
      if (wall) p.z = Math.max(p.z, wall[0] - Math.max(0, t * tall - wall[1]) * 0.5);
      return p;
    };
    const thick = (kind === "maple" ? 0.0118 : clump ? 0.0076 : 0.009) * tall * (clump ? 0.85 : 1) + 0.012;
    // A maple loses a good part of its girth where the big limbs leave.
    const girth = (t: number) => thick * (1 - t) ** 0.8 * (kind === "maple" ? 1 - 0.28 * Math.min(1, Math.max(0, (t * tall - base * 0.55) / 1.6)) : 1) + 0.007 + (t < 0.05 ? thick * 0.4 * (1 - t / 0.05) : 0);
    const count = Math.round(tall * (clump ? 2.4 : 1.3));
    const ring = (i: number) => (i / count) ** 1.15;
    wood(Array.from({ length: count + 1 }, (_, i) => trunk(ring(i))), Array.from({ length: count + 1 }, (_, i) => girth(ring(i))), 0, white);
    const low = base / tall, first = low * look.from, limbs = Math.round((tall - base) * (kind === "maple" ? 1.35 : 2.1) + 4);
    for (let i = 0; i < limbs; i++) {
      const t = first + (0.95 - first) * ((i + roll() * 0.6) / limbs) ** (kind === "maple" ? 1.25 : 1), share = Math.max(0, (t - low) / (1 - low));
      // Widest a third of the way up, and never the same reach twice.
      const reach = wide * (0.5 + 0.72 * Math.sin(Math.PI * Math.min(1, share * 0.75 + 0.2))) * (1 - 0.5 * share ** 3) * (0.62 + roll() * 0.42);
      const angle = i * 2.4 + roll() * 0.8 + s, rise = look.rise * (0.65 + roll() * 0.6) * (1 - 0.3 * share);
      const from = trunk(t), way = new Vector3(Math.cos(angle), rise, Math.sin(angle));
      const bough = (k: number) => from.clone().addScaledVector(way, reach * k * 0.86).addScaledVector(up, -reach * 0.24 * k * k);
      const r = Math.min(girth(t) * 0.68, 0.01 + reach * look.stout);
      wood([0, 0.3, 0.62, 1].map(bough), [r, r * 0.76, r * 0.5, 0.004], 1, white);
      const dress = (at: Vector3, along: Vector3, count: number) => {
        for (let c = 0; c < count; c++) {
          const place = at.clone().add(jitter(roll, look.spray * 0.55)), out = place.clone().sub(trunk(t * 0.96));
          // No leaf hangs under the line the laser saw.
          place.y = Math.max(place.y, y + base + 0.15 * roll());
          const depth = Math.min(1, Math.hypot(out.x, out.z) / Math.max(0.3, wide));
          out.normalize();
          leaf({ at: place, along: along.clone().normalize().multiplyScalar(0.6).addScaledVector(out, 0.4).add(jitter(roll, 0.55)).addScaledVector(up, -0.12), out,
            size: look.spray * (0.78 + roll() * 0.46), cell: look.cells[Math.floor(roll() * 2)], open: Math.min(1, 0.42 + depth * 0.45 + share * 0.25), sway: Math.min(1, 0.35 + 0.65 * t) }, season);
        }
      };
      for (const k of [0.45, 0.7, 0.93]) dress(bough(k), way, Math.round(look.each * reach * 0.3 * (0.6 + roll() * 0.8)));
      for (let q = 0; q < 3; q++) {
        const k = 0.35 + 0.2 * q, start = bough(k), side = (q % 2 ? 1 : -1) * (0.7 + roll() * 0.5), length = reach * (0.52 - 0.1 * q);
        const go = new Vector3(Math.cos(angle + side), rise * 0.75, Math.sin(angle + side));
        const twig = (m: number) => start.clone().addScaledVector(go, length * m);
        wood([0, 1].map(twig), [r * 0.5, 0.004], 2, white);
        for (const m of [0.55, 0.95]) dress(twig(m), go, Math.round(look.each * length * 0.55 * (0.6 + roll() * 0.8)));
      }
    }
  }
}

export interface Evergreen {
  x: number; z: number; height: number; radius: number;
  /** Clipped columns, cones of dwarf spruce, or a low mound of blue spruce. */
  shape: "column" | "cone" | "mound";
}

/** Dense sprays on a dark core, from the ground up. */
export function evergreen({ x, z, height, radius, shape }: Evergreen, y: number, seed: number, leaf: (spray: Spray, season: Season) => void, core: (path: Vector3[], radii: number[], hex: number) => void) {
  const roll = dice(seed), column = shape === "column";
  const girth = (t: number) => radius * (column ? Math.min(1, 0.84 + t) * (1 - t ** 3) ** 0.72 : shape === "cone" ? (1 - t ** 1.25) ** 0.95 : Math.sqrt(Math.max(0, 1 - t * t)));
  const steps = [0, 0.2, 0.45, 0.7, 0.88, 0.97];
  core(steps.map(t => new Vector3(x, y + t * height, z)), steps.map(t => girth(t) * 0.8), column ? 0x1c2914 : shape === "cone" ? 0x2f4220 : 0x3a4a44);
  const count = Math.round(2 * Math.PI * radius * Math.hypot(height, radius) * (column ? 44 : shape === "cone" ? 58 : 40));
  const size = column ? 0.25 : shape === "cone" ? 0.21 : 0.27;
  const season: Season = column ? [0, roll() * 0.1, 0.4 + roll() * 0.05] : [0, 0.1 + roll() * 0.1, shape === "cone" ? 1.12 : 1];
  for (let i = 0; i < count; i++) {
    const t = 1 - (column ? roll() : Math.sqrt(roll())), angle = i * 2.4 + roll();
    const flat = new Vector3(Math.cos(angle), 0, Math.sin(angle)), lump = 1 + 0.035 * Math.sin(angle * 3 + t * 9 + seed);
    const at = new Vector3(x, y + t * height, z).addScaledVector(flat, Math.max(0.02, girth(t) * lump - 0.09));
    const out = flat.clone().addScaledVector(up, column ? 0.2 + t * t * 0.6 : shape === "cone" ? 0.45 : t * 1.6).normalize();
    // A column's fans stand upright and close to it.
    const along = column ? up.clone().addScaledVector(flat, 0.16) : out.clone().addScaledVector(up, 0.25);
    leaf({ at, along: along.add(jitter(roll, column ? 0.16 : 0.26)), out, size: size * (0.75 + roll() * 0.5), cell: 10 + Math.floor(roll() * 2), open: 0.45 + roll() * 0.55, sway: 0.06 * t }, season);
  }
}
