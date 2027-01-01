import { vertexNormals } from "./normals.ts";
import { hillHome, type HillFinish } from "./hillHomes.ts";
import { entranceFront } from "./districtFronts.ts";
import { districtParts } from "./ground/boulderRoads.ts";
import { claims } from "./sites.ts";
import { sites, works, eastRails } from "./districts.ts";
import {
  BufferGeometry,
  Color,
  DoubleSide,
  Float32BufferAttribute,
  Mesh,
  Uint8BufferAttribute,
  ShapeUtils,
  Vector2,
} from "three";
import { palette } from "./look.ts";
import {
  Fn,
  attribute,
  color,
  diffuseColor,
  float,
  floor,
  fract,
  fwidth,
  max,
  mix,
  normalWorldGeometry,
  positionWorld,
  smoothstep,
  step,
  vec3,
} from "three/tsl";
import type { V3 } from "./surfaces/frame.ts";
import { night, sandstone, SurfaceMaterial, tile, type Nodes } from "./surfaces/index.ts";
import { plainNodes, REAL } from "./surfaces/plain.ts";
import perimeter from "../data/processed/boulder/main-campus/core/perimeter.json" with { type: "json" };

// Negative IDs denote inferred door links or the two sidewalks of
// Wardenburg Drive. Way 477227318 has sidewalk=both. Offset its line to
// connect five residence walks and meet the mapped walks at both ends.
export const perimeterRoads = [...perimeter.roads, ...perimeter.walks].flatMap(districtParts);
export const franklinField = perimeter.field;

// Campus districts and surrounding city blocks share one draw. Use
// mapped outlines and a single vertex-colored batch. Heights estimated.
type RoofRing = number[][];
function roofArea(ring: RoofRing) {
  let area = 0;
  for (let i = 0; i < ring.length; i++) {
    const [x, z] = ring[i],
      [xx, zz] = ring[(i + 1) % ring.length];
    area += x * zz - xx * z;
  }
  return area / 2;
}
function cleanRoofRing(ring: RoofRing) {
  const out: RoofRing = [];
  for (const [x, z] of ring) {
    const last = out[out.length - 1];
    if (!last || Math.hypot(last[0] - x, last[1] - z) > 0.08) out.push([x, z]);
  }
  if (out.length > 2 && Math.hypot(out[0][0] - out[out.length - 1][0], out[0][1] - out[out.length - 1][1]) < 0.08)
    out.pop();
  return out;
}
function simplifyRoofRing(ring: RoofRing, maxDepth: number, maxSpan: number) {
  const pts = cleanRoofRing(ring);
  for (let n = 0; n < 120 && pts.length > 4; n++) {
    let drop = -1,
      best = Infinity;
    for (let i = 0; i < pts.length; i++) {
      const prev = pts[(i + pts.length - 1) % pts.length],
        cur = pts[i],
        next = pts[(i + 1) % pts.length];
      const ab = Math.hypot(cur[0] - prev[0], cur[1] - prev[1]),
        bc = Math.hypot(next[0] - cur[0], next[1] - cur[1]),
        ac = Math.hypot(next[0] - prev[0], next[1] - prev[1]) || 1e-9;
      const depth = Math.abs((cur[0] - prev[0]) * (next[1] - prev[1]) - (cur[1] - prev[1]) * (next[0] - prev[0])) / ac;
      if (ab < 0.55 || depth < 0.28) {
        drop = i;
        break;
      }
      if (depth <= maxDepth && Math.max(ab, bc) <= maxSpan && ac <= maxSpan + 4 && depth < best) {
        best = depth;
        drop = i;
      }
    }
    if (drop < 0) break;
    pts.splice(drop, 1);
  }
  return pts;
}
function offsetRoofRing(ring: RoofRing, dist: number) {
  const area = roofArea(ring);
  return ring.map((cur, i) => {
    const prev = ring[(i + ring.length - 1) % ring.length],
      next = ring[(i + 1) % ring.length];
    const inward = (a: number[], b: number[]) => {
      const dx = b[0] - a[0],
        dz = b[1] - a[1],
        length = Math.hypot(dx, dz) || 1;
      return area > 0 ? ([-dz / length, dx / length] as const) : ([dz / length, -dx / length] as const);
    };
    const n1 = inward(prev, cur),
      n2 = inward(cur, next);
    let bx = n1[0] + n2[0],
      bz = n1[1] + n2[1];
    const span = Math.hypot(bx, bz);
    if (span < 1e-6) {
      bx = n2[0];
      bz = n2[1];
    } else {
      bx /= span;
      bz /= span;
    }
    const miter = Math.min(dist / Math.max(0.25, n2[0] * bx + n2[1] * bz), dist * 2.4);
    return [cur[0] + bx * miter, cur[1] + bz * miter];
  });
}
function roofPointIn(x: number, z: number, ring: RoofRing) {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, zi] = ring[i],
      [xj, zj] = ring[j];
    if (zi > z !== zj > z && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) inside = !inside;
  }
  return inside;
}
function roofSelfIntersects(ring: RoofRing) {
  const orient = (p: number[], q: number[], r: number[]) => (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]);
  for (let i = 0; i < ring.length; i++) {
    const a = ring[i],
      b = ring[(i + 1) % ring.length];
    for (let j = i + 1; j < ring.length; j++) {
      if ((i + 1) % ring.length === j || (j + 1) % ring.length === i) continue;
      const c = ring[j],
        d = ring[(j + 1) % ring.length];
      const o1 = orient(a, b, c),
        o2 = orient(a, b, d),
        o3 = orient(c, d, a),
        o4 = orient(c, d, b);
      if (o1 * o2 < 0 && o3 * o4 < 0) return true;
    }
  }
  return false;
}
function roofCapFits(ring: RoofRing, cap: RoofRing) {
  if (Math.abs(roofArea(cap)) < 6 || roofArea(cap) * roofArea(ring) <= 0 || roofSelfIntersects(cap)) return false;
  return cap.every(([x, z]) => roofPointIn(x, z, ring));
}
// Long Main Campus halls keep OSM jogs in the walls. Pitch only when an
// inward offset, or a notch-filled copy of that ring, stays inside.
function pitchedCampusRoof(ring: RoofRing, distance: number) {
  const cleaned = cleanRoofRing(ring);
  if (cleaned.length < 3) return null;
  const prefer = Math.min(4.6, Math.max(1.7, distance * 0.15));
  const candidates: RoofRing[] = [ring, cleaned];
  for (const [depth, span] of [
    [2.4, 7],
    [3.5, 10],
    [5, 14],
    [7, 18],
  ] as const)
    candidates.push(simplifyRoofRing(cleaned, depth, span));
  for (const roof of candidates) {
    for (const dist of [prefer, prefer * 0.75, 2.4, 1.8, 1.4]) {
      const cap = offsetRoofRing(roof, dist);
      if (roofCapFits(roof, cap) && roofCapFits(cleaned, cap))
        return { ring: roof, cap, rise: Math.min(4.4, Math.max(1.15, dist * 0.92)), separate: roof.length !== ring.length };
    }
  }
  return null;
}
function ringSpanArea(ring: RoofRing) {
  return Math.abs(roofArea(ring));
}
const SERVICE = new Set([359421635, 46938870, 46938873, 949127181, 216703114]);
function campusFloors(id: number, name: string, levels: number, area: number) {
  if (id === 301963744) return 4;
  if (id === 46938905) return 3;
  if (id === 206682696) return 2;
  if (!name && area < 90) return 1;
  return levels;
}

export function eastSkyline(ground: (x: number, z: number) => number) {
  // Buildings with their own site. The generic pass must not draw them too.
  const modeled = claims();
  const positions: number[] = [],
    colors: number[] = [];
  const tint = new Color();
  const pane: number[] = [];
  const indices: number[] = [],
    ends: number[] = [];
  type Point = [number, number, number];
  function face(color: number, a: Point, b: Point, c: Point, d?: Point, finish?: HillFinish | number) {
    tint.setHex(color);
    const i = positions.length / 3;
    indices.push(i, i + 1, i + 2);
    if (d) indices.push(i, i + 2, i + 3);
    // Corner UV, glazing type and finish share four bytes. Only legacy
    // district faces infer glass from their color. Blue paint is opaque. A number
    // is a row of so many windows in a wall of this color.
    const row = typeof finish === "number";
    const glazing = finish === "pair" ? 255 : finish === "sash" ? 170 :
      row || !finish && d && tint.b > tint.r && tint.b > tint.g ? 85 : 0;
    const paint = row ? finish : !finish ? 0 : finish === "boards" ? 170 : finish === "brick" ? 255 : 85;
    pane.push(0, 0, glazing, paint, 255, 0, glazing, paint, 255, 255, glazing, paint);
    if (d) pane.push(0, 255, glazing, paint);
    for (const p of d ? [a, b, c, d] : [a, b, c]) {
      positions.push(p[0], p[1], p[2]);
      colors.push(tint.r, tint.g, tint.b);
    }
  }

  for (const site of sites) {
    const { id, ring, levels, district, entrances, name } = site;
    if (modeled.has(id)) continue;
    if ("height" in site) {
      hillHome(site, ground, face);
      ends.push(indices.length);
      continue;
    }
    const mainCampus = district === 46226108;
    const dorm = /Hall|Stearns|Darley|Court/.test(name);
    const lab =
      !mainCampus &&
      /Aerospace Engineering|Sustainability|Biotec|Space Science|Learning Laboratory/.test(name);
    const highRise = levels >= 6;
    const chap = id === 1436763895;
    const xs = ring.map((p) => p[0]),
      zs = ring.map((p) => p[1]);
    const grades = ring.map(([x, z]) => ground(x, z));
    const min = Math.min(...grades);
    const max = Math.max(...grades);
    const area = ringSpanArea(ring);
    const bottom = min - 3;
    // The Hillside houses face uphill toward campus. Keep their first
    // windows just above street grade even where the rear falls 8 m.
    const midpoint = (min + max) / 2;
    // Tie bespoke roofs to the same threshold as their facade. Averaging
    // uphill and downhill grades can open a gap under the roofline.
    let grade = ring[0][1] < -259 ? Math.max(midpoint, max - 1.15) : midpoint;
    if (id === 99613171) grade = ground(2397.76, -88.21);
    if (id === 734712836) grade = ground(2315.63, -122.42);
    const east = ring[0][0] > 560;
    const observatory = id === 46938893;
    const autopark = id === 46938871;
    const practice = id === 206682696;
    const education = id === 46938905;
    const slhs = id === 46938894;
    const energy = id === 301963744;
    const police = id === 46938870;
    const ehs = id === 46938873;
    const athens = /Athens Court/.test(name);
    const facultyCourt = /Faculty Staff Court/.test(name);
    const marine = /Marine Court/.test(name);
    const housingCourt = athens || facultyCourt || marine;
    const service = SERVICE.has(id);
    // Low buildings at Research Park. The map gives no floors for them.
    const greenhouse = id === 177434080, hut = name === "GONG";
    const shedlet = hut || (mainCampus && !name && area < 90);
    const floors = greenhouse || hut ? 1 : mainCampus ? campusFloors(id, name, levels, area) : levels;
    const story = practice
      ? 6.4
      : autopark
        ? 3.05
        : energy
          ? 4.55
          : housingCourt
            ? 2.88
            : observatory
              ? 3.4
              : education
                ? 3.42
                : slhs
                  ? 3.22
                  : chap
                    ? 4.05
                    : ehs
                      ? 3.55
                      : police
                        ? 3.35
                        : shedlet || greenhouse
                          ? 2.7
                          : lab
                            ? 4.4
                            : dorm
                              ? 3.15
                              : east
                                ? 3.8
                                : 3.28;
    const stage = id === 878376684;
    const seec = id === 99613171;
    const eave = seec
      ? grade + 10.5
      : stage
        ? max + 0.6
        : observatory
          ? grade + 4.55
          : practice
            ? grade + 15.6
            : autopark
              ? grade + 15.6
              : energy
                ? grade + 19.4
                : chap
                  ? grade + 16.8
                  : grade + floors * story + 1.1;
    const stone = greenhouse ? 0xc8cec8 : chap
      ? 0xc4a06a
      : autopark
        ? 0xc4beb2
        : observatory
          ? 0xb08968
          : practice
            ? 0xb7b1a6
            : energy
              ? 0xb9866b
              : police
                ? 0xb08968
                : ehs
                  ? 0x9a958c
                  : service
                    ? 0xa89886
                    : education
                      ? 0xc4a07a
                      : slhs
                        ? 0xb9866b
                        : athens
                          ? 0x6a4036
                          : facultyCourt
                            ? 0x7a4c3c
                            : marine
                              ? 0xc4a06a
                              : shedlet
                                ? 0xa89886
                                : lab
                                  ? 0xc79171
                                  : highRise && dorm
                                    ? id === 1352305804
                                      ? 0xd0aa87
                                      : 0x9f6046
                                    : mainCampus
                                      ? [0xbf9374, 0xb9866b, 0xad785d, 0xc39982, 0xbd8c6d][Math.abs(id) % 5]
                                      : [0x895747, 0xb48c72, 0xc0a894, 0xa07565][Math.abs(id) % 4];
    const lowX = Math.min(...xs),
      highX = Math.max(...xs);
    const lowZ = Math.min(...zs),
      highZ = Math.max(...zs);
    const distance = Math.min(highX - lowX, highZ - lowZ);
    // A flat roof keeps long commercial frontages and the dense
    // Broadway courtyard from folding over their own concave corners.
    // Main Campus halls take a tile pitch when the inset stays inside
    // the footprint.
    const campusPitch =
      mainCampus &&
      (ring.length > 8 || slhs) &&
      !stage &&
      !chap &&
      !autopark &&
      !service &&
      !practice &&
      !energy &&
      !ehs
        ? pitchedCampusRoof(ring, distance)
        : null;
    const flat =
      stage ||
      lab ||
      highRise ||
      chap ||
      autopark ||
      service ||
      practice ||
      energy ||
      ehs ||
      (ring.length > 26 && !campusPitch) ||
      (highX < -469 && lowZ < 290);
    const rise = flat
      ? 0
      : campusPitch
        ? campusPitch.rise
        : Math.min(housingCourt || greenhouse ? 2.15 : slhs ? 2.8 : 4.4, distance * (housingCourt ? 0.16 : slhs ? 0.15 : 0.14));
    const cap = greenhouse ? 0xbccac6 : education || slhs || housingCourt || observatory || police
      ? 0x994d38
      : chap
        ? 0xc4b08a
        : flat
          ? practice || energy || autopark || ehs
            ? 0x8d877c
            : 0x68655e
          : mainCampus || levels >= 3
            ? 0x994d38
            : 0x574944;
    const top = new Vector2((lowX + highX) / 2, (lowZ + highZ) / 2);
    entranceFront(id, ground, face);
    const polygon = ring.map(([x, z]) => new Vector2(x, z));
    const separateRoof = Boolean(campusPitch?.separate);
    const inset = (i: number): Point => {
      if (campusPitch && !separateRoof) {
        const [x, z] = campusPitch.cap[i];
        return [x, eave + rise, z];
      }
      const v = polygon[i].clone().lerp(top, flat || separateRoof ? 0 : 0.34);
      return [v.x, eave + rise, v.y];
    };
    if (chap) {
      for (let level = 1; level <= floors; level++) {
        const y = grade + level * story;
        for (const [a, b, c] of ShapeUtils.triangulateShape(polygon, []))
          face(0xd8c39a, [polygon[a].x, y, polygon[a].y], [polygon[b].x, y, polygon[b].y], [polygon[c].x, y, polygon[c].y]);
      }
    } else for (const [a, b, c] of ShapeUtils.triangulateShape(polygon, [])) face(cap, inset(a), inset(b), inset(c));
    if (separateRoof && campusPitch) {
      const roof = campusPitch.ring.map(([x, z]) => new Vector2(x, z));
      const peak = (i: number): Point => [campusPitch.cap[i][0], eave + rise, campusPitch.cap[i][1]];
      for (const [a, b, c] of ShapeUtils.triangulateShape(roof, [])) face(cap, peak(a), peak(b), peak(c));
      for (let i = 0; i < campusPitch.ring.length; i++) {
        const j = (i + 1) % campusPitch.ring.length;
        const [x, z] = campusPitch.ring[i],
          [xx, zz] = campusPitch.ring[j];
        face(cap, [x, eave, z], [xx, eave, zz], peak(j), peak(i));
      }
    }
    // Orient the public faces outward, regardless of way winding.
    const winding = ShapeUtils.isClockWise(polygon) ? -1 : 1;
    for (let i = 0; i < ring.length; i++) {
      const j = (i + 1) % ring.length;
      const [x, z] = ring[i],
        [xx, zz] = ring[j];
      const dx = xx - x,
        dz = zz - z;
      const length = Math.hypot(dx, dz);
      if (length < 0.01) continue;
      if (!chap && (practice || energy)) {
        const baseTop = Math.min(eave - 0.35, grade + (practice ? 2.4 : 3.4));
        face(0xbf9374, [x, bottom, z], [xx, bottom, zz], [xx, baseTop, zz], [x, baseTop, z]);
        face(stone, [x, baseTop, z], [xx, baseTop, zz], [xx, eave, zz], [x, eave, z]);
      } else if (!chap) face(stone, [x, bottom, z], [xx, bottom, zz], [xx, eave, zz], [x, eave, z]);
      if (rise && !separateRoof) face(cap, [x, eave, z], [xx, eave, zz], inset(j), inset(i));
      // Nearby academic elevations have individual bays. Residential
      // context uses continuous recessed bands to limit geometry.
      const point = (u: number, y: number): Point => [
        x + dx * u + (0.09 * dz * winding) / length,
        y,
        z + dz * u - (0.09 * dx * winding) / length,
      ];
      if (chap) {
        for (let level = 0; level < floors; level++) {
          const y = grade + 0.35 + level * story;
          face(0xd8c39a, point(0.02, y), point(0.98, y), point(0.98, y + 0.28), point(0.02, y + 0.28));
          face(0xc45a28, point(0, y + story - 0.55), point(1, y + story - 0.55), point(1, y + story - 0.38), point(0, y + story - 0.38));
        }
        continue;
      }
      if (stage) continue;
      if (length > 2)
        face(
          0xd7c5b3,
          point(0, eave - 0.36),
          point(1, eave - 0.36),
          point(1, eave),
          point(0, eave),
        );
      if (length < 2.3) continue;
      const spacing = housingCourt
        ? 2.85
        : practice
          ? 8.4
          : autopark
            ? 5.2
            : education
              ? 2.55
              : slhs
                ? 3.15
                : energy || ehs
                  ? 4.6
                  : police
                    ? 3.2
                    : lab
                      ? 3
                      : dorm
                        ? 3.3
                        : 4.1;
      const bays = Math.max(1, Math.floor(length / spacing));
      const doors = entrances
        .map(({ x: ex, z: ez }) => ({
          u: ((ex - x) * dx + (ez - z) * dz) / length ** 2,
          offset: Math.abs((ex - x) * dz - (ez - z) * dx) / length,
          y: ground(ex, ez),
        }))
        .filter((d) => d.u >= 0 && d.u <= 1 && d.offset < 0.12);
      for (const { u, y } of doors) {
        const half = Math.min(1.28 / length, 0.4);
        const a = Math.min(1 - half, Math.max(half, u));
        face(
          0x3b3029,
          point(a - half, y - 0.35),
          point(a + half, y - 0.35),
          point(a + half, y + 2.9),
          point(a - half, y + 2.9),
        );
        if (district) {
          const awning = (side: number, h: number, depth: number): Point => {
            const p = point(a + side * (half + 0.5 / length), y + h);
            p[0] += (depth * dz * winding) / length;
            p[2] -= (depth * dx * winding) / length;
            return p;
          };
          const depth = lab ? 2.4 : 1.15;
          face(0xac9e8d, awning(-1, 3, 0), awning(1, 3, 0), awning(1, 3, depth), awning(-1, 3, depth));
          face(
            0xd9c9ad,
            awning(-1, 3, depth),
            awning(1, 3, depth),
            awning(1, 3.24, depth),
            awning(-1, 3.24, depth),
          );
        }
        const glass = (s: number, h: number) => {
          const p = point(s, h);
          p[0] += (0.03 * dz * winding) / length;
          p[2] -= (0.03 * dx * winding) / length;
          return p;
        };
        for (const side of [-1, 1]) {
          const l = a + side * half * 0.08,
            r = a + side * half * 0.86;
          face(0x688184, glass(l, y + 0.37), glass(r, y + 0.37), glass(r, y + 2.27), glass(l, y + 2.27));
        }
      }
      if (district && (length > 4 || greenhouse)) {
        const b = grade + 0.43;
        face(0xb19c85, point(0, b - 1.8), point(1, b - 1.8), point(1, b), point(0, b));
      }
      if (!district) {
        if (length > 5) {
          const u = Math.min(0.16, 1.4 / length), count = Math.round((length * (1 - 2 * u)) / 2.8);
          for (let l = 0; l < levels; l++) {
            const y = grade + 1 + l * story;
            face(stone, point(u, y), point(1 - u, y), point(1 - u, y + 1.43), point(u, y + 1.43), Math.max(1, count));
          }
        }
        continue;
      }
      if (hut) continue;
      if (greenhouse) {
        const panes = Math.round(length / 1.6);
        for (let k = 0; k < panes; k++)
          face(0x8ba3ad, point((k + 0.04) / panes, grade + 0.5), point((k + 0.96) / panes, grade + 0.5), point((k + 0.96) / panes, eave - 0.45), point((k + 0.04) / panes, eave - 0.45));
        continue;
      }
      if (observatory) {
        if (length > 3.2) {
          const lights = Math.max(1, Math.floor(length / 3.4));
          for (let k = 0; k < lights; k++) {
            const u = (k + 0.32) / lights,
              v = (k + 0.68) / lights;
            face(0xd8cbb4, point(u - 0.04 / lights, grade + 1.05), point(v + 0.04 / lights, grade + 1.05), point(v + 0.04 / lights, grade + 1.22), point(u - 0.04 / lights, grade + 1.22));
            face(0x2a3338, point(u, grade + 1.22), point(v, grade + 1.22), point(v, grade + 3.35), point(u, grade + 3.35));
          }
        }
        continue;
      }
      if (autopark) {
        for (let level = 0; level < floors; level++) {
          const y = grade + 0.55 + level * story;
          face(0x3a4248, point(0.06, y), point(0.94, y), point(0.94, y + 1.85), point(0.06, y + 1.85));
          face(0xc4beb2, point(0, y + 1.85), point(1, y + 1.85), point(1, y + 2.18), point(0, y + 2.18));
        }
        continue;
      }
      if (practice) {
        if (length > 8) {
          face(0x8d2f2a, point(0.08, grade + 0.2), point(0.22, grade + 0.2), point(0.22, grade + 3.15), point(0.08, grade + 3.15));
          face(0x2a3338, point(0.42, grade + 8.6), point(0.58, grade + 8.6), point(0.58, grade + 10.4), point(0.42, grade + 10.4));
        }
        face(0x994d38, point(0, eave - 1.15), point(1, eave - 1.15), point(1, eave), point(0, eave));
        continue;
      }
      if (housingCourt) {
        for (let level = 0; level < floors; level++) {
          const y = grade + 0.95 + level * story;
          const units = Math.max(1, Math.floor(length / 2.85));
          for (let k = 0; k < units; k++) {
            const u = (k + 0.18) / units,
              v = (k + 0.48) / units,
              d0 = (k + 0.62) / units,
              d1 = (k + 0.82) / units;
            face(athens || facultyCourt ? 0x3a2a24 : 0x3b3029, point(d0, grade + level * story), point(d1, grade + level * story), point(d1, grade + level * story + 2.15), point(d0, grade + level * story + 2.15));
            face(0x394852, point(u, y), point(v, y), point(v, y + 1.35), point(u, y + 1.35));
          }
        }
        if (athens && length > 8) {
          const railY = grade + story + 0.15;
          face(0xb5523a, point(0.02, railY), point(0.98, railY), point(0.98, railY + 0.92), point(0.02, railY + 0.92));
          face(0x8d3d2c, point(0.02, railY + 0.92), point(0.98, railY + 0.92), point(0.98, railY + 1.04), point(0.02, railY + 1.04));
        }
        continue;
      }
      for (let level = 0; level < (seec ? 2 : floors); level++) {
        const y = grade + (lab ? 0.48 : 1.1) + level * story;
        if (lab || highRise) {
          face(
            0xe0c9ad,
            point(0, y - 0.46),
            point(1, y - 0.46),
            point(1, y - 0.2),
            point(0, y - 0.2),
          );
        }
        for (let k = 0; k < bays; k++) {
          const gap = education ? 0.18 : lab ? 0.045 : highRise ? 0.15 : 0.21;
          const u = (k + gap) / bays,
            v = (k + 1 - gap) / bays;
          if (!level && doors.some((d) => d.u > u - 1.5 / length && d.u < v + 1.5 / length)) continue;
          if (lab || highRise) {
            const h = lab ? 3.23 : 1.7;
            const mid = (u + v) / 2;
            for (const [a, b] of [
              [u, mid - 0.05 / length],
              [mid + 0.05 / length, v],
            ]) {
              face(
                (k + level) % 4 ? 0x375363 : 0x637983,
                point(a, y),
                point(b, y),
                point(b, y + h),
                point(a, y + h),
              );
            }
            continue;
          }
          if (district)
            face(
              education || slhs || police ? 0xd8cbb4 : 0xd4c6b1,
              point(u - 0.04 / bays, y - 0.2),
              point(v + 0.04 / bays, y - 0.2),
              point(v + 0.04 / bays, y),
              point(u - 0.04 / bays, y),
            );
          const paneH = education
            ? level === 0
              ? 2.45
              : 2.15
            : slhs
              ? 1.72
              : energy || ehs
                ? 1.45
                : 1.89;
          face(
            (k + level) % 3 ? 0x394852 : 0x53616a,
            point(u, y),
            point(v, y),
            point(v, y + paneH),
            point(u, y + paneH),
          );
        }
      }
    }
    const prism = (color: number, x0: number, z0: number, x1: number, z1: number, y0: number, y1: number) => {
      face(color, [x0, y0, z0], [x1, y0, z0], [x1, y1, z0], [x0, y1, z0]);
      face(color, [x1, y0, z0], [x1, y0, z1], [x1, y1, z1], [x1, y1, z0]);
      face(color, [x1, y0, z1], [x0, y0, z1], [x0, y1, z1], [x1, y1, z1]);
      face(color, [x0, y0, z1], [x0, y0, z0], [x0, y1, z0], [x0, y1, z1]);
      face(color, [x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1]);
    };
    if (observatory) {
      const cx = 670.2,
        cz = 556.0;
      for (let j = 0; j < 6; j++)
        for (let i = 0; i < 18; i++) {
          const dome = (ii: number, jj: number): Point => {
            const a = (ii * Math.PI * 2) / 18,
              b = (jj * Math.PI) / 12;
            return [cx + 4.6 * Math.cos(a) * Math.cos(b), eave + 0.35 + 4.4 * Math.sin(b), cz + 4.6 * Math.sin(a) * Math.cos(b)];
          };
          face(0xe8e4dc, dome(i, j), dome(i + 1, j), dome(i, j + 1));
          if (j < 5) face(0xd5d0c6, dome(i + 1, j), dome(i + 1, j + 1), dome(i, j + 1));
        }
      face(0x6a6660, [cx - 0.18, eave + 0.55, cz - 4.55], [cx + 0.18, eave + 0.55, cz - 4.55], [cx + 0.18, eave + 4.55, cz - 0.2], [cx - 0.18, eave + 4.55, cz - 0.2]);
    }
    if (education) {
      const towerTop = grade + 5 * 3.42 + 0.85;
      prism(0xc4a07a, 577.2, 717.5, 608.9, 769.2, eave - 0.15, towerTop);
      for (let floor = 0; floor < 5; floor++) {
        const y = grade + (floor === 0 ? 0.55 : 1.15) + floor * 3.42;
        const h = floor === 0 ? 2.85 : 1.95;
        for (const zFace of [717.35, 769.35]) {
          for (let bay = 0; bay < 4; bay++) {
            const x0 = 579.4 + bay * 7.1;
            face(0xd8cbb4, [x0 - 0.12, y - 0.12, zFace], [x0 + 5.15, y - 0.12, zFace], [x0 + 5.15, y, zFace], [x0 - 0.12, y, zFace]);
            face(0x2f3c44, [x0, y, zFace], [x0 + 2.35, y, zFace], [x0 + 2.35, y + h, zFace], [x0, y + h, zFace]);
            face(0x2f3c44, [x0 + 2.55, y, zFace], [x0 + 4.95, y, zFace], [x0 + 4.95, y + h, zFace], [x0 + 2.55, y + h, zFace]);
          }
        }
        face(0x2f3c44, [577.05, y + 0.35, 728.4], [577.05, y + 0.35, 730.1], [577.05, y + 2.55, 730.1], [577.05, y + 2.55, 728.4]);
        face(0x2f3c44, [577.05, y + 0.35, 756.8], [577.05, y + 0.35, 758.5], [577.05, y + 2.55, 758.5], [577.05, y + 2.55, 756.8]);
      }
      face(0x3a3834, [576.9, towerTop, 717.2], [609.2, towerTop, 717.2], [609.2, towerTop, 769.5], [576.9, towerTop, 769.5]);
      face(0x2c2b28, [576.9, towerTop, 717.2], [609.2, towerTop, 717.2], [609.2, towerTop + 0.38, 717.2], [576.9, towerTop + 0.38, 717.2]);
      face(0x2c2b28, [576.9, towerTop, 769.5], [609.2, towerTop, 769.5], [609.2, towerTop + 0.38, 769.5], [576.9, towerTop + 0.38, 769.5]);
      face(0x2c2b28, [576.9, towerTop, 717.2], [576.9, towerTop, 769.5], [576.9, towerTop + 0.38, 769.5], [576.9, towerTop + 0.38, 717.2]);
      face(0x2c2b28, [609.2, towerTop, 717.2], [609.2, towerTop, 769.5], [609.2, towerTop + 0.38, 769.5], [609.2, towerTop + 0.38, 717.2]);
    }
    if (autopark) {
      const towerTop = grade + 18.4;
      prism(0xc4a07a, 859.2, 228.4, 868.6, 242.2, grade - 0.2, towerTop);
      for (let floor = 0; floor < 5; floor++) {
        const y = grade + 1.1 + floor * 3.05;
        face(0x3d515c, [858.95, y, 230.2], [858.95, y, 240.4], [858.95, y + 2.15, 240.4], [858.95, y + 2.15, 230.2]);
      }
      face(0x994d38, [858.8, towerTop, 228.0], [869.0, towerTop, 228.0], [863.9, towerTop + 2.15, 235.3], [858.8, towerTop, 228.0]);
      face(0x994d38, [869.0, towerTop, 228.0], [869.0, towerTop, 242.6], [863.9, towerTop + 2.15, 235.3], [869.0, towerTop, 228.0]);
      face(0x994d38, [869.0, towerTop, 242.6], [858.8, towerTop, 242.6], [863.9, towerTop + 2.15, 235.3], [869.0, towerTop, 242.6]);
      face(0x994d38, [858.8, towerTop, 242.6], [858.8, towerTop, 228.0], [863.9, towerTop + 2.15, 235.3], [858.8, towerTop, 242.6]);
    }
    if (energy) {
      prism(0x8d877c, 958.4, 318.6, 961.2, 321.4, eave - 0.4, eave + 11.6);
      prism(0x8d877c, 966.8, 318.6, 969.6, 321.4, eave - 0.4, eave + 13.2);
      prism(0x9a958c, 934.2, 328.4, 948.6, 338.8, grade - 0.2, grade + 6.4);
      face(0x3d515c, [933.95, grade + 0.4, 329.2], [933.95, grade + 0.4, 338.0], [933.95, grade + 5.6, 338.0], [933.95, grade + 5.6, 329.2]);
    }
    if (ehs) {
      prism(0x9a958c, 934.4, 262.6, 946.8, 274.2, eave - 0.2, eave + 3.4);
      face(0x994d38, [934.1, eave + 3.4, 262.3], [947.1, eave + 3.4, 262.3], [940.6, eave + 4.55, 268.4], [934.1, eave + 3.4, 262.3]);
      face(0x994d38, [947.1, eave + 3.4, 262.3], [947.1, eave + 3.4, 274.5], [940.6, eave + 4.55, 268.4], [947.1, eave + 3.4, 262.3]);
      face(0x994d38, [947.1, eave + 3.4, 274.5], [934.1, eave + 3.4, 274.5], [940.6, eave + 4.55, 268.4], [947.1, eave + 3.4, 274.5]);
      face(0x994d38, [934.1, eave + 3.4, 274.5], [934.1, eave + 3.4, 262.3], [940.6, eave + 4.55, 268.4], [934.1, eave + 3.4, 274.5]);
    }
    if (chap) {
      for (let x = 704; x <= 770; x += 8.2)
        for (let z = 344; z <= 410; z += 8.2) {
          if (!roofPointIn(x, z, ring) || x < lowX + 3 || x > highX - 3 || z < lowZ + 3 || z > highZ - 3) continue;
          prism(0xc4a06a, x - 0.28, z - 0.28, x + 0.28, z + 0.28, grade, eave);
        }
    }
    ends.push(indices.length);
  }
  // Pedestrian bridge rails follow the walking surface, including the
  // curved descent from Stadium Drive. Deck heights are approximate.
  for (const [a, b, c, d] of eastRails) {
    const n = Math.ceil(Math.hypot(a[0] - b[0], a[1] - b[1]) / 2);
    const at = (i: number, h: number, outer = false): Point => {
      const [x, z] = outer ? d : a,
        [u, v] = outer ? c : b;
      const px = x + ((u - x) * i) / n,
        pz = z + ((v - z) * i) / n;
      return [px, ground(px, pz) + h, pz];
    };
    for (let i = 0; i < n; i++) {
      for (const h of [0.27, 0.66, 1.1])
        face(0x583e33, at(i, h), at(i + 1, h), at(i + 1, h + 0.09), at(i, h + 0.09));
      face(0x98674c, at(i, 1.19), at(i + 1, 1.19), at(i + 1, 1.19, true), at(i, 1.19, true));
      face(0x493328, at(i, -0.12), at(i + 0.07, -0.12), at(i + 0.07, 1.16), at(i, 1.16));
    }
    ends.push(indices.length);
  }
  // Four enclosed suspended passages connect the two Darley towers.
  for (const low of [6, 14, 22, 30]) {
    const y = ground(1581, 1173) + low;
    for (const x of [1578, 1582]) {
      face(0x536673, [x, y, 1167], [x, y, 1179], [x, y + 4, 1179], [x, y + 4, 1167]);
    }
    face(0x847366, [1578, y, 1167], [1582, y, 1167], [1582, y, 1179], [1578, y, 1179]);
    face(0x847366, [1578, y + 4, 1167], [1582, y + 4, 1167], [1582, y + 4, 1179], [1578, y + 4, 1179]);
  }
  ends.push(indices.length);
  // Approximate December work perimeters. Match the collision polygons.
  for (const ring of works) {
    for (let i = 0; i < ring.length; i++) {
      const [x, z] = ring[i],
        [xx, zz] = ring[(i + 1) % ring.length];
      const count = Math.ceil(Math.hypot(xx - x, zz - z) / 3);
      function post(k: number, h: number): Point {
        const a = x + ((xx - x) * k) / count,
          b = z + ((zz - z) * k) / count;
        return [a, ground(a, b) + h, b];
      }
      for (let k = 0; k < count; k++) {
        face(0x394641, post(k, -0.25), post(k + 1, -0.25), post(k + 1, 1.86), post(k, 1.86));
        face(
          k % 3 === 0 ? 0xe8b64e : 0xaba69a,
          post(k, 1.86),
          post(k + 1, 1.86),
          post(k + 1, 1.98),
          post(k, 1.98),
        );
      }
    }
    ends.push(indices.length);
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new Float32BufferAttribute(positions, 3));
  geometry.setAttribute("color", new Float32BufferAttribute(colors, 3));
  ends.push(indices.length);
  geometry.setAttribute("pane", new Uint8BufferAttribute(pane, 4, true));
  geometry.setIndex(indices);
  geometry.userData.buildingEnds = ends;
  vertexNormals(geometry);
  const mesh = new Mesh(geometry, districtSurface());
  mesh.name = "Campus districts";
  mesh.castShadow = mesh.receiveShadow = true;
  return mesh;
}

/** Average colors of the campus stone and tile, so a face can be tinted toward the color it was given. */
const STONE = vec3(0.47, 0.30, 0.19);
const CLAY = vec3(0.38, 0.105, 0.055);
const LAMP = vec3(0.3, 0.216, 0.126);

// Kept outside eastSkyline. A callback made in there would hold its build arrays for good.
function districtSurface() {
  const pane = attribute<"vec4">("pane", "vec4");
  const home = step(0.5, pane.z);
  const base = attribute<"vec3">("color", "vec3");
  // One face carries a whole row of windows in the wider city. Far away a row melts into its mean, or it would flicker.
  const strip = step(0.1, pane.z).mul(home.oneMinus()).mul(step(0.002, pane.w));
  const cell = pane.x.mul(pane.w.mul(255));
  const place = fract(cell).sub(0.5).div(0.6);
  const blur = fwidth(cell).toVar();
  const open = mix(smoothstep(blur.negate(), blur, float(0.5).sub(place.abs())), 0.6, smoothstep(0.25, 0.8, blur));
  const window = step(0.1, pane.z).mul(mix(float(1), open, strip)).toVar();
  // Upright faces in a warm color are masonry. They get the campus stone, tinted half way to their own color.
  const warm = step(base.g.mul(1.25), base.r).mul(max(window.oneMinus().mul(step(pane.w, 0.1)), strip));
  const up = normalWorldGeometry.y.abs();
  const masonry = warm.mul(step(up, 0.18));
  // Red slopes are clay tile. Brown ones are shingle, and flat ones are ledges and decks.
  const clay = step(base.g.mul(2.2), base.r).mul(warm).mul(step(0.18, up)).mul(step(up, 0.985));
  const cut = sandstone(), clad = tile();
  const stone = cut as Nodes, roof = clad as Nodes;
  const coat = plainNodes();
  const own = base.mul(REAL);
  const laid = mix(own, mix(own.div(STONE), float(1), 0.5).mul(stone.colorNode as V3), masonry);
  const wall = mix(laid, mix(own.div(CLAY), float(1), 0.6).mul(roof.colorNode as V3), clay);
  const x = mix(fract(pane.x.mul(step(0.9, pane.z).add(1))), place.add(0.5), strip);
  const edge = max(x.sub(0.5).abs(), pane.y.sub(0.5).abs());
  const rail = pane.y.sub(mix(0.71, 0.51, home)).abs();
  const border = smoothstep(mix(0.445, 0.421, home), 0.49, edge);
  // Upper sash divided into lights, with a heavier meeting rail and
  // the shadow of the casing on the glass. The lower sash stays clear.
  const muntin = max(smoothstep(0.026, 0.009, x.sub(0.5).abs()), smoothstep(0.017, 0.005, pane.y.sub(0.74).abs()));
  const upper = muntin.mul(step(0.52, pane.y)).mul(home).mul(0.68);
  const bars = max(max(border, upper), smoothstep(0.006, 0.023, rail).oneMinus());
  // One home window in four has a blind.
  const blinds = smoothstep(0.12, 0.16, base.r).mul(home);
  const colorNode = Fn(() => {
    // Side laps and running bond fade before individual courses get lost.
    const p = positionWorld, normal = normalWorldGeometry;
    const brick = step(0.9, pane.w);
    const row = p.y.mul(mix(6, 13, brick));
    const seen = smoothstep(0.6, 0.12, row.dFdx().abs().max(row.dFdy().abs()));
    const along = p.x.mul(normal.z).sub(p.z.mul(normal.x)).mul(4.4).add(floor(row).mul(0.5));
    const lap = smoothstep(0.2, 0, fract(row));
    const joint = max(smoothstep(0.14, 0.04, fract(row)), smoothstep(0.06, 0.02, fract(along)));
    const courses = mix(wall.mul(lap.mul(-0.31).add(1)), mix(wall, color(palette.path), joint.mul(0.46)), brick);
    const cladding = mix(wall, courses, step(0.5, pane.w).mul(strip.oneMinus()).mul(seen));
    const sky = vec3(0.11, 0.17, 0.25).mul(pane.y.mul(0.7).add(0.6));
    const frame = mix(color(palette.ink), color(palette.limestone), home);
    const shade = smoothstep(0.39, 0.44, edge).mul(0.48).add(0.29).mul(home);
    const blind = blinds.mul(smoothstep(0.58, 0.6, pane.y));
    const glass = mix(mix(base, color(0x47575b), strip).mul(0.3).add(sky), color(palette.path), blind.mul(0.54)).mul(shade.oneMinus());
    return mix(cladding, mix(glass, frame, bars), window);
  })();
  const material = new SurfaceMaterial("plain", { name: "districts", side: DoubleSide, roughness: 0.85 }, {
    colorNode,
    // Panes give back some sky. At night those of a home are dark, and a lamp is on behind the blinds.
    emissiveNode: mix(diffuseColor.rgb.mul(0.31), LAMP.mul(blinds).mul(bars.oneMinus()), night.mul(home)).mul(window),
    normalNode: mix(mix(coat.normalNode as V3, stone.normalNode as V3, masonry.mul(window.oneMinus())), roof.normalNode as V3, clay),
    bumpShadeNode: mix(mix(float(1), stone.bumpShadeNode!, masonry.mul(window.oneMinus())), roof.bumpShadeNode!, clay),
  });
  // The borrowed shaders read their numbers from the material.
  Object.assign(material.userData, cut.userData, clad.userData);
  // The shader reads the vertex colors itself, and `applyLook` still settles them.
  material.userData.painted = true;
  return material;
}
