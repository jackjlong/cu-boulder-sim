import { CatmullRomCurve3, Color, Float32BufferAttribute, SphereGeometry, TubeGeometry, Vector3, type BufferGeometry } from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

type Spot = [x: number, y: number, z: number];

/** One of the two seated stone lions of the fountain at Sewall Hall. It looks along +x, stands at 0 and is 1.2 m high. The water leaves its open mouth at (0.42, 0.79). */
export function sewallLion() {
  const parts: BufferGeometry[] = [], tint = new Color(), old = new Color(0x8d8473);
  const stone = 0xd2c5ab, mane = 0xc8baa0, deep = 0x7f7360;
  /** The stone is darker where rain and lichen lie on it. */
  const paint = (shape: BufferGeometry, color: number) => {
    const normal = shape.getAttribute("normal"), colors: number[] = [];
    for (let i = 0; i < normal.count; i++) {
      tint.setHex(color).lerp(old, 0.45 * Math.max(0, normal.getY(i)) ** 2);
      colors.push(tint.r, tint.g, tint.b);
    }
    parts.push(shape.setAttribute("color", new Float32BufferAttribute(colors, 3)));
  };
  const lump = (at: Spot, size: Spot, color = stone, tilt = 0) => {
    const [around, up] = Math.max(...size) > 0.11 ? [16, 12] : [10, 7];
    paint(new SphereGeometry(1, around, up).scale(...size).rotateZ(tilt).translate(...at), color);
  };
  /** A rounded length of stone through these places, each with its thickness. */
  const strand = (path: [...Spot, r: number][], color = stone, pieces = 10, sides = 8) => {
    const line = new CatmullRomCurve3(path.map(([x, y, z]) => new Vector3(x, y, z))), shape = new TubeGeometry(line, pieces, 1, sides);
    const place = shape.getAttribute("position"), normal = shape.getAttribute("normal"), step = path.length - 1;
    for (let i = 0; i < place.count; i++) {
      const t = (Math.floor(i / (sides + 1)) / pieces) * step, k = Math.min(step - 1, Math.floor(t)), f = t - k, s = f * f * (3 - 2 * f);
      const less = 1 - (path[k][3] * (1 - s) + path[k + 1][3] * s);
      place.setXYZ(i, place.getX(i) - normal.getX(i) * less, place.getY(i) - normal.getY(i) * less, place.getZ(i) - normal.getZ(i) * less);
    }
    paint(shape, color);
  };

  // The body leans back on its haunches.
  strand([[-0.4, 0.12, 0, 0.04], [-0.3, 0.2, 0, 0.19], [-0.15, 0.42, 0, 0.225], [-0.02, 0.62, 0, 0.215], [0.04, 0.8, 0, 0.16]], stone, 14, 14);
  lump([0.08, 0.5, 0], [0.15, 0.22, 0.17]);
  for (const s of [-1, 1]) {
    lump([-0.16, 0.18, s * 0.17], [0.23, 0.18, 0.1], stone, 0.25);
    lump([0.05, 0.045, s * 0.21], [0.16, 0.045, 0.065]);
    strand([[0.02, 0.6, s * 0.13, 0.09], [0.12, 0.42, s * 0.15, 0.092], [0.18, 0.22, s * 0.145, 0.066], [0.2, 0.05, s * 0.145, 0.064]], stone, 9, 10);
    for (const toe of [-1, 0, 1]) lump([0.29, 0.042, s * 0.145 + toe * 0.043], [0.09, 0.042, 0.026]);
  }
  strand([[-0.38, 0.05, 0, 0.03], [-0.36, 0.045, 0.2, 0.03], [-0.2, 0.045, 0.29, 0.03], [0.0, 0.05, 0.3, 0.045], [0.06, 0.05, 0.3, 0.01]]);

  // A long square face under a heavy brow.
  lump([0.1, 0.9, 0], [0.19, 0.165, 0.15]);
  lump([0.27, 0.885, 0], [0.125, 0.066, 0.084], stone, -0.16);
  strand([[0.17, 0.995, 0, 0.055], [0.28, 0.955, 0, 0.042], [0.375, 0.915, 0, 0.036], [0.395, 0.9, 0, 0.012]], stone, 8, 8);
  lump([0.385, 0.9, 0], [0.022, 0.02, 0.044], old.getHex());
  lump([0.27, 0.73, 0], [0.125, 0.04, 0.07], stone, 0.1);
  lump([0.35, 0.742, 0], [0.042, 0.036, 0.05]);
  lump([0.26, 0.8, 0], [0.1, 0.042, 0.062], 0x2b241d);
  strand([[0.24, 0.79, 0, 0.014], [0.34, 0.79, 0, 0.014], [0.41, 0.787, 0, 0.017], [0.42, 0.787, 0, 0.004]], 0x4a5c55, 5, 8);
  for (const s of [-1, 1]) {
    lump([0.17, 0.83, s * 0.085], [0.1, 0.1, 0.06]);
    lump([0.33, 0.85, s * 0.048], [0.062, 0.043, 0.042]);
    strand([[0.13, 0.975, s * 0.135, 0.012], [0.2, 0.992, s * 0.1, 0.03], [0.245, 0.965, s * 0.055, 0.024], [0.26, 0.94, s * 0.035, 0.008]], stone, 8, 8);
    lump([0.206, 0.944, s * 0.098], [0.03, 0.021, 0.024], deep);
    lump([0.214, 0.944, s * 0.101], [0.024, 0.015, 0.02]);
    lump([0.0, 1.0, s * 0.165], [0.034, 0.066, 0.05], mane, 0.3);
    lump([0.02, 0.995, s * 0.178], [0.022, 0.044, 0.032], deep, 0.3);
  }

  // The mane: a dark ground, and over it heavy locks that sweep back from the face and fall to the chest and the shoulders.
  lump([-0.04, 0.84, 0], [0.2, 0.225, 0.175], deep);
  lump([-0.02, 0.62, 0], [0.225, 0.2, 0.2], deep);
  for (const s of [-1, 1])
    for (const layer of [0, 1])
      for (let i = 0; i < 9 - layer; i++) {
        const u = (i + layer * 0.5) / 8, face = 1.75 - u * 3.0, fall = 2.75 * (1 - u) + 0.12, wave = i % 2 ? 0.022 : -0.022;
        // From the edge of the face, from the crown to the chin, to the edge of the mane, from the back to the chest.
        const from: Spot = [0.09 - layer * 0.07 - 0.03 * u, 0.9 + 0.185 * Math.sin(face), s * (0.03 + 0.155 * Math.max(0, Math.cos(face)))];
        const to: Spot = [-0.01 + 0.235 * Math.cos(fall), 0.5 - 0.13 * u + layer * 0.075, s * (0.015 + 0.225 * Math.sin(fall))];
        const at = (t: number, out: number): Spot => {
          const x = from[0] + (to[0] - from[0]) * t, y = from[1] + (to[1] - from[1]) * t, z = from[2] + (to[2] - from[2]) * t, far = Math.hypot(x + 0.03, z) || 1;
          return [x + ((x + 0.03) / far) * out - (1 - u) * 0.1 * Math.sin(t * Math.PI), y + (1 - u) * 0.06 * Math.sin(t * Math.PI), z + (z / far) * out];
        };
        const thick = 0.05 - layer * 0.006;
        strand([[...from, 0.03], [...at(0.3, 0.05 + wave), thick], [...at(0.62, 0.05 - wave), thick * 0.95], [...at(0.86, 0.03 + wave), thick * 0.62], [...to, 0.006]], mane, 9, 7);
      }
  for (const z of [-0.045, 0, 0.045]) strand([[0.17, 1.02, z * 0.8, 0.012], [0.12, 1.085, z, 0.036], [0.0, 1.1, z * 1.5, 0.042], [-0.13, 1.0, z * 2, 0.04], [-0.2, 0.84, z * 2.2, 0.012]], mane, 9, 7);
  return mergeGeometries(parts.map((part) => part.toNonIndexed()));
}
