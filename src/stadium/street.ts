import { gateTunnel } from "./folsomTunnel.ts";
import { arches, GATE, HALF, pavilions, PROUD, STEP } from "./gates.ts";
import type { Hole, Kit } from "./kit.ts";
import { lit } from "../kit/lit.ts";
import { centre, chords, clear, concourse, metresPer, outward, shoulder, spotAt, upper, upperR, upperWest, upperY, type Along, type P2, type P3 } from "./plan.ts";
import { beam, WALL, wallY } from "./rim.ts";
import type { Signs } from "./screens.ts";

const lowWindow = (s: number): Hole => ({ s, y0: -6.98, y1: -5.5, w: 1.12, deep: 0.3, bars: [1, 3], sill: "precast" });
const highWindow = (s: number): Hole => ({ s, y0: -3.72, y1: -0.86, w: 1.26, deep: 0.26, bars: [1, 5], sill: "precast" });

export function streetWall(kit: Kit) {
  const { foot, ledge, cornice, top } = wallY;
  const from = upperWest + 0.05;
  const to = shoulder;
  const spans: { a: Along; b: Along; k?: number }[] = [];
  let u: Along = from;
  for (const { k, u: c } of [...pavilions, { k: 9, u: 99 }]) {
    const end = Math.min(c - HALF, to);
    if (end - u > 0.3) {
      // Whole runs have four bays. The first and last runs keep the same bay width.
      const n = Math.max(1, Math.round((end - u) / ((STEP - 2 * HALF) / 4)));
      for (let i = 0; i < n; i++) spans.push({ a: u + ((end - u) * i) / n, b: u + ((end - u) * (i + 1)) / n });
    }
    if (c + HALF > to) break;
    spans.push({ a: c - HALF, b: c + HALF, k });
    u = c + HALF;
  }
  for (const { a, b, k } of spans) {
    const [p, q] = [spotAt(a, WALL), spotAt(b, WALL)];
    const l = Math.hypot(q[0] - p[0], q[1] - p[1]);
    if (k === undefined) {
      const wide = l > 2.2;
      kit.wall("sandstone", p, q, foot, ledge, wide ? [lowWindow(l / 2)] : []);
      const { at } = kit.wall("brick", p, q, ledge, cornice, wide ? [highWindow(l / 2)] : []);
      kit.slab("precast", at, 0, l, ledge - 0.07, ledge + 0.09, 0, 0.12);
      kit.slab("precast", at, 0, l, cornice, top, 0, 0.07);
      kit.slab("precast", at, 0, l, top - 0.12, top, 0.07, 0.13);
      // Half of the concrete pier at each end of the bay.
      for (const [s0, s1] of [[0, 0.27], [l - 0.27, l]]) kit.slab("precast", at, s0, s1, ledge + 0.09, cornice, 0, 0.16);
    } else pavilion(kit, a, b, k);
    // Back of the parapet, seen from the last rows, with its flat top.
    const inner = (v: Along): P2 => spotAt(v, WALL - 0.45);
    kit.wall("precast", inner(b), inner(a), upperY(upper.south - 1), top);
    const [pi, qi] = [inner(a), inner(b)];
    const out = k === undefined ? 0.07 : PROUD;
    const [po, qo] = [spotAt(a, WALL + out), spotAt(b, WALL + out)];
    kit.quad("precast", [po[0], top, po[1]], [qo[0], top, qo[1]], [qi[0], top, qi[1]], [pi[0], top, pi[1]]);
  }
  ringBeam(kit);
  beds(kit);
}

function pavilion(kit: Kit, a: Along, b: Along, k: number) {
  const { foot, ground, top } = wallY;
  const r = WALL + PROUD;
  const [p, q] = [spotAt(a, r), spotAt(b, r)];
  const l = Math.hypot(q[0] - p[0], q[1] - p[1]);
  const gate = arches.get(k);
  const holes: Hole[] = [{ s: l / 2, y0: -3.72, y1: -0.86, w: 1.26, deep: 0.3, bars: [1, 5], sill: "precast" }];
  const door = k % 2 !== 0;
  if (gate) holes.push({ s: l / 2, y0: ground, y1: GATE.top, w: GATE.width, arch: true, deep: GATE.deep, fill: null, trim: "sandstone" });
  else if (!door) holes.push({ s: l / 2, y0: ground, y1: GATE.top, w: GATE.width, arch: true, deep: 0.45, fill: "dark", bars: [12, 3], bar: "black", trim: "sandstone" });
  const { at } = kit.wall("sandstone", p, q, foot, top + 0.22, holes);
  for (const [s, side] of [[0, a], [l, b]] as const) {
    const [i, o] = [spotAt(side, WALL - 0.05), spotAt(side, r)];
    if (s) kit.quad("sandstone", [o[0], foot, o[1]], [i[0], foot, i[1]], [i[0], top + 0.22, i[1]], [o[0], top + 0.22, o[1]]);
    else kit.quad("sandstone", [i[0], foot, i[1]], [o[0], foot, o[1]], [o[0], top + 0.22, o[1]], [i[0], top + 0.22, i[1]]);
  }
  const [pi, qi] = [spotAt(a, WALL - 0.45), spotAt(b, WALL - 0.45)];
  kit.quad("precast", at(0, top + 0.22), at(l, top + 0.22), [qi[0], top + 0.22, qi[1]], [pi[0], top + 0.22, pi[1]]);
  kit.quad("sandstone", [qi[0], top - 0.05, qi[1]], [pi[0], top - 0.05, pi[1]], [pi[0], top + 0.22, pi[1]], [qi[0], top + 0.22, qi[1]]);
  // A lamp on a bracket.
  kit.slab("black", at, l / 2 - 0.22, l / 2 + 0.22, 0.55, 0.8, 0, 0.5);
  if (gate) {
    // Round-ended black sign with the gate number, on both faces.
    const s = l / 2 + GATE.width / 2 + 0.55;
    kit.slab("black", at, s - 0.04, s + 0.04, -5.05, -3.75, 0, 0.95);
    // Iron leaves stand open against the sides of the passage.
    for (const side of [-1, 1]) {
      const x = l / 2 + side * (GATE.width / 2 - 0.09);
      for (let i = 0; i <= 8; i++) kit.bar("black", at(x, ground + 0.1, -GATE.deep - 0.1 - i * 0.14), at(x, -5.9, -GATE.deep - 0.1 - i * 0.14), 0.028, 0.028, 4, false);
      for (const y of [ground + 0.14, -7, -5.95]) kit.bar("black", at(x, y, -GATE.deep - 0.1), at(x, y, -GATE.deep - 1.24), 0.05);
    }
  } else if (door) {
    // Glazed doors in a stone porch under a flat canopy. Two of these are the ticket windows.
    const front = 1.85;
    const top0 = -4.95;
    for (const [s0, s1] of [[-0.55, -0.1], [l + 0.1, l + 0.55]]) kit.slab("sandstone", at, s0, s1, foot, top0, -0.3, front);
    kit.slab("precast", at, -0.85, l + 0.85, top0, top0 + 0.24, 0, front + 0.3);
    const out = 1.25;
    const y = ground;
    const n = 4;
    for (let i = 0; i < n; i++) {
      const [s0, s1] = [-0.1 + ((l + 0.2) * i) / n, -0.1 + ((l + 0.2) * (i + 1)) / n];
      const ticket = k === 3 || k === -3;
      const low = ticket ? y + 1.05 : y + 0.08;
      kit.quad("glass", at(s0, low, out), at(s1, low, out), at(s1, top0, out), at(s0, top0, out));
      if (ticket) {
        kit.quad("sandstone", at(s0, foot, out), at(s1, foot, out), at(s1, low, out), at(s0, low, out));
        kit.slab("steel", at, s0 + 0.05, s1 - 0.05, low - 0.06, low, out, out + 0.32);
      }
      for (const s of [s0, s1]) kit.slab("frame", at, s - 0.035, s + 0.035, low, top0, out, out + 0.07);
      kit.slab("frame", at, s0, s1, y + 2.25, y + 2.33, out, out + 0.07);
      if (!ticket) kit.slab("steel", at, (i % 2 ? s0 : s1) - 0.12 + (i % 2 ? 0.2 : 0), (i % 2 ? s0 : s1) - 0.08 + (i % 2 ? 0.2 : 0), y + 0.85, y + 1.35, out + 0.07, out + 0.13);
    }
    if (k === 3 || k === -3) {
      kit.slab("black", at, l / 2 - 1.24, l / 2 + 1.24, -5.4, -4.96, front - 0.05, front + 0.01);
    }
  }
}

/** Gate numbers and the word over the ticket windows. */
export function gateSigns(signs: Signs) {
  const tickets = signs.draw(2.4, 0.36, 256, (g, w, h) => {
    g.fillStyle = "#141518";
    g.fillRect(0, 0, w, h);
    g.fillStyle = "#cfb87c";
    g.font = `800 ${h * 0.62}px Arial, sans-serif`;
    g.textAlign = "center";
    g.fillText("TICKETS", w / 2, h * 0.73);
  });
  for (const { k, u } of pavilions) {
    const r = WALL + PROUD;
    const [p, q] = [spotAt(u - HALF, r), spotAt(u + HALF, r)];
    const l = Math.hypot(q[0] - p[0], q[1] - p[1]);
    const [dx, dz] = [(q[0] - p[0]) / l, (q[1] - p[1]) / l];
    const at = (s: number, y: number, out: number): P3 => [p[0] + dx * s - dz * out, y, p[1] + dz * s + dx * out];
    const gate = arches.get(k);
    if (gate) {
      const box = signs.draw(0.8, 1.15, 112, (g, w, h) => {
        g.fillStyle = "#111214";
        g.fillRect(0, 0, w, h);
        g.fillStyle = "#cfb87c";
        g.font = `700 ${h * 0.2}px Arial, sans-serif`;
        g.textAlign = "center";
        g.fillText("GATE", w / 2, h * 0.28);
        g.fillStyle = "#ffffff";
        g.font = `900 ${h * 0.55}px Arial, sans-serif`;
        g.fillText(gate, w / 2, h * 0.82);
      });
      const s = l / 2 + GATE.width / 2 + 0.55;
      signs.hang(box, [at(s - 0.05, -5.0, 0.1), at(s - 0.05, -5.0, 0.9), at(s - 0.05, -3.8, 0.9), at(s - 0.05, -3.8, 0.1)]);
      signs.hang(box, [at(s + 0.05, -5.0, 0.9), at(s + 0.05, -5.0, 0.1), at(s + 0.05, -3.8, 0.1), at(s + 0.05, -3.8, 0.9)]);
    } else if (Math.abs(k) === 3) {
      const o = 1.87;
      signs.hang(tickets, [at(l / 2 - 1.2, -5.36, o), at(l / 2 + 1.2, -5.36, o), at(l / 2 + 1.2, -5, o), at(l / 2 - 1.2, -5, o)]);
    }
  }
}

/** Posts of the south board. The game's walls already stop the walker here. */
export const struts = [-13.3, -5.7, 5.7, 13.3].map((s) => ({ x: 336.04 + s, z: centre.z + Math.sqrt(79.65 ** 2 - (336.04 + s - centre.x) ** 2) }));

function ringBeam(kit: Kit) {
  const { y0, y1, r0, r1 } = beam;
  for (const [a, b] of [[upperWest + 0.4, -13.2], [13.2, shoulder - 0.4]]) {
    const us = chords(a, b, 3.4);
    for (let i = 1; i < us.length; i++) {
      const [p, q, pi, qi] = [spotAt(us[i - 1], r1), spotAt(us[i], r1), spotAt(us[i - 1], r0), spotAt(us[i], r0)];
      kit.wall("black", p, q, y0, y1);
      kit.wall("black", qi, pi, y0, y1);
      kit.quad("black", [p[0], y1, p[1]], [q[0], y1, q[1]], [qi[0], y1, qi[1]], [pi[0], y1, pi[1]]);
      kit.quad("black", [pi[0], y0, pi[1]], [qi[0], y0, qi[1]], [q[0], y0, q[1]], [p[0], y0, p[1]]);
      // Seam between the cladding sheets.
      const { at } = { at: (o: number, y: number): P3 => [q[0] + outward(us[i])[0] * o, y, q[1] + outward(us[i])[1] * o] };
      if (i < us.length - 1) kit.bar("frame", at(0.005, y0 + 0.02), at(0.005, y1 - 0.02), 0.03, 0.03, 4, false);
    }
    for (const u of [a, b]) {
      const [p, q] = [spotAt(u, r0), spotAt(u, r1)];
      kit.sheet("black", [p[0], y0, p[1]], [q[0], y0, q[1]], [q[0], y1, q[1]], [p[0], y1, p[1]]);
    }
    // Posts hang down the face of the wall, held off it by brackets. Every other one carries a street light.
    let k = 0;
    for (let u = Math.ceil((a + 1) / 4.53) * 4.53; u < b - 1; u += 4.53, k++) {
      const lamp = k % 2 === 0;
      const at = (r: number, y: number): P3 => {
        const [x, z] = spotAt(u, r);
        return [x, y, z];
      };
      kit.bar("black", at(78.42, -2.6), at(78.42, lamp ? 5.5 : y1 + 0.1), 0.2);
      for (const y of [-2.2, -0.5]) kit.bar("black", at(77.5, y), at(78.5, y), 0.22, 0.26);
      kit.bar("black", at(77.9, y0 + 0.25), at(78.5, y0 + 0.25), 0.16);
      if (lamp) {
        kit.bar("black", at(78.4, 5.45), at(79.35, 5.6), 0.09);
        kit.bar("black", at(79.1, 5.6), at(79.75, 5.72), 0.34, 0.14);
        kit.bar("black", at(78.4, 5.45), at(77.3, 5.6), 0.09);
        kit.bar("lamp", at(77.35, 5.55), at(76.9, 5.45), 0.5, 0.36);
        const [x, y, z] = at(77.1, 5.3);
        if (!kit.far) lit.lamps.push({ x, y, z, style: "gooseneck" });
      }
    }
  }
}

/** Planting beds along the foot of the wall, with a stone kerb, and the paved aprons at the gates between them. */
export const bedRings: P2[][] = [];
for (let k = -5; k < 5; k++) {
  const [a, b] = [Math.max(k * STEP + 2.9, upperWest + 0.6), Math.min((k + 1) * STEP - 2.9, shoulder - 2)];
  if (b - a < 2) continue;
  // The survey edge runs 2 to 3 m out from the wall on the east and close to it on the west.
  // Under the board the beds reach out to its posts on both sides of the way to gate 4.
  const deep = k === -1 || k === 0 ? 80.3 : k < -1 ? 80.1 : 80.9;
  const us = chords(a, b, 4);
  bedRings.push([...us.map((u) => spotAt(u, deep)), ...us.slice().reverse().map((u) => spotAt(u, WALL - 0.1))]);
}
function beds(kit: Kit) {
  const g = wallY.ground;
  for (const ring of bedRings) {
    const n = ring.length / 2;
    kit.plate("mulch", ring, g + 0.12);
    for (let i = 1; i < n; i++) {
      const [p, q] = [ring[i - 1], ring[i]];
      const { at, l } = kit.wall("precast", p, q, g - 0.5, g + 0.2);
      kit.slab("precast", at, 0, l, g - 0.5, g + 0.2, -0.16, 0, true);
    }
    for (const [i, j] of [[0, 2 * n - 1], [n - 1, n]]) {
      const [p, q] = [ring[i], ring[j]];
      kit.bar("precast", [p[0], g + 0.05, p[1]], [q[0], g + 0.05, q[1]], 0.16, 0.3);
    }
  }
}

/** Concrete aprons, and paving out to the fence. `ground` keeps them on the slope of the street. */
export function aprons(kit: Kit, ground: (x: number, z: number) => number) {
  for (let i = 0; i < 34; i++) {
    const [a, b] = [-78 + i * 4, -78 + (i + 1) * 4].map((u) => Math.min(u, shoulder - 0.5));
    if (b - a < 0.5) continue;
    const mat = a > 20 && a < 58 ? "asphalt" : "plaza";
    const rs = [WALL - 0.2, 81, 84.5];
    for (let j = 1; j < rs.length; j++) {
      const p = (u: Along, r: number): P3 => {
        const [x, z] = spotAt(u, r);
        return [x, Math.max(wallY.ground, Math.min(-7.3, ground(x, z))) + (r > 84 ? -0.05 : 0.02), z];
      };
      kit.quad(mat, p(a, rs[j]), p(b, rs[j]), p(b, rs[j - 1]), p(a, rs[j - 1]));
    }
  }
  for (const { u } of pavilions) {
    const p = (v: Along, r: number): P3 => {
      const [x, z] = spotAt(v, r);
      return [x, wallY.ground + 0.045, z];
    };
    kit.quad("paving", p(u - 2.8, 82.5), p(u + 2.8, 82.5), p(u + 1.9, WALL), p(u - 1.9, WALL));
  }
}

/** A pair of tube lights hung across one bay of a concourse. How they hang is a guess. */
export function tubes(kit: Kit, at: (u: Along, r: number, h: number) => P3, u: Along, soffit: (r: number) => number) {
  for (const r of [67.4, 72.6]) {
    const h = soffit(r) - 0.55;
    const wide = 1.2 / metresPer(u, r);
    kit.bar("frame", at(u - wide, r, h + 0.07), at(u + wide, r, h + 0.07), 0.22, 0.06);
    kit.bar("tube", at(u - wide, r, h), at(u + wide, r, h), 0.14, 0.07);
    for (const s of [-0.8, 0.8]) kit.bar("frame", at(u + s * wide, r, h + 0.1), at(u + s * wide, r, soffit(r)), 0.03);
  }
}

/** Walls, floor and raking soffit of the concourse under the upper tier. */
export function underTier(kit: Kit) {
  const { y } = concourse;
  const inner = WALL - 0.62;
  const front = upperR(4);
  const soffit = (r: number) => upper.foot + ((r - upper.start) * upper.rise) / upper.tread - 0.42;
  const us = chords(upperWest, shoulder, 3.4);
  const gates = [...arches.keys()].map((k) => k * STEP);
  // Level floor up to the street wall, left open where the gates slope up to it.
  const slope = inner - 2.2;
  const at = (u: Along, r: number, h: number): P3 => {
    const [x, z] = spotAt(u, r);
    return [x, h, z];
  };
  for (let i = 1; i < us.length; i++) {
    const [a, b] = [us[i - 1], us[i]];
    kit.quad("hallfloor", at(a, slope, y), at(b, slope, y), at(b, front - 0.4, y), at(a, front - 0.4, y));
    // Seen from below.
    const last = upperR(upper.south);
    kit.quad("halltop", at(a, front, soffit(front)), at(b, front, soffit(front)), at(b, last, soffit(last)), at(a, last, soffit(last)));
    kit.quad("halltop", at(a, last, soffit(last)), at(b, last, soffit(last)), at(b, inner, soffit(last)), at(a, inner, soffit(last)));
  }
  for (const [a, b] of clear(upperWest, shoulder, inner, gates, GATE.width / 2)) {
    const run = chords(a, b, 3.4);
    for (let i = 1; i < run.length; i++) kit.quad("hallfloor", at(run[i - 1], WALL, y), at(run[i], WALL, y), at(run[i], slope - 0.06, y - 0.003), at(run[i - 1], slope - 0.06, y - 0.003));
  }
  // Raking beams and columns at every second row of windows.
  for (let u = upperWest + 3.2; u < shoulder - 1; u += 6.8) {
    if ([-26.5, 0, 26.5, -52.8, 52.8, -76.5].some((p) => Math.abs(p - u) < 1.6)) continue;
    const [r0, r1] = [front - 0.3, inner];
    kit.bar("halltop", at(u, r0, soffit(r0) - 0.3), at(u, r1, soffit(r1 - 0.6) - 0.3), 0.5, 0.75);
    for (const r of [68.2, 74.6]) kit.bar("halltop", at(u, r, y), at(u, r, soffit(r) - 0.4), 0.55);
    if (u + 3.4 < shoulder - 1) tubes(kit, (v, r, h) => at(v, r, h), u + 3.4, soffit);
  }
  // Inside face of the street wall, open at the gates, and the wall behind the first rows, open at the portals.
  const wallRun = (r: number, gaps: number[], half: number, top: (r: number) => number, away: boolean) => {
    const run = (a: Along, b: Along) => {
      const list = chords(a, b, 3.4);
      for (let i = 1; i < list.length; i++) {
        const [p, q] = [spotAt(list[i - 1], r), spotAt(list[i], r)];
        if (away) kit.wall("hall", p, q, y - 0.05, top(r));
        else kit.wall("hall", q, p, y - 0.05, top(r));
        // A hidden sheet inside the wall. The wall itself is too close to its base course to keep the sun off it.
        const [h, k] = [spotAt(list[i - 1], r + (away ? -0.24 : 0.3)), spotAt(list[i], r + (away ? -0.24 : 0.3))];
        if (away) kit.wall("hall", h, k, y - 0.05, y + 0.8);
        else kit.wall("hall", k, h, y - 0.05, y + 0.8);
        // A base course covers the joint with the floor.
        const s = r + (away ? 0.07 : -0.07);
        const c = [at(list[i - 1], s, y - 0.02), at(list[i], s, y - 0.02), at(list[i], s, y + 0.16), at(list[i - 1], s, y + 0.16)] as const;
        kit.sheet("hallfloor", c[0], c[1], c[2], c[3]);
        kit.sheet("hallfloor", c[3], c[2], at(list[i], r, y + 0.16), at(list[i - 1], r, y + 0.16));
      }
    };
    let u: Along = upperWest;
    const w = (half * 180) / Math.PI / r;
    for (const g of gaps) {
      run(u, g - w);
      const [p, q] = [spotAt(g - w, r), spotAt(g + w, r)];
      const head = away ? -5.05 : GATE.top;
      if (away) kit.wall("hall", p, q, head, top(r));
      else kit.wall("hall", q, p, head, top(r));
      u = g + w;
    }
    run(u, shoulder);
  };
  wallRun(inner, gates, GATE.width / 2, (r) => soffit(r) + 0.1, false);
  wallRun(front + 0.34, [-76.5, -52.8, -26.5, 0, 26.5, 52.8], 1.25, (r) => soffit(r) + 0.1, true);
  kit.sheet("hall", at(upperWest + 0.04, front, y - 0.05), at(upperWest + 0.04, inner, y - 0.05), at(upperWest + 0.04, inner, soffit(inner)), at(upperWest + 0.04, front, soffit(front)));
  kit.bar("hall", at(upperWest + 0.1, front + 0.4, y - 0.05), at(upperWest + 0.1, front + 0.4, soffit(front + 0.4)), 0.3);
  for (const g of gates) {
    // Sides and vaulted head of the passage behind each arch.
    const w = (GATE.width / 2 / inner) * (180 / Math.PI);
    for (const s of [-1, 1]) {
      const c = [at(g + s * w, inner, wallY.ground - 0.2), at(g + s * w, WALL, wallY.ground - 0.2), at(g + s * w, WALL, GATE.top), at(g + s * w, inner, GATE.top)] as const;
      kit.sheet("sandstone", c[0], c[1], c[2], c[3]);
    }
    gateTunnel(kit, g);
    kit.quad("paving", at(g - w, WALL + 0.6, wallY.ground + 0.05), at(g + w, WALL + 0.6, wallY.ground + 0.05), at(g + w, slope - 0.06, y - 0.003), at(g - w, slope - 0.06, y - 0.003));
    for (const s of [-1, 1]) kit.sheet("hallfloor", at(g + s * w, slope, y), at(g + s * w, slope, y - 0.05), at(g + s * w, WALL + 0.6, wallY.ground), at(g + s * w, WALL, y));
  }
  concessions(kit, at, y);
}

/** Counters along the street side of the concourse, with a shutter, a board and a light over each. A plain guess: no photo shows them. */
function concessions(kit: Kit, at: (u: Along, r: number, h: number) => P3, y: number) {
  for (const c of [-65, -40.8, -13.6, 13.6, 40.8]) {
    const w = 4.2;
    const r = WALL - 0.64;
    const box = (mat: string, a: number, b: number, r0: number, r1: number, y0: number, y1: number) => {
      const p = [at(a, r0, 0), at(b, r0, 0), at(b, r1, 0), at(a, r1, 0)];
      kit.plate(mat, p.map(([x, , z]): P2 => [x, z]), y1, y0, mat, [], true);
    };
    box("hallgold", c - w, c + w, r - 2.6, r - 2.45, y, y + 1.05);
    box("steel", c - w - 0.1, c + w + 0.1, r - 2.85, r - 2.2, y + 1.05, y + 1.1);
    box("black", c - w, c + w, r - 2.6, r - 2.35, y + 2.5, y + 3.3);
    for (const s of [-w, 0, w]) box("hallgold", c + s - 0.12, c + s + 0.12, r - 2.62, r, y, y + 3.3);
    box("steel", c - w + 0.4, c + w - 0.4, r - 0.75, r - 0.02, y, y + 0.95);
    box("tube", c - w + 0.5, c + w - 0.5, r - 1.6, r - 1.45, y + 3.2, y + 3.26);
  }
}
