import { BoxGeometry, BufferGeometry, Color, ConeGeometry, Float32BufferAttribute, Group, IcosahedronGeometry, Mesh, Vector3 } from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { leaves, plain } from "./surfaces/index.ts";

const dice = (seed: number) => () => (seed = Math.imul(seed, 48271) >>> 0) / 4294967296;
/** What stands behind the leaves of a hedge or a bush. */
const CORE = 0x1c2813;

/** Sprays of small round leaves, gathered into one mesh. */
function sprays(random: () => number) {
  const list = { position: [] as number[], normal: [] as number[], uv: [] as number[], tangent: [] as number[], leaf: [] as number[], season: [] as number[] };
  const index: number[] = [];
  return {
    /** One spray that looks along `out`. It is `least` to `least + more` metres across. */
    add(at: Vector3, out: Vector3, least = 0.34, more = 0.14) {
      const face = new Vector3(random() - 0.5, random() - 0.4, random() - 0.5).multiplyScalar(1.1).add(out).normalize();
      const along = new Vector3(random() - 0.5, random() * 0.8, random() - 0.5).cross(face).cross(face).negate().normalize();
      const side = new Vector3().crossVectors(along, face), size = least + random() * more, tone = random();
      // The two sprays of small round leaves in the picture of leaves, a grid of four by four.
      const u = Math.floor(random() * 2) / 4, first = list.position.length / 3;
      for (const [c, v] of [[-0.5, 0], [0.5, 0], [0.5, 1], [-0.5, 1]]) {
        const p = at.clone().addScaledVector(side, c * size).addScaledVector(along, (v - 0.4) * size);
        list.position.push(p.x, p.y, p.z);
        list.normal.push(face.x, face.y, face.z);
        list.tangent.push(side.x, side.y, side.z, 1);
        list.uv.push(u + (c + 0.5) / 4, v / 4);
        list.leaf.push(0.75 + random() * 0.25, tone, 0, v);
        list.season.push(0, -0.1, 0.8, 1);
      }
      index.push(first, first + 1, first + 2, first, first + 2, first + 3);
    },
    mesh() {
      const geometry = new BufferGeometry();
      for (const [name, values] of Object.entries(list)) geometry.setAttribute(name, new Float32BufferAttribute(values, name === "uv" ? 2 : name === "normal" || name === "position" ? 3 : 4));
      geometry.setIndex(index);
      const mesh = new Mesh(geometry, leaves("lilac"));
      mesh.castShadow = mesh.receiveShadow = true;
      return mesh;
    },
  };
}

/** Clipped hedges: a dark core under sprays of leaves that lie on its five open sides. `top` is a scene height. */
export function hedges(boxes: readonly { west: number; east: number; north: number; south: number; top: number; foot: number }[], spraysPerSquareMetre = 42) {
  const random = dice(2781), leafy = sprays(random);
  const group = new Group();
  group.name = "hedges";
  const dark = plain({ color: CORE, roughness: 1 });
  for (const { west, east, north, south, top, foot } of boxes) {
    const [w, h, d] = [east - west, top - foot, south - north], inset = 0.16;
    const core = new Mesh(new BoxGeometry(w - inset * 2, h - inset, d - inset * 2).translate((west + east) / 2, foot + (h - inset) / 2, (north + south) / 2), dark);
    core.receiveShadow = true;
    group.add(core);
    const cover = (out: Vector3, area: number, place: () => Vector3) => {
      for (let i = 0; i < area * spraysPerSquareMetre; i++) leafy.add(place().addScaledVector(out, random() * 0.08 - 0.12), out);
    };
    const x = () => west + random() * w, y = () => foot + random() * h, z = () => north + random() * d;
    cover(new Vector3(0, 1, 0), w * d, () => new Vector3(x(), top, z()));
    for (const s of [-1, 1]) {
      cover(new Vector3(s, 0, 0), h * d, () => new Vector3(s < 0 ? west : east, y(), z()));
      cover(new Vector3(0, 0, s), h * w, () => new Vector3(x(), y(), s < 0 ? north : south));
    }
  }
  group.add(leafy.mesh());
  return group;
}

export interface Bush {
  x: number;
  /** Where it stands. */
  y: number;
  z: number;
  /** Metres from its middle to its side, and its height. */
  r: number;
  h: number;
  /** Clipped to a cone, like the trees in tubs beside a door. */
  cone?: boolean;
  /** Color of its flowers. */
  bloom?: number;
}

/** Round bushes and clipped cones: sprays of leaves round a dark core, and flowers on the upper half. */
export function bushes(spots: readonly Bush[], seed = 977) {
  const random = dice(seed), leafy = sprays(random), solid: BufferGeometry[] = [], tint = new Color();
  const paint = (shape: BufferGeometry, color: number) => {
    const { r, g, b } = tint.setHex(color), count = shape.getAttribute("position").count;
    shape.setAttribute("color", new Float32BufferAttribute(Array.from({ length: count }, () => [r, g, b]).flat(), 3));
    solid.push(shape.index ? shape.toNonIndexed() : shape);
  };
  for (const { x, y, z, r, h, cone, bloom } of spots) {
    paint(cone ? new ConeGeometry(r * 0.72, h * 0.9, 9).translate(x, y + h * 0.45, z) : new IcosahedronGeometry(1, 1).scale(r * 0.74, h * 0.45, r * 0.74).translate(x, y + h * 0.42, z), CORE);
    // Two or three lobes, so that no bush is a ball.
    const lean = random() * 6.3, lobe = (a: number) => 0.9 + 0.09 * Math.sin(a * 2 + lean) + 0.06 * Math.sin(a * 5 - lean);
    const spot = (low: number) => {
      const a = random() * Math.PI * 2, [c, s] = [Math.cos(a), Math.sin(a)];
      if (cone) {
        const up = 1 - Math.sqrt(random()), out = new Vector3(c * h, r, s * h).normalize();
        return { at: new Vector3(x + c * r * (1 - up), y + h * up, z + s * r * (1 - up)), out };
      }
      const rise = low + random() * (1 - low), flat = Math.sqrt(1 - rise * rise), wide = r * lobe(a);
      return { at: new Vector3(x + c * flat * wide, y + h * (0.46 + rise * 0.5), z + s * flat * wide), out: new Vector3(c * flat, rise, s * flat) };
    };
    const area = cone ? Math.PI * r * Math.hypot(r, h) : 4.2 * r * (r + h);
    for (let i = 0; i < area * 46; i++) {
      const { at, out } = spot(-0.45);
      leafy.add(at.addScaledVector(out, random() * 0.06 - 0.07), out, 0.2, 0.1);
    }
    if (bloom === undefined) continue;
    for (let i = 0; i < 14 * r; i++) {
      const { at, out } = spot(0.3), size = 0.032 + random() * 0.02;
      paint(new IcosahedronGeometry(size, 0).scale(1, 0.75, 1).translate(...at.addScaledVector(out, 0.03).toArray()), bloom);
    }
  }
  const group = new Group();
  group.name = "bushes";
  const stems = new Mesh(mergeGeometries(solid), plain({ vertexColors: true, roughness: 1 }));
  stems.name = "bushes-solid";
  stems.receiveShadow = true;
  group.add(stems, leafy.mesh());
  return group;
}
