import { BoxGeometry, CanvasTexture, CylinderGeometry, Group, Mesh, MeshStandardMaterial, PlaneGeometry, SRGBColorSpace } from "three";
import { hedges } from "./hedge.ts";
import { rect } from "./kit/plan.ts";
import { tintedBatch } from "./landmarkMesh.ts";
import { palette } from "./palette.ts";
import { fences, playYard } from "./sigmaNuCourts.ts";
import { court, courtGrade, onYardSurface, rise, sand } from "./sigmaNuPlot.ts";
import type { Elevation, Site } from "./site.ts";
import { plain } from "./surfaces/index.ts";

const boundary = (x: number, z: number, width: number, depth: number) =>
  rect(x, z, width, depth).map(([x, z]) => ({ x, z }));
const ink = palette.ink, timber = 0x89503d;
const tables = [[-702.94, -105.99], [-702.94, -108.93], [-711.96, -103.87], [-715.42, -103.87], [-741.9, -121.52], [-746.18, -121.52]];
const sheds = [[-697.05, -134.48, 3.33, 6.05], [-752.31, -135.23, 2.66, 4.1]];
const shrubs = [
  [-749.94, -734.64, -131.28, -130.75],
  [-749.94, -749.45, -130.74, -126.03],
  [-747.76, -734.77, -125.08, -124.66],
  [-720.11, -719.65, -122.86, -110.28],
  [-719.42, -713.35, -109.9, -109.17],
  [-711.43, -707.23, -109.9, -109.17],
  [-690.62, -676.2, -138.04, -137.42],
  [-674.15, -673.49, -137.44, -129.1],
];

function courtSign() {
  const canvas = document.createElement("canvas");
  canvas.width = 768;
  canvas.height = 256;
  const c = canvas.getContext("2d")!;
  c.fillStyle = "#292828";
  c.fillRect(0, 0, 768, 256);
  c.strokeStyle = c.fillStyle = "#edca87";
  c.lineWidth = 6;
  c.strokeRect(9, 9, 750, 238);
  c.textAlign = "center";
  c.font = "italic bold 66px Georgia, serif";
  c.fillText("Burdie Haldorson Court", 384, 117, 706);
  c.font = "bold 43px Georgia, serif";
  c.fillText("CU #22", 119, 211);
  c.fillText("ΣΝ-ΓΚ #795", 597, 211);
  const map = new CanvasTexture(canvas);
  map.colorSpace = SRGBColorSpace;
  map.anisotropy = 8;
  const sign = new Mesh(new PlaneGeometry(2.1, 0.7), new MeshStandardMaterial({ map }));
  sign.rotation.y = Math.PI / 2;
  return sign;
}

function yard(ground: Elevation) {
  const group = new Group();
  group.name = "Pleasant Street backyards";
  const finish = plain();
  const boxes = tintedBatch(group, new BoxGeometry(), finish, "Courts, rails and furniture");
  const poles = tintedBatch(group, new CylinderGeometry(0.5, 0.5, 1, 10), finish, "Yard posts");
  const box = boxes.put, pole = poles.put;
  playYard(group, ground, box, pole);

  const sign = courtSign(), base = ground(-719.31, -126.7);
  sign.position.set(-719.25, base + 1.73, -126.7);
  group.add(sign);
  box(-719.3, base + 1.73, -126.7, 0.09, 0.74, 2.14, ink);
  for (const s of [-1, 1]) {
    box(-719.32, base + 0.65, -126.7 + s * 0.74, 0.08, 1.54, 0.08, ink);
    const x = court.x + s * 7.44, z = -130.15, y = ground(x, z);
    pole(x, y + 2.85, z, 0.103, 5.89, 0.103, ink);
    box(x, y + 5.72, z, 0.56, 0.25, 0.16, ink);
    box(x, y + 5.7, z + 0.09, 0.49, 0.19, 0.03, 0xdcdccc);
  }
  // Narrow timber-edged beds along the west court and the putting green.
  const beds = [];
  for (const [w, e, n, s] of shrubs) {
    const x = (w + e) / 2, z = (n + s) / 2, y = ground(x, z);
    box(x, y - 0.02, z, e - w + 0.09, 0.48, s - n + 0.09, timber);
    beds.push({ west: w, east: e, north: n, south: s, foot: y + 0.14, top: y + 0.85 });
  }
  group.add(hedges(beds));
  for (const [x, z] of tables) {
    const y = ground(x, z) + rise;
    for (let i = -2; i <= 2; i++) box(x + i * 0.154, y + 0.75, z, 0.143, 0.062, 1.89, 0x795439);
    for (const side of [-1, 1]) {
      box(x + side * 0.7, y + 0.44, z, 0.32, 0.064, 1.89, timber);
      box(x, y + 0.37, z + side * 0.69, 1.68, 0.077, 0.08, ink);
      for (const r of [-1, 1]) box(x + r * 0.43, y + 0.31, z + side * 0.69, 0.08, 0.9, 0.08, ink, 0, r * 0.46);
    }
  }
  // Bench beside the grill below the sunroom windows.
  for (const [x, z] of [[-679.94, -118.68], [-703.07, -112.08]]) {
    const y = ground(x, z);
    box(x, y + 0.44, z, 0.62, 0.91, 1.22, ink);
    box(x, y + 0.95, z, 0.72, 0.1, 1.54, 0x8d8980);
    box(x, y + 1.12, z, 0.6, 0.27, 0.95, 0x474744);
    box(x + 0.36, y + 1.11, z, 0.044, 0.044, 0.65, 0xcdc9be);
  }
  const bench = ground(-680, -121.09);
  for (const s of [-1, 1]) box(-680, bench + 0.15, -121.09 + s * 0.62, 0.47, 0.56, 0.11, ink);
  for (let i = 0; i < 3; i++) {
    box(-679.83 - i * 0.18, bench + 0.46, -121.09, 0.168, 0.063, 1.65, timber);
    box(-680.23, bench + 0.58 + i * 0.14, -121.09, 0.062, 0.13, 1.65, timber);
  }
  // Patio setting on the south side of the North Annex.
  const x = -677.38, z = -123.65, y = ground(x, z) + rise;
  pole(x, y + 0.76, z, 1.08, 0.06, 1.08, ink);
  pole(x, y + 0.32, z, 0.1, 0.87, 0.1, ink);
  for (let i = 0; i < 4; i++) {
    const a = i * Math.PI / 2, u = Math.sin(a), v = Math.cos(a);
    box(x + u * 0.9, y + 0.45, z + v * 0.9, 0.42, 0.065, 0.42, ink, a);
    for (const d of [-0.17, 0.17]) {
      box(x + u * 0.9 + v * d, y + 0.18, z + v * 0.9 - u * d, 0.034, 0.52, 0.36, ink, a);
    }
    for (let j = 0; j < 4; j++) box(x + u * 1.08, y + 0.54 + j * 0.11, z + v * 1.08, 0.4, 0.05, 0.04, ink, a);
  }
  // Low service buildings at the back of the parking lots. Their contents
  // and wall finishes are unknown. The pale roofs follow the aerial view.
  for (const [x, z, w, d] of sheds) {
    const y = ground(x, z);
    box(x, y + 0.93, z, w, 3.33, d, 0x898377);
    box(x, y + 2.63, z, w + 0.18, 0.18, d + 0.18, 0xdddcd5);
    for (let j = -5; j <= 5; j++) box(x + j * w / 11, y + 1.12, z - d / 2, w / 11 - 0.024, 2.7, 0.07, 0x605f57);
  }
  boxes.finish();
  poles.finish();
  return { group, cull: "whole" as const };
}

export const sigmaNuYard: Site = {
  name: "Sigma Nu backyards",
  footprints: [-2000723730],
  ownWalls: true,
  grade: courtGrade,
  walk: base => (x, z) => base(x, z) + (onYardSurface(x, z) ? rise : 0),
  clear: [[-750.1, -704.4, -136.98, -114.22], [-720, -704.4, -114.23, -110]],
  trees: [
    { x: -731.7, z: -137.16, crown: 2.75, height: 8.9 },
    { x: -725.12, z: -137.17, crown: 3.1, height: 9.5 },
    { x: -720.49, z: -129.13, crown: 2.16, height: 8.5 },
    { x: -713.06, z: -130.73, crown: 1.52, height: 5.8 },
    { x: -705.2, z: -130.8, crown: 1.85, height: 5.4 },
    { x: -718.6, z: -109.57, crown: 1.85, height: 8.2 },
    { x: -707.7, z: -109.53, crown: 1.55, height: 6.2 },
    { x: -691.56, z: -131.7, crown: 1.52, height: 5.1, form: "conifer" },
    { x: -691.61, z: -135.16, crown: 1.2, height: 4.8, form: "conifer" },
  ],
  rings: [
    ...sheds.map(([x, z, w, d]) => boundary(x, z, w, d)),
    ...fences.map(([x, z, u, v]) => boundary((x + u) / 2, (z + v) / 2, Math.abs(u - x) + 0.16, Math.abs(v - z) + 0.16)),
    ...[-1, 1].map(s => boundary(court.x, court.z + s * 9.47, 0.2, 0.2)),
    boundary(-719.3, -126.7, 0.14, 2.14),
  ],
  low: [
    boundary(sand.x, sand.z, 10.3, 0.19),
    ...shrubs.map(([w, e, n, s]) => boundary((w + e) / 2, (n + s) / 2, e - w, s - n)),
    ...tables.map(([x, z]) => boundary(x, z, 1.72, 1.9)),
    boundary(-679.94, -118.68, 0.72, 1.54),
    boundary(-703.07, -112.08, 0.72, 1.54),
    boundary(-680, -121.09, 0.53, 1.65),
    boundary(-677.38, -123.65, 2.2, 2.2),
  ],
  build: yard,
};
