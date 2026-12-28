import { BufferGeometry, Float32BufferAttribute, LOD, Mesh, PerspectiveCamera, Vector3, type Camera } from "three";
import type { Pt } from "../../kit/index.ts";
import { leaves } from "../../surfaces/index.ts";

// The hedge in the planters round the front deck. Both street views show loose upright shoots with the deck rail between
// them, so it is neither a clipped hedge nor a row of round bushes. Shoots carry the same leaf sprays as campus shrubs.

/** Rows from one point to another: how far they spread to each side, and how many shoots stand in each metre. */
type Row = { from: Pt; to: Pt; spread: number; dense: number };

// A shadow camera must not change the detail chosen for the player.
class Hedge extends LOD {
  override update(camera: Camera) {
    if (camera instanceof PerspectiveCamera) super.update(camera);
  }
}

export function hedge(rows: readonly Row[], foot: number): LOD {
  const detail = new Hedge();
  detail.name = "theta-xi-hedge";
  const [full, distant] = foliage(rows, foot);
  full.computeBoundingBox();
  full.boundingBox!.getCenter(detail.position);
  const material = leaves("lilac");
  for (const [geometry, distance] of [[full, 0], [distant, 60]] as const) {
    const mesh = new Mesh(geometry, material);
    mesh.position.copy(detail.position).negate();
    mesh.castShadow = mesh.receiveShadow = true;
    mesh.renderOrder = 0.001; // Keep mergeStatic from joining the two levels.
    detail.addLevel(mesh, distance, 0.05);
  }
  return detail;
}

function foliage(rows: readonly Row[], foot: number) {
  let seed = 1146;
  const random = () => (seed = Math.imul(seed, 48271) >>> 0) / 4294967296;
  const layer = () => ({
    position: [] as number[], normal: [] as number[], tangent: [] as number[],
    uv: [] as number[], leaf: [] as number[], season: [] as number[], index: [] as number[],
  });
  const full = layer(), distant = layer();
  const spray = (at: Vector3, size: number, open: number, keep: boolean) => {
    // Sprays point up the shoot and face any way round it, but take light like one soft mass.
    const turn = random() * Math.PI * 2, along = new Vector3(random() - 0.5, 1.5, random() - 0.5).normalize();
    const face = new Vector3(Math.cos(turn), 0, Math.sin(turn)).projectOnPlane(along).normalize(), side = new Vector3().crossVectors(along, face);
    const light = face.clone().setY(0.55 + random() * 0.4).normalize(), tone = random(), u = Math.floor(random() * 2) / 4, flip = random() < 0.5 ? -1 : 1;
    // The way the picture's right runs on the spray, and on which side of it, seen along the normal, up lies.
    const hand = light.clone().cross(side).dot(along) * flip < 0 ? -1 : 1;
    const draw = (list: typeof full, width: number, height: number) => {
      const first = list.position.length / 3;
      for (const [c, v] of [[-0.5, 0], [0.5, 0], [0.5, 1], [-0.5, 1]]) {
        const p = at.clone().addScaledVector(side, c * width).addScaledVector(along, (v - 0.3) * height);
        list.position.push(p.x, p.y, p.z);
        list.normal.push(light.x, light.y, light.z);
        list.tangent.push(side.x * flip, side.y * flip, side.z * flip, hand);
        list.uv.push(u + (0.5 + c * flip) / 4, v / 4);
        list.leaf.push(open, tone, 0, v);
        list.season.push(0, 0, 1.15, 1);
      }
      list.index.push(first, first + 1, first + 2, first, first + 2, first + 3);
    };
    draw(full, size, size);
    // Combine nearby leaves on the same stems. Keep the tips narrow and the gaps between shoots.
    if (keep) draw(distant, size * 2, size * 1.8);
  };
  for (const { from: [x0, z0], to: [x1, z1], spread, dense } of rows) {
    const long = Math.hypot(x1 - x0, z1 - z0), count = Math.round(long * dense), nx = -(z1 - z0) / long, nz = (x1 - x0) / long;
    for (let i = 0; i < count; i++) {
      const t = (i + random()) / count, off = (random() * 2 - 1) * spread, high = 1 + random() ** 1.4 * 0.9;
      const x = x0 + (x1 - x0) * t + nx * off, z = z0 + (z1 - z0) * t + nz * off, lean = [(random() - 0.5) * 0.3, (random() - 0.5) * 0.3];
      for (let up = 0.1, j = 0; up < high; up += 0.17, j++) {
        const s = up / high;
        spray(new Vector3(x + lean[0] * s, foot + up, z + lean[1] * s), (0.4 - s * 0.16) * (0.85 + random() * 0.3), 0.6 + s * 0.4, i % 2 === 0 && j % 2 === 0);
      }
    }
  }
  return [full, distant].map(({ index, ...list }) => {
    const geometry = new BufferGeometry();
    for (const [name, values] of Object.entries(list)) geometry.setAttribute(name, new Float32BufferAttribute(values, name === "uv" ? 2 : name === "position" || name === "normal" ? 3 : 4));
    geometry.setIndex(index);
    return geometry;
  });
}
