import { BoxGeometry, BufferGeometry, Float32BufferAttribute, Group, Mesh, Vector3 } from "three";
import { leaves, plain } from "./surfaces/index.ts";

/** Sprays of small leaves on a surface. `size` is the least and the spread of a spray, in metres. */
export function leafSprays(seed: number, [least, spread]: readonly [number, number] = [0.34, 0.14]) {
  const random = () => (seed = Math.imul(seed, 48271) >>> 0) / 4294967296;
  const list = { position: [] as number[], normal: [] as number[], uv: [] as number[], across: [] as number[], leaf: [] as number[], season: [] as number[] };
  const index: number[] = [];
  const spray = (at: Vector3, out: Vector3) => {
    const face = new Vector3(random() - 0.5, random() - 0.4, random() - 0.5).multiplyScalar(1.1).add(out).normalize();
    const along = new Vector3(random() - 0.5, random() * 0.8, random() - 0.5).cross(face).cross(face).negate().normalize();
    const side = new Vector3().crossVectors(along, face), size = least + random() * spread, tone = random();
    // The two sprays of small round leaves in the picture of leaves, a grid of four by four.
    const u = Math.floor(random() * 2) / 4, first = list.position.length / 3;
    for (const [c, v] of [[-0.5, 0], [0.5, 0], [0.5, 1], [-0.5, 1]]) {
      const p = at.clone().addScaledVector(side, c * size).addScaledVector(along, (v - 0.4) * size);
      list.position.push(p.x, p.y, p.z);
      list.normal.push(face.x, face.y, face.z);
      list.across.push(side.x, side.y, side.z);
      list.uv.push(u + (c + 0.5) / 4, v / 4);
      list.leaf.push(0.75 + random() * 0.25, tone, 0, v);
      list.season.push(0, -0.1, 0.8, 1);
    }
    index.push(first, first + 1, first + 2, first, first + 2, first + 3);
  };
  const mesh = () => {
    const geometry = new BufferGeometry();
    for (const [name, values] of Object.entries(list)) geometry.setAttribute(name, new Float32BufferAttribute(values, name === "uv" ? 2 : name === "leaf" || name === "season" ? 4 : 3));
    geometry.setIndex(index);
    const mesh = new Mesh(geometry, leaves("lilac"));
    mesh.castShadow = mesh.receiveShadow = true;
    return mesh;
  };
  return { random, spray, mesh };
}

/** Clipped hedges: a dark core under sprays of leaves that lie on its five open sides. `top` is a scene height. */
export function hedges(boxes: readonly { west: number; east: number; north: number; south: number; top: number; foot: number }[]) {
  const { random, spray, mesh } = leafSprays(2781);
  const group = new Group();
  group.name = "hedges";
  const dark = plain({ color: 0x1c2813, roughness: 1 });
  for (const { west, east, north, south, top, foot } of boxes) {
    const [w, h, d] = [east - west, top - foot, south - north], inset = 0.16;
    const core = new Mesh(new BoxGeometry(w - inset * 2, h - inset, d - inset * 2).translate((west + east) / 2, foot + (h - inset) / 2, (north + south) / 2), dark);
    core.receiveShadow = true;
    group.add(core);
    const cover = (out: Vector3, area: number, place: () => Vector3) => {
      for (let i = 0; i < area * 42; i++) spray(place().addScaledVector(out, random() * 0.08 - 0.12), out);
    };
    const x = () => west + random() * w, y = () => foot + random() * h, z = () => north + random() * d;
    cover(new Vector3(0, 1, 0), w * d, () => new Vector3(x(), top, z()));
    for (const s of [-1, 1]) {
      cover(new Vector3(s, 0, 0), h * d, () => new Vector3(s < 0 ? west : east, y(), z()));
      cover(new Vector3(0, 0, s), h * w, () => new Vector3(x(), y(), s < 0 ? north : south));
    }
  }
  group.add(mesh());
  return group;
}
