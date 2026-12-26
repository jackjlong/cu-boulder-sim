import { strideAt } from "../people/gait.ts";
import { dice } from "../people/dice.ts";
import { wearing } from "../people/figure.ts";
import { concourse, crossWalk, spot, spotAt, type P2 } from "../stadium/plan.ts";
import { WALL, wallY } from "../stadium/rim.ts";
import { ramps } from "../stadium/field.ts";
import { rampAt } from "../stadium/grade.ts";
import { fanLook } from "./crowd.ts";
import type { Member } from "./company.ts";
import { paces, type Move, type Pace } from "./moves.ts";

// Fans on foot: on the walks outside, through the gates, along the concourse and the walk between the tiers, and in line at the
// stands. Everyone on one path keeps one pace, so nobody walks into the back of the next.

type Elevation = (x: number, z: number) => number;
const centreX = 336.3, centreZ = -45;

/** Floor under someone near the south wall: the concourse, the slope through a gate, or the street. */
export function footing(ground: Elevation): Elevation {
  return (x, z) => {
    const r = Math.hypot(x - centreX, z - centreZ), street = r < 84.4 ? Math.max(wallY.ground, Math.min(-7.3, ground(x, z))) + 0.045 : ground(x, z) + 0.01;
    if (z < centreZ || r > WALL + 0.6) return rampAt(x, z) ?? street;
    // The paving that src/stadium/street.ts draws from the concourse to the street.
    if (r > WALL - 2.88) return concourse.y + (wallY.ground + 0.05 - concourse.y) * ((r - WALL + 2.88) / 3.48);
    return r < 63 ? crossWalk.y : concourse.y;
  };
}

type Path = { points: P2[]; length: number[]; total: number; y: number[] };
/** A closed walk through some points, with its corners rounded and heights noted along it. */
function closed(points: P2[], floor: Elevation): Path {
  const soft: P2[] = [];
  points.forEach((p, i) => {
    const a = points[(i + points.length - 1) % points.length], b = points[(i + 1) % points.length];
    const cut = (q: P2, most: number): P2 => { const l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1, k = Math.min(0.5, most / l); return [p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k]; };
    const [m, n] = [cut(a, 0.9), cut(b, 0.9)];
    for (const t of [0, 0.33, 0.67, 1]) soft.push([(1 - t) ** 2 * m[0] + 2 * t * (1 - t) * p[0] + t * t * n[0], (1 - t) ** 2 * m[1] + 2 * t * (1 - t) * p[1] + t * t * n[1]]);
  });
  const fine: P2[] = [];
  soft.forEach((p, i) => { const q = soft[(i + 1) % soft.length], n = Math.max(1, Math.ceil(Math.hypot(q[0] - p[0], q[1] - p[1]) / 1.2)); for (let k = 0; k < n; k++) fine.push([p[0] + ((q[0] - p[0]) * k) / n, p[1] + ((q[1] - p[1]) * k) / n]); });
  const length = [0];
  for (let i = 1; i <= fine.length; i++) { const [a, b] = [fine[i - 1], fine[i % fine.length]]; length.push(length[i - 1] + Math.hypot(b[0] - a[0], b[1] - a[1])); }
  return { points: fine, length, total: length.at(-1)!, y: fine.map(([x, z]) => floor(x, z)) };
}
function along({ points, length, total, y }: Path, s: number) {
  const at = ((s % total) + total) % total;
  let lo = 0, hi = points.length;
  while (hi - lo > 1) { const m = (lo + hi) >> 1; if (length[m] <= at) lo = m; else hi = m; }
  const next = (lo + 1) % points.length, k = (at - length[lo]) / (length[lo + 1] - length[lo] || 1), [a, b] = [points[lo], points[next]];
  return { x: a[0] + (b[0] - a[0]) * k, z: a[1] + (b[1] - a[1]) * k, y: y[lo] + (y[next] - y[lo]) * k, yaw: Math.atan2(a[0] - b[0], a[1] - b[1]) };
}

export function arrivals(ground: Elevation, player: { x: number; z: number }): Member[] {
  const members: Member[] = [], floor = footing(ground), d = dice(4242);
  let seed = 60000;
  const fan = (bag = false) => { const section = d() < 0.07 ? 101 : 109, look = fanLook(seed++, section, false); if (bag && d() < 0.12) look.wears |= wearing("pack"); return look; };

  const stroll = (path: Path, count: number, pace: Pace, far = 95) => {
    const v = paces[pace], gap = path.total / count;
    for (let i = 0; i < count; i++) {
      const look = fan(true), stride = strideAt(v) * look.tall, start = i * gap + (d() - 0.5) * Math.max(0, gap - 1.3), aside = (d() - 0.5) * 0.5;
      let turned: number | undefined, dodge = 0;
      members.push({
        x: 0, y: 0, z: 0, yaw: 0, move: pace, phase: d(), look, far,
        step(me, seconds, dt) {
          const s = start + seconds * v, at = along(path, s);
          // Turn over a few steps, not at once.
          const want = Math.atan2(Math.sin(at.yaw - (turned ?? at.yaw)), Math.cos(at.yaw - (turned ?? at.yaw)));
          turned = (turned ?? at.yaw) + want * (1 - Math.exp(-dt * 7));
          const c = Math.cos(turned), sn = Math.sin(turned);
          // Step aside for the player and for anyone in the way.
          let push = 0;
          const avoid = (x: number, z: number, room: number) => {
            const px = x - at.x, pz = z - at.z;
            if (Math.abs(px) > 2 || Math.abs(pz) > 2) return;
            const side = px * c - pz * sn, ahead = -px * sn - pz * c;
            if (ahead < -0.5 || ahead > 1.9 || Math.abs(side) > room) return;
            const need = (room - Math.abs(side - (aside + dodge) * 0.5)) * Math.min(1, (2 - ahead) / 0.9);
            push += side > aside + dodge * 0.4 ? -need : need;
          };
          avoid(player.x, player.z, 0.95);
          for (const o of members) if (o !== me && Math.abs(o.y - at.y) < 1) avoid(o.x, o.z, 0.72);
          dodge += (Math.max(-0.75, Math.min(0.75, push)) - dodge) * (1 - Math.exp(-dt * 4));
          const off = aside + dodge;
          me.x = at.x + c * off; me.z = at.z - sn * off; me.y = at.y; me.yaw = turned;
          return me.phase + s / stride;
        },
      });
    }
  };
  const ring = (from: number, to: number, r: number, step = 4): P2[] => { const n = Math.ceil(Math.abs(to - from) / step); return Array.from({ length: n + 1 }, (_, i) => spotAt(from + ((to - from) * i) / n, r)); };
  const rows = (from: number, to: number, r: number, step = 4): P2[] => { const n = Math.ceil(Math.abs(to - from) / step); return Array.from({ length: n + 1 }, (_, i) => spot(from + ((to - from) * i) / n, r)); };

  // Round the concourse, one way near the stands and the other way near the seats.
  stroll(closed([...ring(-72, 54, 71.2), ...ring(54, -72, 69.35)], () => concourse.y), 58, "stroll");
  // The walk between the tiers.
  stroll(closed([...rows(-84, 150, 60.35), ...rows(150, -84, 59.2)], () => crossWalk.y), 46, "stroll");
  // From the street through each gate, a turn in the concourse, and out again.
  for (const [gate, side] of [[0, 1], [27.2, 1], [-27.2, -1]] as const) {
    const w = 0.55 * (180 / Math.PI) / WALL, out = ring(gate, gate + side * 24, 87.8, 5);
    stroll(closed([...out.slice().reverse().map(([x, z]): P2 => [x, z + 1.6]), spotAt(gate - w, 83), spotAt(gate - w, 74.6), spotAt(gate - side * 6, 71.4), spotAt(gate - side * 6, 69.2), spotAt(gate + side * 4, 69), spotAt(gate + w, 74.6), spotAt(gate + w, 83), ...out], floor), 20, "walk");
  }
  // Along the street south of the stadium, and past the south-west corner.
  stroll(closed([[288, 41], [312, 47], [336, 49], [366, 46], [366, 48], [336, 51.2], [312, 49.2], [288, 43]], floor), 20, "walk");
  // Down the west ramp beside Dal Ward to the field's edge and back.
  const west = ramps.west.rows;
  stroll(closed([[west[8].x0 + 2.2, west[8].z], [west[5].x0 + 2.4, west[5].z], [west[3].x0 + 2.8, west[3].z], [west[3].x0 + 4.4, west[3].z], [west[5].x0 + 4, west[5].z], [west[8].x0 + 3.7, west[8].z]], floor), 7, "stroll");

  // People who stand and talk, in rings of two to five.
  const group = (x: number, z: number, size: number, y = floor(x, z)) => {
    const r = 0.4 + size * 0.08, turn = d() * 6;
    for (let i = 0; i < size; i++) {
      const a = turn + (i / size) * Math.PI * 2 + (d() - 0.5) * 0.35, px = x + Math.sin(a) * r, pz = z + Math.cos(a) * r;
      const move = (["talk0", "stand0", "talk1", "stand1", "watch0", "phone", "talk0", "clap"] as Move[])[Math.floor(d() * 8)], look = fan();
      if (move === "phone") look.wears |= wearing("phone");
      members.push({ x: px, z: pz, y: y < -7 && Math.abs(y - concourse.y) < 0.001 ? y : floor(px, pz), yaw: a + (d() - 0.5) * 0.4, move, phase: d(), look, far: 105 });
    }
  };
  for (const [u, r, n] of [[6, 84.3, 4], [-7.5, 84.4, 3], [12, 91.6, 5], [-14, 91.4, 4], [20, 84.3, 3], [-20, 84.2, 5], [35, 84.4, 3], [-36, 84.4, 4], [-4, 100, 3], [5, 101, 4], [-44, 84.4, 3]] as const) group(...spotAt(u, r), n);
  for (const [u, n] of [[9.4, 3], [-20.4, 3], [20.6, 4], [-34, 4], [34, 3], [-47.6, 3], [-61, 2], [47.6, 3]] as const) group(...spotAt(u, 66.75), n, concourse.y);

  // Lines at the food stands, and the people behind the counters.
  for (const c of [-65, -40.8, -13.6, 13.6, 40.8]) {
    const [ox, oz] = [Math.sin((c * Math.PI) / 180), Math.cos((c * Math.PI) / 180)], out = Math.atan2(-ox, -oz);
    for (const s of [-1.9, 1.9]) {
      const u = c + (s * 180) / Math.PI / 73, n = 2;
      const [vx, vz] = spotAt(u, WALL - 2.55), helper = fan();
      helper.top = 0x17181a; helper.pattern = 0;
      members.push({ x: vx, z: vz, y: concourse.y, yaw: out + Math.PI, move: d() < 0.5 ? "talk1" : "stand0", phase: d(), look: helper, far: 70 });
      for (let i = 0; i < n; i++) { const [x, z] = spotAt(u + (d() - 0.5) * 0.15, WALL - 3.95 - i * 0.82); members.push({ x, z, y: concourse.y, yaw: out + (d() - 0.5) * 0.3, move: (["stand0", "stand1", "talk1", "phone"] as Move[])[Math.floor(d() * 4)], phase: d(), look: fan(), far: 80 }); }
    }
  }
  // Ushers at the gates and at the heads of the aisles.
  for (const gate of [0, 27.2, -27.2]) for (const s of [-1, 1]) {
    const [x, z] = spotAt(gate + (s * 2.2 * 180) / Math.PI / 80, 80.4), look = fan();
    look.top = 0xc7a13a; look.pattern = 0; look.trim = 0x17181a; look.wears = wearing("cap", "neat", "jacket", "collar", "jeans"); look.build = "m";
    members.push({ x, z, y: floor(x, z), yaw: Math.atan2(centreX - x, centreZ - z) + s * 0.5, move: s > 0 ? "watch0" : "stand1", phase: d(), look, far: 95 });
  }
  return members;
}
