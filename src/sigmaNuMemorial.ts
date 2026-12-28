import { BufferGeometry, Color, Float32BufferAttribute, Mesh, Vector3 } from "three";
import { metal } from "./surfaces/index.ts";

// Original bronze. The outline follows the chapter's close front view, point by point: a high woolly hump, the head hung
// straight down, a level back and a slim flank. The scan puts the hump 1.4 m above the lawn and the length at 2.1 m.
// Depth and the far legs are estimated.
type Section = [x: number, y: number, z: number, radius: number, halfWidth?: number];
const SIZE = 0.86;

/** Height of the curls at a point, -1 to 1. Two sizes of lock that never line up. */
function curls({ x, y, z }: Vector3) {
  const a = Math.sin(39 * x + 2.1 * Math.sin(17 * y + 11 * z)) * Math.sin(43 * y + 2.3 * Math.sin(19 * z + 13 * x)) + 0.5 * Math.sin(47 * z + 3 * Math.sin(23 * x + 21 * y));
  const b = Math.sin(83 * x + 3 * Math.sin(41 * z)) * Math.sin(79 * y + 2 * Math.sin(37 * x)) * Math.cos(71 * z);
  return Math.max(-1, Math.min(1, 0.72 * a + 0.45 * b));
}

export function buffalo() {
  const points: number[] = [], colors: number[] = [], index: number[] = [];
  const bronze = new Color(0x54463a), mane = new Color(0x332c26), horn = new Color(0x8f7248), hoof = new Color(0x453b31);
  const up = new Vector3(0, 1, 0), out = new Vector3(0, 0, 1);
  /** A smooth skin through elliptical sections. `plumb` keeps them upright, so the outline is the one given.
   * `wool` says how shaggy the hide is there, 0 to 1. */
  function cast(profile: Section[], tint: Color, sides: number, { plumb = false, wool = () => 0, gap = 0.09 }: { plumb?: boolean; wool?: (p: Vector3) => number; gap?: number } = {}) {
    const full = profile.map(([x, y, z, r, w = r]) => [x, y, z, r, w]), rows: number[][] = [];
    for (let i = 1; i < full.length; i++) {
      const [a, b, c, d] = [full[Math.max(0, i - 2)], full[i - 1], full[i], full[Math.min(full.length - 1, i + 1)]];
      const steps = Math.max(1, Math.round(Math.hypot(c[0] - b[0], c[1] - b[1], c[2] - b[2], c[3] - b[3]) / gap));
      for (let k = i === 1 ? 0 : 1; k <= steps; k++) {
        const t = k / steps;
        rows.push(b.map((v, j) => {
          const value = v + 0.5 * t * (c[j] - a[j] + t * (2 * a[j] - 5 * v + 4 * c[j] - d[j] + t * (3 * (v - c[j]) + d[j] - a[j])));
          return j > 2 ? Math.max(0.002, value) : value;
        }));
      }
    }
    const spine = rows.map(([x, y, z]) => new Vector3(x, y, z)), start = points.length / 3;
    for (let i = 0; i < rows.length; i++) {
      const [, , , r, w] = rows[i];
      const axis = spine[Math.min(i + 1, spine.length - 1)].clone().sub(spine[Math.max(i - 1, 0)]).normalize();
      const a = plumb ? up : new Vector3().crossVectors(out, axis).normalize();
      const b = plumb ? out : new Vector3().crossVectors(axis, a);
      for (let j = 0; j < sides; j++) {
        const theta = j * 2 * Math.PI / sides;
        const way = a.clone().multiplyScalar(r * Math.cos(theta)).addScaledVector(b, w * Math.sin(theta));
        const p = spine[i].clone().add(way), shag = wool(p), curl = shag ? curls(p) : 0;
        // The coat stands proud of the smooth hide, with a clear edge behind the shoulder.
        // Even the smooth hide was worked by hand, and its highlights are broken.
        const hide = curls(p.clone().multiplyScalar(0.42));
        p.addScaledVector(way.normalize(), (shag * (0.03 + 0.03 * curl) + (1 - shag) * 0.011 * hide) * Math.min(1, r * 8));
        points.push(p.x * SIZE, p.y * SIZE, p.z * SIZE);
        colors.push(...tint.clone().lerp(mane, shag).multiplyScalar(1 + 0.55 * curl + 0.2 * (1 - shag) * hide).toArray());
        const k = start + i * sides + j, next = start + i * sides + (j + 1) % sides;
        if (i) index.push(k - sides, next - sides, k, k, next - sides, next);
        if (j > 0 && j < sides - 1) {
          if (!i) index.push(start, next, k);
          if (i === rows.length - 1) index.push(k - j, k, next);
        }
      }
    }
  }
  const edge = (from: number, to: number, value: number) => Math.max(0, Math.min(1, (value - from) / (to - from)));

  // Hump, back and rump. The cape ends on a slanting line behind the forelegs.
  cast([[-1, 0.97, 0, 0.1, 0.12], [-0.93, 0.97, 0, 0.2, 0.21], [-0.86, 0.97, 0, 0.28, 0.27], [-0.78, 0.965, 0, 0.36, 0.32], [-0.66, 0.975, 0, 0.47, 0.37], [-0.54, 0.99, 0, 0.53, 0.4],
    [-0.42, 0.99, 0, 0.545, 0.415], [-0.3, 0.99, 0, 0.535, 0.415], [-0.17, 0.99, 0, 0.49, 0.4], [0, 0.995, 0, 0.44, 0.385],
    [0.18, 0.993, 0, 0.415, 0.375], [0.4, 0.99, 0, 0.387, 0.355], [0.6, 0.985, 0, 0.36, 0.345], [0.78, 0.975, 0, 0.325, 0.325],
    [0.93, 0.965, 0, 0.265, 0.27], [1.03, 0.955, 0, 0.18, 0.2], [1.09, 0.95, 0, 0.09, 0.11], [1.11, 0.95, 0, 0.01]], bronze, 76,
    { plumb: true, gap: 0.034, wool: p => 1 - edge(-0.24, -0.15, p.x + (p.y - 1) * 0.14) });
  const shaggy = () => 1;
  // The head, from the woolly crown down to the muzzle.
  cast([[-0.97, 1.33, 0, 0.05, 0.07], [-0.99, 1.29, 0, 0.13, 0.17], [-1.03, 1.2, 0, 0.19, 0.225], [-1.06, 1.08, 0, 0.21, 0.235], [-1.085, 0.96, 0, 0.19, 0.21],
    [-1.1, 0.85, 0, 0.155, 0.165], [-1.115, 0.75, 0, 0.128, 0.135], [-1.12, 0.67, 0, 0.112, 0.12], [-1.115, 0.61, 0, 0.095, 0.108], [-1.1, 0.57, 0, 0.05, 0.07]],
    hoof, 48, { gap: 0.03, wool: p => edge(0.8, 0.95, p.y) });
  cast([[-1.0, 0.7, 0, 0.1, 0.1], [-1.01, 0.58, 0, 0.09, 0.085], [-1.02, 0.47, 0, 0.06], [-1.0, 0.38, 0, 0.025], [-0.99, 0.34, 0, 0.004]], mane, 20, { gap: 0.04, wool: shaggy });

  for (const s of [-1, 1]) {
    cast([[-1.0, 1.05, s * 0.19, 0.046], [-1.005, 1.1, s * 0.27, 0.042], [-1.015, 1.18, s * 0.305, 0.031], [-1.03, 1.27, s * 0.3, 0.021], [-1.04, 1.34, s * 0.275, 0.003]], horn, 10);
    cast([[-0.9, 1.02, s * 0.2, 0.05], [-0.85, 1.0, s * 0.29, 0.055, 0.03], [-0.81, 0.98, s * 0.35, 0.008]], mane, 10);
    for (const [x, y, z, r] of [[-1.2, 0.93, 0.15, 0.024], [-1.2, 0.665, 0.07, 0.02]])
      cast([[x - r, y, s * z, 0.006], [x, y, s * z, r], [x + r, y, s * z, 0.005]], new Color(0x1c1815), 8);
    const z = s * 0.225, front = -0.42 - s * 0.1, hind = 0.86 + s * 0.2;
    // Shaggy forelegs with short bare shins.
    cast([[-0.4, 0.86, z, 0.2], [-0.41, 0.62, z, 0.185], [front + 0.02, 0.46, z, 0.155], [front, 0.33, z, 0.11], [front, 0.26, z, 0.07]], mane, 26, { gap: 0.04, wool: shaggy });
    cast([[front, 0.33, z, 0.066], [front, 0.2, z, 0.05], [front, 0.11, z, 0.052], [front - 0.015, 0.07, z, 0.063]], bronze, 14);
    cast([[0.72, 1.14, z * 0.7, 0.1], [0.74, 0.96, z * 0.95, 0.24, 0.165], [0.76, 0.76, z * 0.98, 0.2, 0.15], [0.8 + s * 0.08, 0.58, z, 0.125, 0.1],
      [hind - 0.02, 0.45, z, 0.075], [hind + 0.035, 0.36, z, 0.062], [hind + 0.02, 0.24, z, 0.046], [hind - 0.005, 0.12, z, 0.045], [hind - 0.02, 0.07, z, 0.058]], bronze, 20, { gap: 0.06 });
    for (const x of [front, hind]) cast([[x - 0.02, 0.1, z, 0.058], [x - 0.04, 0.045, z, 0.088, 0.066], [x - 0.045, 0, z, 0.09, 0.07]], hoof, 14);
  }
  cast([[1.02, 1.1, 0.02, 0.045], [1.13, 1.03, 0.05, 0.036], [1.18, 0.9, 0.08, 0.03], [1.15, 0.78, 0.12, 0.028], [1.07, 0.68, 0.15, 0.034], [1.0, 0.6, 0.17, 0.045], [0.97, 0.52, 0.18, 0.008]], mane, 12);

  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new Float32BufferAttribute(points, 3));
  geometry.setAttribute("color", new Float32BufferAttribute(colors, 3));
  geometry.setIndex(index);
  geometry.computeVertexNormals();
  const statue = new Mesh(geometry, metal({ color: 0xffffff, vertexColors: true, metalness: 0.57, roughness: 0.36 }));
  statue.name = "Sigma Nu bronze buffalo";
  statue.castShadow = statue.receiveShadow = true;
  return statue;
}
