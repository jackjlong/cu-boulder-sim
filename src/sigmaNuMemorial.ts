import { BufferGeometry, Color, Float32BufferAttribute, Mesh, Vector3 } from "three";
import { metal } from "./surfaces/index.ts";

// Original bronze in metres. The chapter's close front view gives the silhouette,
// with the long head hung below the shoulders. Depth and the far legs are estimated.
type Section = [x: number, y: number, z: number, radius: number, halfWidth?: number];

export function buffalo() {
  const points: number[] = [], colors: number[] = [], index: number[] = [];
  const bronze = new Color(0x493e35), mane = new Color(0x352e29), horn = new Color(0x6a5846);
  const up = new Vector3(0, 1, 0), out = new Vector3(0, 0, 1);
  // Join elliptical sections normal to the spine of a limb. For the torso
  // and head keep the sections plumb so the back line follows the profile.
  function cast(profile: Section[], tint: Color, sides = 10, plumb = false, curls = false) {
    // Finer, irregular ridges in the shaggy forequarters taper into the
    // smooth patina over the ribs. Keep one skin across that transition.
    if (curls && plumb) profile = profile.flatMap((section, i) => {
      if (!i || section[0] > 0.16) return [section];
      const prev = profile[i - 1];
      return Array.from({ length: 4 }, (_, k) =>
        section.map((a, j) => prev[j]! + (a! - prev[j]!) * (k + 1) / 4) as Section);
    });
    const spine = profile.map(([x, y, z]) => new Vector3(x, y, z));
    const start = points.length / 3;
    for (let i = 0; i < profile.length; i++) {
      const [, , , r, w = r] = profile[i];
      const axis = spine[Math.min(i + 1, spine.length - 1)].clone().sub(spine[Math.max(i - 1, 0)]).normalize();
      const a = plumb ? up : new Vector3().crossVectors(out, axis).normalize();
      const b = plumb ? out : new Vector3().crossVectors(axis, a);
      const shag = curls ? Math.max(0, Math.min(1, (0.06 - spine[i].x) * 5)) : 0;
      const color = tint.clone().lerp(mane, shag);
      for (let j = 0; j < sides; j++) {
        const theta = (j + i % 2 * 0.22) * 2 * Math.PI / sides;
        const curl = shag * Math.sin(j * 13.4 + i * 47.87) * Math.sin(j * 1.94 - i * 0.63);
        const p = spine[i].clone().addScaledVector(a, (r + curl * 0.023) * Math.cos(theta))
          .addScaledVector(b, (w + curl * 0.023) * Math.sin(theta));
        points.push(p.x, p.y, p.z);
        colors.push(...color.clone().multiplyScalar(1 + curl * 0.46).toArray());
        const k = start + i * sides + j, next = start + i * sides + (j + 1) % sides;
        if (i) index.push(k - sides, next - sides, k, k, next - sides, next);
        if (j > 0 && j < sides - 1) {
          if (!i) index.push(start, next, k);
          if (i === profile.length - 1) index.push(k - j, k, next);
        }
      }
    }
  }

  cast([[-0.98, 0.85, 0, 0.16, 0.15], [-0.88, 0.85, 0, 0.26, 0.25], [-0.78, 0.87, 0, 0.35, 0.32],
    [-0.68, 0.91, 0, 0.47, 0.37], [-0.57, 0.935, 0, 0.56, 0.4], [-0.44, 0.965, 0, 0.58, 0.425],
    [-0.31, 0.97, 0, 0.57, 0.43], [-0.19, 0.95, 0, 0.55, 0.426], [-0.08, 0.93, 0, 0.515, 0.411],
    [0.06, 0.915, 0, 0.487, 0.407], [0.2, 0.91, 0, 0.46, 0.392], [0.45, 0.94, 0, 0.38, 0.34],
    [0.67, 0.93, 0, 0.32, 0.32], [0.85, 0.91, 0, 0.29, 0.3], [0.97, 0.88, 0, 0.23, 0.24],
    [1.04, 0.87, 0, 0.12, 0.17], [1.06, 0.86, 0, 0.03, 0.03]], bronze, 60, true, true);
  cast([[-1.29, 0.65, 0, 0.073, 0.099], [-1.245, 0.657, 0, 0.119, 0.139], [-1.16, 0.69, 0, 0.148, 0.157],
    [-1.08, 0.73, 0, 0.2, 0.188], [-1.01, 0.79, 0, 0.24, 0.2], [-0.91, 0.82, 0, 0.27, 0.23],
    [-0.79, 0.85, 0, 0.23, 0.21]], mane, 18, true);
  cast([[-1.17, 0.88, 0, 0.044, 0.108], [-1.11, 0.935, 0, 0.129, 0.164], [-1.04, 1, 0, 0.14, 0.21],
    [-0.98, 1, 0, 0.17, 0.22], [-0.88, 0.97, 0, 0.15, 0.21], [-0.77, 0.93, 0, 0.11, 0.17]], mane, 28, true, true);
  cast([[-1.06, 0.63, 0, 0.12], [-1.08, 0.53, 0, 0.086], [-1.05, 0.44, 0, 0.05], [-1, 0.35, 0, 0.009]], mane, 16, false, true);

  for (const s of [-1, 1]) {
    cast([[-1, 0.96, s*0.16, 0.07], [-0.99, 1.015, s*0.26, 0.058], [-1.01, 1.09, s*0.314, 0.043],
      [-1.047, 1.18, s*0.32, 0.027], [-1.066, 1.26, s*0.28, 0.003]], horn);
    cast([[-0.91, 0.95, s*0.19, 0.04], [-0.86, 0.94, s*0.29, 0.06, 0.035], [-0.82, 0.97, s*0.38, 0.01]], mane);
    for (const [x, y, z, r] of [[-1.096, 0.831, 0.162, 0.023], [-1.26, 0.7, 0.114, 0.019]])
      cast([[x-r, y, s*z, 0.006], [x, y, s*z, r], [x+r, y, s*z, 0.005]], new Color(0x251f1c), 8, true);
    const z = s * 0.225, front = -0.47 - s * 0.09, hind = 0.8 + s * 0.17;
    cast([[-0.37, 0.86, z, 0.18], [-0.4, 0.56, z, 0.181], [-0.45, 0.39, z, 0.14],
      [front, 0.285, z, 0.079], [front, 0.11, z, 0.055], [front-0.02, 0.06, z, 0.064]], mane, 16, false, true);
    cast([[0.77, 1.14, z*0.7, 0.09], [0.76, 0.94, z*0.76, 0.198, 0.155], [0.71, 0.72, z*0.84, 0.176, 0.143],
      [0.7+s*0.07, 0.58, z, 0.12], [hind+0.055, 0.35, z, 0.07], [hind+0.04, 0.26, z, 0.048],
      [hind, 0.105, z, 0.043], [hind-0.02, 0.06, z, 0.053]], bronze, 14);
    for (const x of [front, hind]) cast([[x-0.02, 0.099, z, 0.059], [x-0.044, 0.045, z, 0.096, 0.067],
      [x-0.046, 0, z, 0.092, 0.069]], mane);
  }
  cast([[0.92, 1.075, 0.04, 0.048], [1.095, 0.995, 0.06, 0.037], [1.15, 0.88, 0.075, 0.03],
    [1.12, 0.76, 0.12, 0.024], [1, 0.59, 0.19, 0.024], [0.96, 0.5, 0.22, 0.049], [0.91, 0.37, 0.24, 0.006]], mane);

  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new Float32BufferAttribute(points, 3));
  geometry.setAttribute("color", new Float32BufferAttribute(colors, 3));
  geometry.setIndex(index);
  geometry.computeVertexNormals();
  const statue = new Mesh(geometry, metal({ color: 0xffffff, vertexColors: true, metalness: 0.57, roughness: 0.43 }));
  statue.name = "Sigma Nu bronze buffalo";
  statue.castShadow = statue.receiveShadow = true;
  return statue;
}
