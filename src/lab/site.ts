import { BoxGeometry, BufferGeometry, CylinderGeometry, Float32BufferAttribute, Group, Mesh, type Material } from "three/webgpu";
import { asphalt, lawn, mulch, walk } from "../surfaces/ground.ts";
import { concrete, limestone } from "../surfaces/limestone.ts";
import { metal } from "../surfaces/metal.ts";
import { tile } from "../surfaces/roof.ts";
import { glass } from "../surfaces/glass.ts";
import { campusMix, koelbelMix, sandstone } from "../surfaces/stone.ts";

// A rough copy of the ground in the reference photo, read off with the solved camera. The rest of the lawn is made up.

const smooth = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
const road = -10.3;
/** Face of the kerb across the drive. It bows toward the steps. */
export const kerb = (x: number) => 389 + Math.min(8, 0.0052 * (x - 632) ** 2);
const walkBack = (x: number) => kerb(x) - 2.6;

export function ground(x: number, z: number) {
  const edge = walkBack(x);
  if (z > kerb(x)) return road;
  if (z > edge) return road + 0.15 + 0.03 * (kerb(x) - z);
  // Lawn climbs to the wall, with soft swells.
  const rise = smooth(edge, 377, z) * 1.12;
  const steps = smooth(5.5, 2.5, Math.abs(x - 632)) * smooth(380, 384.5, z);
  const swell = 0.06 * Math.sin(x * 0.31) * Math.sin(z * 0.27) + 0.035 * Math.sin(x * 0.73 + 1.2);
  return road + 0.2 + rise * (1 - steps) + swell * smooth(0, 3, edge - z);
}

const beds = [
  [608, 628.8, 376, 380.6],
  [635.2, 656, 376, 380.6],
  [626, 629.1, 380.6, 385],
  [634.9, 638, 380.6, 385],
];
/** 1 where mown grass grows. */
export function turfCover(x: number, z: number) {
  if (z > walkBack(x) - 0.04 || (x > 600 && x < 664 && z < 376) || (x > 628.8 && x < 635.2 && z < 386)) return 0;
  return beds.some(([x0, x1, z0, z1]) => x > x0 - 0.06 && x < x1 + 0.06 && z > z0 && z < z1 + 0.06) ? 0 : 1;
}

/** A sheet of ground between two lines across x. */
function sheet(x0: number, x1: number, zNorth: (x: number) => number, zSouth: (x: number) => number, y: (x: number, z: number) => number, nx: number, nz: number) {
  const position: number[] = [];
  const index: number[] = [];
  for (let i = 0; i <= nx; i++)
    for (let j = 0; j <= nz; j++) {
      const x = x0 + ((x1 - x0) * i) / nx;
      const z = zNorth(x) + ((zSouth(x) - zNorth(x)) * j) / nz;
      position.push(x, y(x, z), z);
      if (i < nx && j < nz) {
        const a = i * (nz + 1) + j;
        const b = a + nz + 1;
        index.push(a, a + 1, b, b, a + 1, b + 1);
      }
    }
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new Float32BufferAttribute(position, 3));
  geometry.setIndex(index);
  geometry.computeVertexNormals();
  return geometry;
}

export function createSite() {
  const group = new Group();
  group.name = "lab-site";
  const add = (geometry: BufferGeometry, material: Material, cast = false) => {
    const mesh = new Mesh(geometry, material);
    mesh.receiveShadow = true;
    mesh.castShadow = cast;
    group.add(mesh);
    return mesh;
  };
  const line = (z: number) => () => z;
  const turf = lawn();
  const paving = walk();
  const kerbstone = walk({ joints: 3, color: 0xf6f2ee });
  add(sheet(480, 790, line(250), walkBack, ground, 300, 150), turf);
  add(sheet(480, 790, (x) => walkBack(x), (x) => kerb(x) - 0.15, ground, 200, 2), paving);
  // Kerb: a level top and a steep face down to the gutter pan.
  add(sheet(480, 790, (x) => kerb(x) - 0.15, kerb, () => road + 0.155, 200, 1), kerbstone, true);
  add(sheet(480, 790, kerb, (x) => kerb(x) + 0.03, (x, z) => road + 0.155 - 0.15 * Math.min(1, (z - kerb(x)) / 0.03), 200, 1), kerbstone);
  add(sheet(480, 790, (x) => kerb(x) + 0.03, (x) => kerb(x) + 0.48, (x, z) => road + 0.005 + 0.02 * ((z - kerb(x)) / 0.45), 200, 1), kerbstone);
  add(sheet(480, 790, (x) => kerb(x) + 0.48, line(520), () => road + 0.024, 200, 1), asphalt());
  // The island walk in the bottom left of the photo.
  add(sheet(600, 624.2, line(400.4), line(408), () => road + 0.16, 1, 1), paving);
  add(sheet(600, 624.2, line(400.36), line(400.4), (_x, z) => road + 0.02 + (z - 400.36) * 3.4, 1, 1), kerbstone);
  // Planting beds by the wall and beside the steps.
  const bed = (x0: number, x1: number, z0: number, z1: number) =>
    add(sheet(x0, x1, line(z0), line(z1), (x, z) => ground(x, z) + 0.03, 24, 12), mulchBed);
  const mulchBed = mulch();
  for (const [x0, x1, z0, z1] of beds) bed(x0, x1, z0, z1);

  const iron = metal({ color: 0x1d1e20, roughness: 0.38 });
  for (const x of [624.55, 630.02]) {
    const post = add(new CylinderGeometry(0.085, 0.085, 1.0, 20).translate(x, road + 0.5, x < 627 ? 402.35 : 401.2), iron, true);
    post.name = "bollard";
    add(new CylinderGeometry(0.03, 0.085, 0.03, 20).translate(x, road + 1.015, x < 627 ? 402.35 : 401.2), iron, true);
  }
  for (const [x, z] of [[614.6, 387.6], [625.2, 385.7], [644.3, 385.6]]) group.add(bench(x, ground(x, z), z, iron));
  return group;
}

/** Steel strap bench, 1.8 m, facing the drive. */
function bench(x: number, y: number, z: number, material: Material) {
  const group = new Group();
  const part = (w: number, h: number, d: number, px: number, py: number, pz: number, tilt = 0) => {
    const mesh = new Mesh(new BoxGeometry(w, h, d), material);
    mesh.position.set(px, py, pz);
    mesh.rotation.x = tilt;
    mesh.castShadow = mesh.receiveShadow = true;
    group.add(mesh);
  };
  for (let i = 0; i < 30; i++) {
    const at = -0.87 + i * 0.06;
    part(0.036, 0.42, 0.012, at, 0.66, -0.2, -0.2);
    part(0.036, 0.012, 0.42, at, 0.44, 0.04);
  }
  part(1.84, 0.05, 0.05, 0, 0.88, -0.245);
  part(1.84, 0.05, 0.05, 0, 0.44, 0.26);
  for (const s of [-0.92, 0.92]) {
    part(0.05, 0.64, 0.05, s, 0.32, 0.25);
    part(0.05, 0.9, 0.05, s, 0.45, -0.2, -0.1);
    part(0.05, 0.04, 0.5, s, 0.64, 0.02);
  }
  group.position.set(x, y, z);
  return group;
}

/** A wall of samples to walk up to, south of the drive and out of the photo's view. */
export function createSwatches(x: number, z: number) {
  const group = new Group();
  const kinds: [string, Material][] = [
    ["Koelbel stone", sandstone({ mix: koelbelMix })],
    ["Campus stone", sandstone({ mix: campusMix })],
    ["Limestone", limestone({ joint: 0.6 })],
    ["Board concrete", concrete()],
    ["Window glass", glass({ room: { wide: 3.1, high: 3.2, deep: 5.5, floor: road } })],
    ["Dark metal", metal()],
  ];
  kinds.forEach(([name, material], i) => {
    const mesh = new Mesh(new BoxGeometry(2.96, 3.2, 0.4).translate(x + i * 3, road + 1.6, z), material);
    mesh.name = name;
    mesh.castShadow = mesh.receiveShadow = true;
    group.add(mesh);
  });
  const roof = new Mesh(new BoxGeometry(18, 0.12, 4.2), tile());
  roof.rotation.x = 0.6;
  roof.position.set(x + 7.5, road + 4.6, z - 1.2);
  roof.castShadow = roof.receiveShadow = true;
  group.add(roof);
  return group;
}
