import { BufferGeometry, Color, DoubleSide, Float32BufferAttribute, Mesh, MeshStandardMaterial } from "three";
import { palette } from "../palette.ts";
import type { Vec } from "./skeleton.ts";

const white = 0xfbf8ef, gold = 0xf3b92d, ink = 0x1c1b24;

// Sew two rows together, shading each fold separately. Coordinates are in
// the local space of the piece's joint. Each finished piece is one draw.
function piece(name: string) {
  const xyz: number[] = [], colors: number[] = [];
  const tint = new Color();
  function seam(a: Vec[], b: Vec[], color: number) {
    tint.setHex(color);
    for (let i = 1; i < a.length; i++) {
      for (const p of [a[i - 1], a[i], b[i], b[i], b[i - 1], a[i - 1]]) {
        xyz.push(...p);
        colors.push(tint.r, tint.g, tint.b);
      }
    }
  }
  function band(color: number, ...rows: [y: number, z: number, width: number, x?: number][]) {
    const lines = rows.map(([y, z, width, x = 0]): Vec[] => [[x - width, y, z], [x, y, z - 0.004], [x + width, y, z]]);
    for (let i = 1; i < lines.length; i++) seam(lines[i - 1], lines[i], color);
  }
  function ring(y: number, r: number, depth = r, pleat = 0, x = 0, n = 16) {
    return Array.from({ length: n + 1 }, (_, i): Vec => {
      const a = i * 2 * Math.PI / n, tuck = pleat * (i % 2);
      return [x + (r - tuck) * Math.cos(a), y, (depth - tuck) * Math.sin(a)];
    });
  }
  function finish(metal = false) {
    const shape = new BufferGeometry();
    shape.setAttribute("position", new Float32BufferAttribute(xyz, 3));
    shape.setAttribute("color", new Float32BufferAttribute(colors, 3));
    shape.computeVertexNormals();
    const mesh = new Mesh(shape, new MeshStandardMaterial({
      vertexColors: true, side: DoubleSide, roughness: metal ? 0.26 : 0.84, metalness: metal ? 0.46 : 0,
    }));
    mesh.name = name;
    mesh.castShadow = mesh.receiveShadow = true;
    return mesh;
  }
  return { seam, band, ring, finish };
}

export function necktie() {
  const { band, finish } = piece("Point collar and silk tie");
  for (const s of [-1, 1]) band(white, [0.28, -0.078, 0.025, 0.051 * s],
    [0.242, -0.112, 0.034, 0.046 * s], [0.187, -0.146, 0.001, 0.057 * s]);
  band(0xac1127, [0.24, -0.119, 0.03], [0.206, -0.144, 0.016]);
  band(0xd41129, [0.206, -0.144, 0.016], [0.105, -0.16, 0.023], [-0.09, -0.158, 0.036],
    [-0.178, -0.163, 0.042], [-0.212, -0.166, 0.001]);
  return finish();
}

export function robe() {
  const { ring, seam, finish } = piece("Pleated black robe");
  const skirt = (y: number, width: number, depth: number, fold: number) => ring(y, width, depth, fold, 0, 40);
  const knee = skirt(-0.57, 0.268, 0.247, 0.023), hem = skirt(-0.612, 0.275, 0.255, 0.025);
  const hips = skirt(-0.05, 0.197, 0.178, 0.012);
  seam(skirt(0.162, 0.16, 0.134, 0.005), hips, ink);
  seam(hips, knee, ink);
  seam(knee, hem, palette.gold);
  seam(hem, skirt(-0.657, 0.28, 0.26, 0.025), ink);
  return finish();
}

export function mantle() {
  const { seam, band, finish } = piece("White mantle with gold binding");
  const fold = (w: number, y: number, z: number, drape: number) => Array.from({ length: 25 }, (_, i): Vec => {
    const u = i / 12 - 1;
    return [w * u, y + drape * u * u, z - 0.066 * u * u + 0.009 * Math.cos(u * 19)];
  });
  const back = fold(0.192, 0.13, 0.155, 0.025), hem = fold(0.297, -0.68, 0.295, 0.074);
  seam(fold(0.178, 0.225, 0.122, -0.013), back, white);
  seam(back, hem, white);
  seam(hem, fold(0.3, -0.709, 0.3, 0.075), gold);
  for (const s of [-1, 1]) {
    band(white, [0.21, 0.09, 0.063, s * 0.119], [0.276, 0.016, 0.07, s * 0.133],
      [0.237, -0.071, 0.062, s * 0.132], [0.155, -0.137, 0.051, s * 0.112],
      [0.048, -0.159, 0.048, s * 0.094], [-0.413, -0.211, 0.055, s * 0.088],
      [-0.48, -0.222, 0.006, s * 0.088]);
    band(gold, [0.23, 0.098, 0.014, s * 0.098], [0.282, 0.009, 0.018, s * 0.085],
      [0.238, -0.098, 0.017, s * 0.08], [0.16, -0.15, 0.015, s * 0.064],
      [0.048, -0.17, 0.014, s * 0.051], [-0.414, -0.22, 0.012, s * 0.042]);
    band(gold, [-0.35, -0.216, 0.055, s * 0.088], [-0.375, -0.219, 0.055, s * 0.088]);
  }
  return finish();
}

export function cuff() {
  const { ring, seam, finish } = piece("Bell cuff");
  seam(ring(0.226, 0.055), ring(0.097, 0.086), ink);
  seam(ring(0.097, 0.086), ring(0.083, 0.089), gold);
  seam(ring(0.083, 0.089), ring(0.015, 0.095), white);
  seam(ring(0.015, 0.095), ring(0.018, 0.05), white);
  return finish();
}

export function sword() {
  const { ring, seam, band, finish } = piece("Ceremonial sword");
  const brass = 0xb99559, bronze = 0x715740;
  const edge = (y: number, width: number) => ring(y, width, width * 0.35, 0, 0, 4);
  seam(edge(0.106, 0.028), edge(0.952, 0.019), 0xdce8ef);
  seam(edge(0.952, 0.019), edge(1.05, 0.0002), 0xeef7ff);
  seam(ring(-0.098, 0.017), ring(0.105, 0.017), 0x47332b);
  for (let i = -5; i <= 5; i++) seam(ring(i * 0.017, 0.018), ring(i * 0.017 + 0.003, 0.018), brass);
  // Swept quillons, pierced centre and a turned pommel.
  for (const s of [-1, 1]) {
    const guard = (x: number, y: number, r: number): Vec[] =>
      ring(x, r).map(([u, v, w]) => [s * v, y + u, w]);
    seam(guard(0, 0.103, 0.023), guard(0.104, 0.106, 0.013), bronze);
    seam(guard(0.104, 0.106, 0.013), guard(0.137, 0.143, 0.007), brass);
    seam(guard(0.137, 0.143, 0.007), guard(0.143, 0.152, 0.001), brass);
  }
  band(brass, [0.071, -0.022, 0], [0.113, -0.027, 0.041], [0.16, -0.022, 0]);
  band(ink, [0.097, -0.032, 0], [0.114, -0.035, 0.012], [0.131, -0.032, 0]);
  seam(ring(-0.082, 0.016), ring(-0.119, 0.037), brass);
  seam(ring(-0.119, 0.037), ring(-0.137, 0.033), bronze);
  seam(ring(-0.137, 0.033), ring(-0.158, 0.002), brass);
  return finish(true);
}

// Small painted keepsakes held over the rail. The designs are invented.
export function paddle(accent: number) {
  const { band, finish } = piece("Painted paddle");
  band(0xe7bb81, [0.083, 0, 0.019], [-0.07, 0, 0.024], [-0.14, 0, 0.076],
    [-0.635, 0, 0.076], [-0.681, 0, 0.06], [-0.694, 0, 0.024]);
  for (const y of [-0.145, -0.55]) {
    band(accent, [y, -0.003, 0.076], [y - 0.064, -0.003, 0.076]);
    band(white, [y - 0.064, -0.003, 0.076], [y - 0.08, -0.003, 0.076]);
  }
  for (const s of [-1, 1]) band(accent, [-0.32, -0.009, 0.027, s * 0.027],
    [-0.365, -0.009, 0.03, s * 0.028], [-0.455, -0.009, 0.001]);
  return finish();
}
