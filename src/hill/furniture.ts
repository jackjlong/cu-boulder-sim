import { BoxGeometry, CylinderGeometry, Group, InstancedMesh, Matrix4, MeshStandardMaterial, Quaternion, Vector3, Color, BufferGeometry, Float32BufferAttribute, Mesh } from "three";
import { walk } from "../surfaces/index.ts";
import type { Elevation, Ring, Site } from "../site.ts";
import { aprons } from "./forecourts.ts";
import type { Pt } from "./plan.ts";

// Sidewalk furniture from the same OSM extract as the storefronts. Sizes estimated.
const BLACK = 0x26272a, STEEL = 0x8b9094, WOOD = 0x6b4a33;

/** Shared shapes, stretched and tinted one by one. */
function batch(geometry: BufferGeometry, name: string) {
  const queue: { matrix: Matrix4; color: number }[] = [];
  return {
    put(x: number, y: number, z: number, w: number, h: number, d: number, color: number) {
      queue.push({ matrix: new Matrix4().compose(new Vector3(x, y, z), new Quaternion(), new Vector3(w, h, d)), color });
    },
    mesh() {
      const mesh = new InstancedMesh(geometry, new MeshStandardMaterial({ roughness: 0.7 }), queue.length);
      mesh.name = name;
      mesh.castShadow = mesh.receiveShadow = true;
      queue.forEach(({ matrix, color }, i) => {
        mesh.setMatrixAt(i, matrix);
        mesh.setColorAt(i, new Color(color));
      });
      return mesh;
    },
  };
}

/** Lamp posts with two hanging lights, near the kerb. Spacing and height are estimates. */
export const lamps: readonly Pt[] = [
  [-464.85, 21], [-464.85, 57], [-464.85, 90], [-464.85, 121], [-450.7, 23.3], [-450.7, 38], [-450.7, 76], [-450.7, 100], [-450.7, 128],
  [-464.85, 176], [-450.7, 176], [-490, 144.8], [-465.2, -24], [-452.68, -25],
];
const mast: readonly { at: Pt; arm: Pt }[] = [{ at: [-463.9, 5.8], arm: [2.2, 0] }, { at: [-450.4, 145], arm: [-2.2, 0] }];
export const racks: readonly { at: Pt; along: "x" | "z"; count: number }[] = [
  // Mapped, but for how many hoops the first two have. The second stood 0.4 m past the measured kerb.
  { at: [-445.3, 158.9], along: "x", count: 3 }, { at: [-464.9, 172.5], along: "z", count: 3 }, { at: [-489.9, 143.8], along: "x", count: 4 },
];
export const bins: readonly Pt[] = [[-446.2, 20.6], [-463.6, 165.3], [-447.5, 180.5], [-505.6, 162.2]];
export const benches: readonly { at: Pt; faces: number }[] = [{ at: [-446.1, 22.9], faces: -1 }, { at: [-446.1, 25.7], faces: -1 }];
/** Square posts that guard the corner of Pennsylvania Avenue. Their places are estimates from one photograph. */
export const bollards: readonly Pt[] = [[-463.2, 5.2], [-464.4, 4.9], [-450.7, 6.6], [-450.75, 11.9], [-463.7, 12.6]];
export function createFurniture(ground: Elevation) {
  const group = new Group();
  group.name = "hill-furniture";
  const box = batch(new BoxGeometry(), "hill-boxes"), round = batch(new CylinderGeometry(1, 1, 1, 12), "hill-rounds");
  const low: Ring[] = [];

  const stop = (x: number, z: number, w: number, d = w) => low.push([[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([u, v]) => ({ x: x + (u * w) / 2, z: z + (v * d) / 2 })));

  for (const [x, z] of lamps) {
    const y = ground(x, z), high = 4.8;
    round.put(x, y + 0.25, z, 0.11, 0.5, 0.11, BLACK);
    round.put(x, y + high / 2, z, 0.055, high, 0.055, BLACK);
    box.put(x, y + high - 0.25, z, 1.3, 0.05, 0.05, BLACK);
    for (const s of [-1, 1]) {
      round.put(x + 0.6 * s, y + high - 0.38, z, 0.03, 0.26, 0.03, BLACK);
      round.put(x + 0.6 * s, y + high - 0.56, z, 0.19, 0.16, 0.19, BLACK);
      round.put(x + 0.6 * s, y + high - 0.68, z, 0.14, 0.09, 0.14, 0xf4ead2);
    }
    stop(x, z, 0.24);
  }
  for (const { at: [x, z], arm: [ax, az] } of mast) {
    const y = ground(x, z);
    round.put(x, y + 4.5, z, 0.08, 9, 0.08, BLACK);
    box.put(x + ax / 2, y + 8.9, z + az / 2, Math.abs(ax) || 0.07, 0.07, Math.abs(az) || 0.07, BLACK);
    box.put(x + ax, y + 8.86, z + az, 0.62, 0.11, 0.26, BLACK);
    stop(x, z, 0.28);
  }
  for (const [x, z] of bollards) {
    const y = ground(x, z);
    box.put(x, y + 0.5, z, 0.16, 1, 0.16, BLACK);
    box.put(x, y + 1.02, z, 0.2, 0.05, 0.2, BLACK);
    stop(x, z, 0.2);
  }
  for (const { at: [x, z], along, count } of racks) {
    const across = along === "x";
    for (let i = 0; i < count; i++) {
      const d = (i - (count - 1) / 2) * 0.9, px = x + (across ? d : 0), pz = z + (across ? 0 : d), y = ground(px, pz);
      for (const s of [-1, 1]) round.put(px + (across ? 0 : 0.32 * s), y + 0.42, pz + (across ? 0.32 * s : 0), 0.024, 0.84, 0.024, BLACK);
      box.put(px, y + 0.85, pz, across ? 0.048 : 0.69, 0.048, across ? 0.69 : 0.048, BLACK);
    }
    stop(x, z, across ? count * 0.9 - 0.7 : 0.75, across ? 0.75 : count * 0.9 - 0.7);
  }
  for (const [x, z] of bins) {
    const y = ground(x, z);
    round.put(x, y + 0.45, z, 0.27, 0.86, 0.27, BLACK);
    round.put(x, y + 0.92, z, 0.31, 0.08, 0.31, BLACK);
    stop(x, z, 0.56);
  }
  for (const { at: [x, z], faces } of benches) {
    const y = ground(x, z);
    for (const d of [-0.14, 0, 0.14]) box.put(x + d, y + 0.46, z, 0.11, 0.04, 1.8, WOOD);
    for (const h of [0.62, 0.78]) box.put(x - 0.24 * faces, y + h, z, 0.04, 0.11, 1.8, WOOD);
    for (const s of [-0.75, 0.75]) {
      box.put(x, y + 0.22, z + s, 0.42, 0.44, 0.05, BLACK);
      box.put(x - 0.22 * faces, y + 0.62, z + s, 0.05, 0.44, 0.05, BLACK);
    }
    stop(x, z, 0.5, 1.8);
  }
  // Mapped: a post box, a news box, a news stand and a hydrant.
  for (const [x, z, w, h, color] of [[-446.6, 11.5, 0.55, 1.2, 0x24467e], [-446.5, 9.4, 0.5, 1.05, 0x9c2f27], [-465, 143.6, 0.5, 1.05, 0x2f5d43]] as const) {
    const y = ground(x, z);
    const mail = color === 0x24467e;
    for (const i of [-1, 1]) for (const j of [-1, 1])
      box.put(x + i * 0.19, y + 0.12, z + j * 0.19, 0.045, 0.26, 0.045, BLACK);
    box.put(x, y + (h + 0.16) / 2, z, w, h - 0.24, w, color);
    box.put(x, y + h - 0.045, z, w + 0.04, 0.09, w + 0.045, color);
    for (const side of [-1, 1]) {
      box.put(x + side * (w / 2 + 0.012), y + h - 0.27, z, 0.028, mail ? 0.09 : 0.31, w * 0.78, BLACK);
      box.put(x + side * (w / 2 + 0.023), y + h - 0.15, z, 0.06, 0.024, w * 0.83, STEEL);
    }
    stop(x, z, w);
  }
  {
    const [x, z] = [-479.5, 144.9], y = ground(x, z);
    round.put(x, y + 0.3, z, 0.12, 0.6, 0.12, 0x7fc4ae);
    round.put(x, y + 0.66, z, 0.13, 0.14, 0.13, 0xe9e8e2);
    box.put(x, y + 0.44, z, 0.4, 0.12, 0.12, 0xe9e8e2);
    stop(x, z, 0.4);
  }
  // Mapped: a shared bicycle dock with 13 places, along College Avenue.
  for (let i = 0; i < 13; i++) {
    const x = -501.5 + i * 0.75, z = 143.7, y = ground(x, z);
    box.put(x, y + 0.4, z, 0.2, 0.8, 0.3, STEEL);
    box.put(x, y + 0.74, z, 0.24, 0.12, 0.36, BLACK);
    box.put(x, y + 0.025, z, 0.75, 0.1, 0.6, 0x55595d);
  }

  stop(-497, 143.7, 9.8, 0.6);

  group.add(box.mesh(), round.mesh(), forecourts(ground));
  return { group, low };
}

// Mapped trees with a spread of lidar returns above the pavement. The campus
// planting pass keeps existing trees in preference to these. Crowns are estimates.
const trees = [
  [-464.9, -22.6, 10.8], [-466.2, 33.5, 9.7], [-465.6, 49.1, 4.7], [-465.1, 65.5, 7.1], [-465.3, 78.1, 7.6],
  [-465.4, 179.6, 4.7], [-453.3, -40.7, 6.1], [-453.2, -33.1, 12.3], [-450.4, 56, 11.2],
  [-450.4, 73.5, 7.9], [-450.4, 82.6, 8.6], [-450.3, 105.4, 8.2], [-440.1, -7.5, 5.8],
  [-504.8, -7.8, 4.6], [-496.4, -7.8, 12.4], [-485.3, -7.9, 8], [-474.4, -7.9, 4.6],
  [-484, 143.6, 12.1], [-437.2, 144.5, 5], [-410.9, 159.6, 4],
].map(([x, z, height]) => ({ x, z, height, crown: Math.min(3.25, height * 0.32) }));

function forecourts(ground: Elevation) {
  const positions: number[] = [], indices: number[] = [];
  for (const [west, east, north, south] of aprons) {
    const cols = Math.ceil((east - west) / 0.5), rows = Math.ceil((south - north) / 0.5);
    const dx = (east - west) / cols, dz = (south - north) / rows;
    const wells = trees.filter(t => t.x > west - 1 && t.x < east + 1 && t.z > north - 1 && t.z < south + 1);
    for (let j = 0; j <= rows; j++) for (let i = 0; i <= cols; i++) {
      const x = west + i * dx, z = north + j * dz;
      const a = positions.length / 3, b = a + cols + 1;
      positions.push(x, ground(x, z) + 0.018, z);
      if (i === cols || j === rows) continue;
      if (wells.some(t => Math.abs(t.x - x - dx / 2) < 0.73 && Math.abs(t.z - z - dz / 2) < 0.73)) continue;
      indices.push(a, b, a + 1, b, b + 1, a + 1);
    }
  }
  const surface = new BufferGeometry();
  surface.setAttribute("position", new Float32BufferAttribute(positions, 3));
  surface.setIndex(indices);
  surface.computeVertexNormals();
  const mesh = new Mesh(surface, walk());
  mesh.name = "hill-forecourts";
  mesh.receiveShadow = true;
  return mesh;
}

export const streetFurniture: Site = { name: "University Hill street furniture", props: createFurniture, trees };
