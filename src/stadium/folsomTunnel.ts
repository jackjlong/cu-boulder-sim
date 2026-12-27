import { GATE, PROUD } from "./gates.ts";
import type { Kit } from "./kit.ts";
import { concourse, spotAt, type Along, type P3 } from "./plan.ts";
import { WALL } from "./rim.ts";

/** Same twelve steps as the street arch in `kit.opening`. */
const N = 12;
/** Concourse face of the street wall. */
const inner = WALL - 0.62;
const half = GATE.width / 2;
const spring = GATE.top - half;

const at = (u: Along, r: number, y: number): P3 => {
  const [x, z] = spotAt(u, r);
  return [x, y, z];
};

/** Metres across the gate, turned into `Along` at this radius. */
const across = (g: Along, metres: number, r: number): Along => g + (metres / r) * (180 / Math.PI);

function ringPoint(g: Along, r: number, i: number, radius: number): P3 {
  const t = (Math.PI * i) / N;
  return at(across(g, radius * Math.cos(t), r), r, spring + radius * Math.sin(t));
}

/** Barrel vault, courses and inner arch of one south gate. The street face already has the round opening. */
export function gateTunnel(kit: Kit, g: Along) {
  const r0 = inner - 0.02;
  const r1 = WALL + PROUD - GATE.deep + 0.03;
  const vault = half - 0.012;

  // Vault soffit through the passage.
  for (let i = 0; i < N; i++) {
    kit.sheet("sandstone", ringPoint(g, r0, i, vault), ringPoint(g, r0, i + 1, vault), ringPoint(g, r1, i + 1, vault), ringPoint(g, r1, i, vault));
  }

  // Cross courses, counted as the receding bands in the Gate 4 street photograph.
  for (let band = 0; band < 4; band++) {
    const r = r0 + (r1 - r0) * (band + 0.5) / 4 - 0.0275;
    for (let i = 0; i < N; i++) {
      kit.sheet(
        "sandstone",
        ringPoint(g, r, i, vault - 0.035),
        ringPoint(g, r, i + 1, vault - 0.035),
        ringPoint(g, r + 0.055, i + 1, vault - 0.035),
        ringPoint(g, r + 0.055, i, vault - 0.035),
      );
    }
  }

  // Warm tube along the crown. The photograph shows a lit band on the vault.
  kit.bar("tube", at(g, r0 + 0.08, GATE.top - 0.08), at(g, r1 - 0.06, GATE.top - 0.08), 0.07, 0.05);

  // Inner arch and jambs. No photograph shows the concourse face, so this continues the street pattern.
  const face = r0 - 0.012;
  const trim = 0.2;
  for (let i = 0; i < N; i++) {
    const p = ringPoint(g, face, i, half);
    const q = ringPoint(g, face, i + 1, half);
    const po = ringPoint(g, face, i, half + trim);
    const qo = ringPoint(g, face, i + 1, half + trim);
    kit.sheet("sandstone", p, po, qo, q);
  }
  for (const side of [-1, 1] as const) {
    const a = across(g, side * half, face);
    const b = across(g, side * (half + trim), face);
    const lo = Math.min(a, b);
    const hi = Math.max(a, b);
    kit.sheet("sandstone", at(lo, face, concourse.y), at(hi, face, concourse.y), at(hi, face, spring), at(lo, face, spring));
  }

  // Close the corners of the rectangular concourse opening up to the round head.
  for (let i = 0; i < N; i++) {
    const t0 = (Math.PI * i) / N;
    const t1 = (Math.PI * (i + 1)) / N;
    const s0 = half * Math.cos(t0);
    const s1 = half * Math.cos(t1);
    const y0 = spring + half * Math.sin(t0);
    const y1 = spring + half * Math.sin(t1);
    const u0 = across(g, s0, r0);
    const u1 = across(g, s1, r0);
    kit.sheet("hall", at(u0, r0, y0), at(u0, r0, GATE.top), at(u1, r0, GATE.top), at(u1, r0, y1));
  }
}
