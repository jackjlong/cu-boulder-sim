import {
  BoxGeometry,
  BufferGeometry,
  CanvasTexture,
  Color,
  ExtrudeGeometry,
  Float32BufferAttribute,
  Group,
  Matrix4,
  Mesh,
  MeshStandardMaterial,
  PlaneGeometry,
  Shape,
  SRGBColorSpace,
  Vector3,
} from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { tintedMesh, type Tinted } from "./landmarkMesh.ts";
import { projectFinish } from "./worlds/boulder/main-campus/core/norlin.ts";
import type { Site } from "./site.ts";

const H = -162.57;
const pi = Math.PI;
const arenaZ = 145.3;
// Preserve a continuous center aisle between the curved banks. This model
// occupies only part of OSM way 46200737 so there is circulation behind it.
const banks = [
  [-0.94, -0.54],
  [-0.43, -0.095],
  [0.095, 0.43],
  [0.54, 0.94],
];
function polar(radius: number, angle: number) {
  return { x: H + radius * Math.sin(angle), z: arenaZ + radius * Math.cos(angle) };
}
const stage = [
  { x: H - 6.6, z: 138.02 },
  { x: H + 6.6, z: 138.02 },
  ...Array.from({ length: 13 }, (_, i) => ({
    x: H + 6.6 * Math.cos((pi * i) / 12),
    z: 146.2 + 3.6 * Math.sin((pi * i) / 12),
  })),
];
export const historicRings = [
  stage,
  ...banks.map(([lo, hi]) =>
    [7.95, 21.46].flatMap((r, i) =>
      Array.from({ length: 7 }, (_, j) => polar(r, lo + ((hi - lo) * (i ? 6 - j : j)) / 6)),
    ),
  ),
];

// Guggenheim's sash, its door and both lines of lettering share one atlas and one material.
const sash = 0,
  door = 1;
function glazing() {
  const c = document.createElement("canvas");
  c.width = 1024;
  c.height = 512;
  const ctx = c.getContext("2d")!;
  const faces: PlaneGeometry[] = [];
  for (const slot of [sash, door]) {
    ctx.save();
    ctx.translate(slot * 256, 0);
    ctx.fillStyle = slot === door ? "#422d22" : "#1c2022";
    ctx.fillRect(0, 0, 256, 384);
    const glass = ctx.createLinearGradient(0, -60, 118, 427);
    glass.addColorStop(0, "#243341");
    glass.addColorStop(0.16, "#7e95a2");
    glass.addColorStop(0.51, "#4e5a61");
    glass.addColorStop(0.67, "#293638");
    glass.addColorStop(1, "#212932");
    const columns = slot === door ? 2 : 1,
      rows = slot === door ? 1 : 2;
    const width = 240 / columns,
      height = (slot === door ? 239 : 364) / rows;
    for (let j = 0; j < columns; j++)
      for (let k = 0; k < rows; k++) {
        const x = 8 + j * width,
          y = 10 + k * height;
        ctx.fillStyle = glass;
        ctx.fillRect(x + 4, y + 4, width - 8, height - 8);
        ctx.fillStyle = "#dae5db44";
        ctx.fillRect(x + 4, y + height - 7, width - 8, 3);
      }
    if (slot === door)
      for (let j = 0; j < 2; j++) {
        ctx.fillStyle = "#775342";
        ctx.fillRect(18 + 119 * j, 265, 101, 95);
        ctx.fillStyle = "#301d1a";
        ctx.fillRect(24 + 119 * j, 271, 89, 83);
      }
    ctx.restore();
  }
  for (const [i, [name, ground, ink]] of [
    ["GVGGENHEIM  LAW  BVILDING", "#d5bd9a", "#433224"],
    ["MARY RIPPON", "#49332b", "#f7d9a9"],
  ].entries()) {
    ctx.save();
    ctx.translate(512, 416 + i * 64);
    ctx.fillStyle = ground;
    ctx.fillRect(-512, -32, 1024, 64);
    ctx.fillStyle = ink;
    ctx.font = "bold 46px Georgia,serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.scale(940 / ctx.measureText(name).width, 1);
    ctx.fillText(name, 0, 1);
    ctx.restore();
  }
  const map = new CanvasTexture(c);
  map.colorSpace = SRGBColorSpace;
  map.anisotropy = 8;
  function put(x: number, y: number, z: number, w: number, h: number, a: number, at: (u: number, v: number) => [number, number]) {
    const panel = new PlaneGeometry(w, h).rotateY(a).translate(x, y, z);
    const uv = panel.getAttribute("uv");
    for (let j = 0; j < 4; j++) uv.setXY(j, ...at(0.008 + uv.getX(j) * 0.984, 0.014 + (1 - uv.getY(j)) * 0.972));
    faces.push(panel);
  }
  return {
    face: (slot: number, x: number, y: number, z: number, w: number, h: number, a = 0) =>
      put(x, y, z, w, h, a, (u, v) => [(slot + u) / 4, 1 - v * 0.75]),
    lettering: (line: number, x: number, y: number, z: number, w: number, h: number) =>
      put(x, y, z, w, h, 0, (u, v) => [u, 0.25 - (line + v) / 8]),
    build() {
      const mesh = new Mesh(
        mergeGeometries(faces),
        new MeshStandardMaterial({ map, roughness: 0.39, metalness: 0.1 }),
      );
      mesh.receiveShadow = true;
      return mesh;
    },
  };
}
export function createHistoric(grade: (x: number, z: number) => number, buildings: Group): Group {
  const group = new Group();
  group.name = "historic-halls";
  const walls: BufferGeometry[] = [],
    roofs: BufferGeometry[] = [],
    ornament: BufferGeometry[] = [];
  const boxes: Tinted[] = [];
  const panes = glazing();
  const cream = 0xdbc6a8,
    coal = 0x302d2e,
    bronze = 0x594438;
  function paint(target: BufferGeometry[], g: BufferGeometry, tint: number) {
    if (g.index) g = g.toNonIndexed();
    const color = new Color(tint),
      count = g.getAttribute("position").count;
    // Compensate for the base map's red sandstone to get the muted buff brick at Guggenheim.
    if (target === walls) {
      if (tint === 0xfff6d8 || tint === 0xfff9ed || tint === 0xfff7db || tint === 0xfff4cc)
        color.setRGB(1.16, 1.47, 1.59);
    }
    const rgb = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) color.toArray(rgb, i * 3);
    g.setAttribute("color", new Float32BufferAttribute(rgb, 3));
    target.push(g);
  }
  function box(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    tint: number,
    a = 0,
    tilt = 0,
  ) {
    const transform = new Matrix4()
      .makeRotationY(a)
      .multiply(new Matrix4().makeRotationZ(tilt))
      .scale(new Vector3(w, h, d))
      .setPosition(x, y, z);
    boxes.push({ transform, color: tint });
  }
  function slab(path: { x: number; z: number }[], y: number, top: number, color: number) {
    const shape = new Shape();
    path.forEach(({ x, z }, i) => (i ? shape.lineTo(x, -z) : shape.moveTo(x, -z)));
    paint(
      walls,
      new ExtrudeGeometry(shape, { depth: top - y, bevelEnabled: false }).rotateX(-pi / 2).translate(0, y, 0),
      color,
    );
  }
  function doorway(x: number, y: number, z: number, w: number, h: number) {
    box(x, y + h * 0.5 - 0.12, z, w + 0.22, h + 0.32, 0.16, coal);
    panes.face(door, x, y + h * 0.5, z + 0.1, w, h);
    for (const s of [-1, 1]) {
      box(x + s * (w / 2 + 0.165), y + h * 0.5 - 0.08, z, 0.22, h + 0.28, 0.34, cream);
      box(x + s * 0.11, y + 1.13, z + 0.14, 0.047, 0.36, 0.08, cream);
    }
    box(x, y + h + 0.17, z, w + 0.8, 0.29, 0.4, cream);
  }

  // Stage and timber seating in the Mary Rippon court. Individual rows
  // share the trim batch and follow the same sectors as their barriers.
  const y = grade(H, 145);
  slab(stage, y - 1.06, y + 0.78, 0xffeaca);
  for (let j = 0; j < 12; j++) {
    const a = stage[j + 2],
      b = stage[j + 3];
    box(
      (a.x + b.x) / 2,
      y + 0.796,
      (a.z + b.z) / 2,
      Math.hypot(a.x - b.x, a.z - b.z) + 0.08,
      0.11,
      0.18,
      cream,
      Math.atan2(a.z - b.z, b.x - a.x),
    );
  }
  // A freestanding light bridge above the empty outdoor stage.
  for (const h of [7.13, 7.66]) box(H, y + h, 143.53, 12.37, 0.086, 0.09, coal);
  for (let i = 0; i < 24; i++) {
    const x = H + (i - 11.5) * 0.51;
    box(x, y + 7.39, 143.53, 0.75, 0.055, 0.064, coal, 0, (i % 2 ? 1 : -1) * 0.8);
    if (i % 3 === 1) {
      box(x, y + 6.88, 143.53, 0.29, 0.47, 0.32, coal);
      box(x, y + 6.84, 143.72, 0.21, 0.21, 0.075, 0xefcd94);
    }
  }
  for (const s of [-1, 1]) {
    for (const dx of [5.87, 6.18]) box(H + s * dx, y + 4.2, 143.53, 0.096, 6.97, 0.11, coal);
    for (let j = 0; j < 11; j++)
      box(H + s * 6.02, y + 1.23 + j * 0.6, 143.53, 0.69, 0.069, 0.1, coal, 0, (j % 2 ? 1 : -1) * 1.09);
    box(H + s * 3.91, y + 3.44, 138.87, 3.04, 4.61, 0.19, 0x9e4934);
    for (const d of [2.41, 5.42]) box(H + s * d, y + 3.15, 139, 0.32, 5.12, 0.37, bronze);
    box(H + s * 3.91, y + 5.65, 139, 3.55, 0.31, 0.42, bronze);
    for (let j = 0; j < 6; j++) box(H + s * 3.91, y + 1.29 + j * 0.67, 139, 2.93, 0.36, 0.27, bronze);
  }
  box(H, y + 4.75, 139, 5.23, 0.68, 0.44, bronze);
  panes.lettering(1, H, y + 4.75, 139.25, 4.82, 0.61);
  doorway(H, y + 0.78, 138.18, 2.08, 3.14);
  for (const [index, [lo, hi]] of banks.entries()) {
    const last = historicRings[index + 1];
    slab(last, y - 1, y + 0.04, 0xbdb3a3);
    for (let i = 0; i < 13; i++) {
      const radius = 8.5 + i * 1.03;
      const top = y + 0.12 + i * 0.097;
      for (let j = 0; j < 4; j++) {
        const angle = lo + ((hi - lo) * (j + 0.5)) / 4;
        const { x, z } = polar(radius, angle);
        const width = (radius * (hi - lo)) / 4;
        paint(
          walls,
          new BoxGeometry(width * 1.071, top - y, 1.072).rotateY(angle).translate(x, (top + y) / 2, z),
          0xbfb7ab,
        );
        box(x, top + 0.41, z, width * 0.94, 0.091, 0.42, i % 2 ? 0xa35a3a : 0x984f36, angle);
        box(x, top + 0.21, z, 0.1, 0.42, 0.37, coal, angle);
        const back = polar(radius + 0.22, angle);
        box(back.x, top + 0.57, back.z, 0.085, 0.51, 0.079, coal, angle);
        box(back.x, top + 0.74, back.z, width * 0.96, 0.26, 0.084, 0xaa603c, angle);
      }
    }
  }
  group.add(tintedMesh(new BoxGeometry(), new MeshStandardMaterial({ roughness: 0.68 }), boxes), panes.build());
  for (const parts of [walls, roofs, ornament]) {
    if (!parts.length) continue;
    const geometry = mergeGeometries(parts);
    let material: MeshStandardMaterial;
    if (parts === ornament) material = new MeshStandardMaterial({ roughness: 0.74 });
    else {
      const tile = parts === roofs;
      projectFinish(geometry, tile ? "tile" : "sandstone");
      const source = buildings.getObjectByName(tile ? "terracotta-roofs" : "sandstone-walls") as Mesh<
        BufferGeometry,
        MeshStandardMaterial
      >;
      material = source.material.clone();
      material.color.setHex(tile ? 0xf8e3df : 0xfff9f6);
    }
    material.vertexColors = true;
    const mesh = new Mesh(geometry, material);
    mesh.receiveShadow = mesh.castShadow = true;
    group.add(mesh);
  }
  return group;
}

export const historicSite: Site = {
  name: "Mary Rippon theater",
  rings: historicRings,
  // The theater seats.
  clear: [
    [-181, -144, 137, 174],
    [-294, -282, 66, 97],
  ],
  build: (ground, buildings) => ({ group: createHistoric(ground, buildings) }),
};
