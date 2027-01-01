import {
  BoxGeometry,
  BufferGeometry,
  CatmullRomCurve3,
  ConeGeometry,
  Group,
  Matrix4,
  Mesh,
  MeshStandardMaterial,
  SphereGeometry,
  TubeGeometry,
  Vector3,
} from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { tintedMesh, type Tinted } from "./landmarkMesh.ts";
import type { Site } from "./site.ts";

type Grade = (x: number, z: number) => number;

// © OpenStreetMap contributors, ODbL. The bronze is centered on artwork node
// 593993851 in the stadium plaza. The Recreation Center and its pool are in
// halls/recCenter.ts.
const bx = 263.85,
  bz = 21.49;
export const northRings = [
  [
    [-1, -1],
    [-1, 1],
    [1, 1],
    [1, -1],
  ].map(([i, j]) => ({ x: bx + i * 2.1, z: bz + j * 1.45 })),
];

// Independent model of a resting bison. Sculpt the shoulder higher than the
// rump, with the head turned slightly toward the main pedestrian approach.
function bison(y: number) {
  const forms: BufferGeometry[] = [];
  function mass(x: number, h: number, z: number, w: number, r: number, d: number, tilt = 0) {
    forms.push(new SphereGeometry(1, 12, 9).scale(w, r, d).rotateZ(tilt).translate(x, h, z));
  }
  mass(-0.26, 0.56, 0, 1.31, 0.57, 0.53, 0.06);
  mass(-0.92, 0.5, 0.04, 0.68, 0.5, 0.54);
  mass(0.41, 0.82, 0, 0.74, 0.87, 0.58, 0.14);
  mass(0.91, 0.87, 0.04, 0.56, 0.64, 0.51);
  mass(1.23, 0.85, 0.14, 0.42, 0.49, 0.41, -0.45);
  mass(1.45, 0.64, 0.25, 0.27, 0.36, 0.28, 0.58);
  mass(1.61, 0.49, 0.33, 0.19, 0.15, 0.23);
  mass(1.23, 0.48, 0.18, 0.18, 0.33, 0.16, 0.18);
  for (const s of [-1, 1]) {
    mass(-0.98, 0.23, s * 0.41, 0.46, 0.23, 0.23, -0.24);
    mass(-0.59, 0.13, s * 0.47, 0.46, 0.12, 0.145);
    mass(0.33, 0.27, s * 0.44, 0.45, 0.26, 0.2);
    mass(0.79, 0.13, s * 0.42, 0.39, 0.14, 0.15);
    mass(1.45 - 0.11 * s, 0.91, 0.15 + s * 0.28, 0.052, 0.046, 0.043);
    mass(1.72 - 0.035 * s, 0.54, 0.33 + s * 0.135, 0.05, 0.025, 0.034);
    // Sweep overlapping locks down the shoulder and under the beard.
    for (let i = 0; i < 9; i++) {
      const t = i / 8;
      const x = 0.12 + t * 0.97;
      const tuft = new ConeGeometry(0.138, 0.72 + 0.21 * Math.sin(i * 1.7), 6);
      tuft
        .rotateX(Math.PI - s * 0.34)
        .rotateZ(-0.27)
        .translate(x, 0.81 + 0.16 * Math.cos(i * 0.8), s * (0.52 - 0.09 * t));
      forms.push(tuft);
    }
    mass(0.96, 0.98, 0.08 + s * 0.46, 0.16, 0.08, 0.12, 0.34);
    const curve = new CatmullRomCurve3(
      [
        [0.32, 1.11],
        [0.52, 1.17],
        [0.61, 1.32],
        [0.56, 1.46],
      ].map(([d, h]) => new Vector3(1.13 - 0.15 * s, h, 0.1 + s * d)),
    );
    const horn = new TubeGeometry(curve, 8, 0.095, 8, false);
    const p = horn.getAttribute("position");
    for (let i = 0; i < p.count; i++) {
      const t = Math.floor(i / 9) / 8;
      const v = new Vector3().fromBufferAttribute(p, i).lerp(curve.getPointAt(t), t * t);
      p.setXYZ(i, v.x, v.y, v.z);
    }
    horn.computeVertexNormals();
    forms.push(horn);
  }
  // It lies along its plinth and looks east, as in the photograph from the south-east.
  const geometry = mergeGeometries(forms).rotateY(-0.1).translate(bx, y, bz);
  const bronze = new Mesh(
    geometry,
    new MeshStandardMaterial({ color: 0x413c38, metalness: 0.66, roughness: 0.42 }),
  );
  bronze.name = "plaza-bison";
  bronze.castShadow = bronze.receiveShadow = true;
  return bronze;
}

export function createNorth(grade: Grade) {
  const group = new Group();
  group.name = "stadium-plaza-bison";
  const boxes: Tinted[] = [];
  function box(y: number, w: number, h: number, d: number, tint: number) {
    const transform = new Matrix4().makeScale(w, h, d).setPosition(bx, y, bz);
    boxes.push({ transform, color: tint });
  }
  const stone = 0xd4bda4;
  const by = grade(bx, bz);
  box(by + 0.11, 4.2, 0.63, 2.9, stone);
  box(by + 0.56, 3.84, 0.33, 2.58, 0xb69d88);
  box(by + 0.74, 3.96, 0.13, 2.67, stone);
  group.add(bison(by + 0.81));
  group.add(tintedMesh(new BoxGeometry(), new MeshStandardMaterial({ roughness: 0.68 }), boxes));
  return group;
}

export const northSite: Site = {
  name: "Stadium plaza bison",
  rings: northRings,
  build: (ground) => ({ group: createNorth(ground) }),
};
