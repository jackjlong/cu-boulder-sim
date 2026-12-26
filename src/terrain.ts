import { districtTrees, extent, width, depth, outerGrade, surfaces, works } from "./districts.ts";
import { grassVisibility, type Volumes } from "./visibility.ts";
import { eastSkyline, paintPerimeter, paintCrossing, perimeterRoads } from "./perimeter.ts";
import { paintBridgeAprons } from "./varsitySite.ts";
import type { Node } from "three/webgpu";
import {
  Fn,
  abs,
  attribute,
  cameraPosition,
  clamp as clampNode,
  color,
  dot,
  float,
  floor,
  fract,
  fwidth,
  ivec2,
  length,
  max as maxNode,
  mix,
  mod,
  positionGeometry,
  positionView,
  positionWorld,
  select,
  sin,
  smoothstep,
  step,
  tanh,
  texture as textureNode,
  textureLoad,
  transformNormalToView,
  varyingProperty,
  vec2,
  vec3,
} from "three/tsl";
import { lumps } from "./atmosphere.ts";
import { campusBreeze } from "./breeze.ts";
import { palette } from "./look.ts";
import { ground as groundSurface, leaves, withNodes } from "./surfaces.ts";
import { vertexNormals } from "./normals.ts";
import {
  BufferAttribute,
  BufferGeometry,
  DataTexture,
  DoubleSide,
  Float32BufferAttribute,
  FloatType,
  RedFormat,
  CanvasTexture,
  Mesh,
  MeshStandardMaterial,
  PlaneGeometry,
  RepeatWrapping,
  SRGBColorSpace,
  TextureLoader,
  Uint8BufferAttribute,
  type Texture,
  type Vector3,
} from "three";
import type { GeoCollection, GreenProps, LineProps, PlazaProps } from "./worlds/boulder/main-campus/grounds/types.ts";
import { surfaceColor } from "./worlds/boulder/main-campus/grounds/materials.ts";
import type { TreeInstance } from "./worlds/boulder/main-campus/landscape/types.ts";

type Elevation = (x: number, z: number) => number;
const clamp = (v: number) => Math.max(0, Math.min(1, v));
const ease = (t: number) => t * t * (3 - 2 * t);

// Sample at the centres of the USGS cells. Ease onto one level terrace at
// the library so the complete stair width meets the ground at the same Y.
export function continuousHeight(cellHeight: Elevation, cell: number): Elevation {
  function interpolate(x: number, z: number) {
    const x0 = (Math.floor(x / cell - 0.5) + 0.5) * cell;
    const z0 = (Math.floor(z / cell - 0.5) + 0.5) * cell;
    const u = (x - x0) / cell,
      v = (z - z0) / cell;
    const row = (sz: number) => cellHeight(x0, sz) * (1 - u) + cellHeight(x0 + cell, sz) * u;
    return row(z0) * (1 - v) + row(z0 + cell) * v;
  }
  const level = interpolate(-36.5, -1);
  const macky = interpolate(-163.46, -119.56);
  const grade: Elevation = (x, z) => {
    // Franklin Field shares its north edge with the practice facility.
    // Keep the pitch level, step down two parking stories under the hall
    // and rejoin the sampled hillside toward Stadium Drive and Folsom.
    if (x > 441 && z < 60) {
      const blend = ease(clamp((x - 441) / 27)) * ease(clamp((60 - z) / 20)) * ease(clamp((z + 261) / 47));
      const grade = -11 - 6.4 * ease(clamp((-87 - z) / 117));
      return grade + (interpolate(x, z) - grade) * (1 - blend);
    }
    if (x > -124 && x < 46 && z > -319 && z < -231) {
      // Hold the Hillside Road frontage above the drop toward Boulder Creek.
      const bench = ease(clamp(Math.min((x + 124) / 27, (46 - x) / 33, (-231 - z) / 23, (z + 319) / 43)));
      const y = interpolate(x, z);
      return y + (-8.6 - 0.019 * x - y) * bench;
    }
    const amount = ease(clamp(Math.max((Math.abs(x + 34) - 9) / 12, (Math.abs(z + 1) - 15) / 12)));
    const auditorium = ease(clamp(Math.max((Math.abs(x + 163) - 35) / 13, (Math.abs(z + 120) - 7) / 15)));
    const y = level + (interpolate(x, z) - level) * amount;
    // Ease down toward Baker’s recessed south court on the same grade used by the walker.
    const court = ease(clamp(Math.min((13.5 - Math.abs(x - 258.5)) / 5, (232 - z) / 8, (z - 211) / 6)));
    return macky + (y - macky) * auditorium - 1.05 * court;
  };

  // Interpolate the actual triangle underfoot on either side of the seam.
  const sample = (x: number, z: number) => outerGrade(x, z, grade(x, z));
  return (x, z) => {
    const dx = x < left || x >= left + span ? 9 : 3,
      dz = z < top || z >= top + span ? 9 : 3;
    const a = Math.floor(x / dx) * dx,
      b = Math.floor(z / dz) * dz;
    const u = (x - a) / dx,
      v = (z - b) / dz;
    if (!u && !v) return sample(a, b);
    const upper = u + v <= 1;
    const y = upper ? sample(a, b) : sample(a + dx, b + dz);
    return y + (sample(a + dx, b) - y) * (upper ? u : 1 - v) + (sample(a, b + dz) - y) * (upper ? v : 1 - u);
  };
}

// Preserve 3 m vertex spacing and the existing USGS-aligned lattice.
const left = -432,
  top = -360,
  span = 1008;

/**
 * Keep the local 3×3 average wherever the USGS-backed ground data reaches.
 * Beyond Broadway some blocks have no samples even 96 metres away. Extend
 * neighboring grades in simultaneous passes instead of dropping to y = 0.
 */
export function interpolateCells(samples: Map<string, number>, cell: number): Elevation {
  const x0 = Math.floor(left / cell) - 2;
  const z0 = Math.floor(top / cell) - 2;
  const size = Math.ceil(span / cell) + 5;
  const heights = new Float64Array(size * size).fill(NaN);
  let holes: number[] = [];
  for (let i = 0; i < heights.length; i++) {
    const ix = x0 + (i % size);
    const iz = z0 + Math.floor(i / size);
    let sum = 0,
      count = 0;
    for (let dx = -1; dx <= 1; dx++) {
      for (let dz = -1; dz <= 1; dz++) {
        const sample = samples.get(`${ix + dx},${iz + dz}`);
        if (sample === undefined) continue;
        sum += sample;
        count++;
      }
    }
    if (count) heights[i] = sum / count;
    else holes.push(i);
  }
  const previous = new Float64Array(heights.length);
  while (holes.length) {
    previous.set(heights);
    const remaining: number[] = [];
    for (const i of holes) {
      let sum = 0,
        count = 0;
      const x = i % size;
      for (let dx = Math.max(-x, -1); dx <= Math.min(size - 1 - x, 1); dx++) {
        for (let dz = -1; dz <= 1; dz++) {
          const sample = previous[i + dx + dz * size];
          if (!Number.isFinite(sample)) continue;
          sum += sample;
          count++;
        }
      }
      if (count) heights[i] = sum / count;
      else remaining.push(i);
    }
    if (remaining.length === holes.length) throw new Error("No elevation samples on campus");
    holes = remaining;
  }
  // Sparse north-edge cells alternate between bridge and ravine levels.
  // Taper into a five-cell weighted average beyond Sewall and the Rec.
  // Keep the surveyed core and the entrances below the bluff untouched.
  previous.set(heights);
  for (let row = 0; row < size && (row + z0 + 0.5) * cell < -216; row++) {
    const blend = ease(clamp((-216 - (row + z0 + 0.5) * cell) / 29));
    for (let col = 0; col < size; col++) {
      let sum = 0,
        weight = 0;
      for (let z = Math.max(0, row - 2); z <= Math.min(size - 1, row + 2); z++) {
        for (let x = Math.max(0, col - 2); x <= Math.min(size - 1, col + 2); x++) {
          const w = (3 - Math.abs(z - row)) * (3 - Math.abs(x - col));
          sum += previous[z * size + x] * w;
          weight += w;
        }
      }
      const i = row * size + col;
      heights[i] += blend * (sum / weight - heights[i]);
    }
  }
  const index = (v: number, origin: number) => Math.max(0, Math.min(size - 1, Math.floor(v / cell) - origin));
  return (x, z) => heights[index(x, x0) + size * index(z, z0)];
}

export function pathLength(line: number[][]) {
  let length = 0;
  for (let i = 1; i < line.length; i++)
    length += Math.hypot(line[i][0] - line[i - 1][0], line[i][1] - line[i - 1][1]);
  return length;
}

export function osmNumber(id: string) {
  return Number(id.slice(4));
}

function distToPolyline(x: number, z: number, line: number[][]) {
  let best = Infinity;
  for (let i = 1; i < line.length; i++) {
    const ax = line[i - 1][0],
      az = line[i - 1][1],
      bx = line[i][0],
      bz = line[i][1];
    const dx = bx - ax,
      dz = bz - az,
      span2 = dx * dx + dz * dz;
    const t = span2 ? Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / span2)) : 0;
    best = Math.min(best, Math.hypot(x - (ax + t * dx), z - (az + t * dz)));
  }
  return best;
}

// Keep only the off-campus tail of a district continuation. The surveyed
// clip already owns the Main Campus vertices, and several district copies
// drift several metres off that clip.
export function continuationTails(line: number[][], surveys: number[][][]) {
  const tails: number[][][] = [];
  let current: number[][] = [];
  const far = (x: number, z: number) => surveys.every((survey) => distToPolyline(x, z, survey) > 1.25);
  for (let i = 1; i < line.length; i++) {
    const a = line[i - 1],
      b = line[i];
    if (far(a[0], a[1]) || far(b[0], b[1]) || far((a[0] + b[0]) / 2, (a[1] + b[1]) / 2)) {
      if (!current.length) current.push(a);
      current.push(b);
    } else if (current.length) {
      tails.push(current);
      current = [];
    }
  }
  if (current.length) tails.push(current);
  return tails;
}

function paintAthleticFields(ctx: CanvasRenderingContext2D, fields: number[][][]) {
  ctx.fillStyle = "#0030ff";
  for (const outline of fields) {
    ctx.beginPath();
    for (const [x, z] of outline) ctx.lineTo(x, z);
    ctx.fill();
  }
}

// District streets that already have a campus or perimeter stroke stay
// off this pass so each OSM way is painted once. Continuations keep only
// the tail past the surveyed clip. Plaza rings in the district extract
// stay unstroked because the surveyed plaza polygons fill those courts.
// Surveyed tunnels stay off the surface paint. District copies of those
// ways are already owned by the grounds clip, so they cannot restroke
// a tunnel at a different width.
function paintCampusDistricts(
  ctx: CanvasRenderingContext2D,
  owned: Set<number>,
  continuations: Set<number>,
  surveyWidth: Map<number, number>,
  surveyLines: Map<number, number[][][]>,
  plazaIds: Set<number>,
  greens: GeoCollection<GreenProps>,
) {
  const trace = (line: number[][]) => {
    ctx.beginPath();
    for (const [x, z] of line) ctx.lineTo(x, z);
  };
  for (const [color, areas] of [
    ["#ff42ff", surfaces.parking],
    ["#0030ff", surfaces.fields],
    ["#ff00aa", surfaces.water],
  ] as const) {
    ctx.fillStyle = color;
    for (const ring of areas) {
      trace(ring);
      ctx.fill();
    }
  }
  // Surveyed lawns and quads sit above district parking so Main Campus
  // turf keeps the OSM green rings. Field rings stay with the athletic
  // fill painted afterward. Walks paint last.
  ctx.fillStyle = "#0000ff";
  for (const { geometry, properties } of greens.features) {
    if (properties.kind === "field") continue;
    trace((geometry.coordinates as number[][][])[0]);
    ctx.fill();
  }
  ctx.lineCap = ctx.lineJoin = "round";
  for (const kind of ["road", "path", "crossing"]) {
    ctx.strokeStyle = kind === "road" ? "#ff38ff" : "#ffbaff";
    ctx.setLineDash(kind === "crossing" ? [0.7, 0.65] : []);
    for (const s of surfaces.streets) {
      if (s.kind !== kind || plazaIds.has(s.id)) continue;
      const survey = surveyWidth.get(s.id);
      ctx.lineWidth = kind === "crossing" ? Math.max(3, survey ?? s.width) : (survey ?? s.width);
      if (continuations.has(s.id)) {
        for (const tail of continuationTails(s.line, surveyLines.get(s.id) ?? [])) {
          trace(tail);
          ctx.stroke();
        }
        continue;
      }
      if (owned.has(s.id) || surveyWidth.has(s.id)) continue;
      trace(s.line);
      ctx.stroke();
    }
  }
  ctx.setLineDash([]);
  ctx.fillStyle = "#ff79ff";
  for (const ring of works) {
    trace(ring);
    ctx.fill();
  }
}

function paintSurveyedWalks(
  ctx: CanvasRenderingContext2D,
  roads: GeoCollection<LineProps>,
  plazas: GeoCollection<PlazaProps>,
  owned: Set<number>,
  paint: (surface: string, kind: string) => string,
  skipOwned: boolean,
) {
  const trace = (line: number[][]) => {
    ctx.beginPath();
    for (const [x, z] of line) ctx.lineTo(x, z);
  };
  ctx.lineCap = ctx.lineJoin = "round";
  for (const { geometry, properties: p } of roads.features) {
    if (
      p.tunnel ||
      p.osm_id === "way/46198142" ||
      p.footway === "crossing" ||
      (skipOwned && owned.has(osmNumber(p.osm_id)))
    )
      continue;
    trace(geometry.coordinates as number[][]);
    ctx.lineWidth = p.width_m;
    ctx.strokeStyle = paint(p.surface, p.class);
    ctx.stroke();
  }
  for (const { geometry, properties: p } of plazas.features) {
    trace((geometry.coordinates as number[][][])[0]);
    ctx.fillStyle = paint(p.surface, p.class);
    ctx.fill();
  }
  for (const { geometry, properties: p } of roads.features) {
    if (p.tunnel || p.footway !== "crossing" || (skipOwned && owned.has(osmNumber(p.osm_id)))) continue;
    trace(geometry.coordinates as number[][]);
    paintCrossing(ctx, p.width_m);
  }
}

// Short pads where the surveyed walk or plaza stops before the modeled
// door. Each rectangle is measured from the nearest OSM edge to the entry.
function paintEntranceAprons(ctx: CanvasRenderingContext2D) {
  ctx.strokeStyle = ctx.fillStyle;
  // Paved court between Cristol and the UMC, and chamfered Norlin west apron.
  ctx.fillRect(-89, 135, 45, 36);
  ctx.beginPath();
  ctx.moveTo(-41.9, -10.47);
  ctx.lineTo(-38.24, -14.23);
  ctx.lineTo(-26.9, -14.23);
  ctx.lineTo(-26.9, 12.0);
  ctx.lineTo(-38.13, 12.0);
  ctx.lineTo(-41.9, 9.97);
  ctx.closePath();
  ctx.fill();
  // Baker south porch sits 12.0 m north of Baker Drive. The court opens
  // between the south wings; stop both pads at the street edge.
  ctx.fillRect(255.09, 221.28, 8.56, 12.22);
  ctx.fillRect(244.85, 221.5, 26.91, 12.0);
  // Main entrance aprons at C4C and the Recreation Center.
  ctx.fillRect(489, 437, 26, 12);
  // Rec south arcade sits 2.3–3.2 m north of the mapped walk.
  ctx.fillRect(87.09, -99.15, 26.9, 9.3);
  // Extend the OSM walks through the Hellems aisle, across the Farrand
  // court, and up to the south doors of Imig Music.
  ctx.fillRect(-164, 149.65, 2.88, 26.5);
  ctx.fillRect(-169.5, 146.5, 13.88, 5.6);
  // Farrand west court: fill between the surveyed north and south walks
  // so the center doors meet a continuous paved court. The north and
  // south wing doors sit 11.4 m east of the field walk.
  ctx.fillRect(398.1, 291.45, 28.5, 12.4);
  ctx.fillRect(394.05, 274.2, 11.9, 6.6);
  ctx.fillRect(393.41, 314.4, 12.5, 6.6);
  ctx.fillRect(152, 338, 21, 7);
  // Imig west main door sits in a recess 13.1 m east of the mapped walk.
  ctx.fillRect(119.05, 262.35, 14.4, 4.5);
  // Pave the ATLAS corner and the CASE lobby returns to meet the walks.
  ctx.fillRect(89.1, 98.5, 10.4, 4.7);
  ctx.fillRect(95.7, 101.6, 3.7, 8.1);
  ctx.fillRect(37.1, 277.1, 10.6, 6.2);
  ctx.fillRect(43.9, 252.8, 6.4, 5.1);
  ctx.fillRect(-3, -179.3, 6, 10.6);
  ctx.fillRect(-67, -204.58, 9, 4.15);
  ctx.fillRect(-180, -120, 35, 9);
  // Follow the crosswalk axis up to the three portals of Macky.
  ctx.fillRect(-165.3, -115, 5.5, 13);
  // UMC south terrace runs the Euclid facade. Keep one continuous pad
  // across the south colonnade and flush with the SW wing wall.
  ctx.fillRect(-84.95, 238.55, 61.95, 13.05);
  ctx.fillRect(-84.95, 249.0, 6.85, 7.1);
  // Folsom's south plaza already meets the horseshoe. East and north
  // gates still sit 2–6.5 m off the nearest service street.
  ctx.lineCap = ctx.lineJoin = "round";
  ctx.lineWidth = 3.2;
  for (const [x0, z0, x1, z1] of [
    [368.52, 27.55, 371.28, 31.53],
    [375.1, 24.35, 375.36, 31.38],
    [379.63, 21.55, 383.68, 27.41],
    [397.18, 6.16, 402.18, 11.25],
    [401.63, -0.13, 404.61, 8.86],
    [446.52, -43.66, 450.22, -43.14],
    [450.52, -101.41, 454.7, -101.27],
    [446.77, -45.58, 450.49, -45.05],
    [450.52, -109.38, 454.96, -109.23],
  ] as const) {
    ctx.beginPath();
    ctx.moveTo(x0, z0);
    ctx.lineTo(x1, z1);
    ctx.stroke();
  }
  // Gallogly's south door sits 6.8 m north of the Engineering plaza.
  // Leeds entries already meet the surveyed west and south walks;
  // the Rustandy court walk ends on the west wall at z = 262.7.
  ctx.fillRect(762.2, 141.35, 6.6, 7.15);
}

/** Packed orthographic map. Red is path coverage, green is pavement
 * reflectance, blue stores contact shadows, including under tree crowns. */
export function groundsMap(
  roads: GeoCollection<LineProps>,
  plazas: GeoCollection<PlazaProps>,
  greens: GeoCollection<GreenProps>,
  mobile: boolean,
  fields: number[][][],
) {
  const size = mobile ? 2048 : 4096;
  const scale = size / span;
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext("2d", { willReadFrequently: true })!;
  ctx.fillStyle = "#0000ff";
  ctx.fillRect(0, 0, size, size);
  ctx.setTransform(scale, 0, 0, scale, -left * scale, -top * scale);
  ctx.lineJoin = ctx.lineCap = "round";
  function trace(line: number[][]) {
    ctx.beginPath();
    for (const [x, z] of line) ctx.lineTo(x, z);
  }
  function paint(surface: string, kind: string) {
    return "rgb(255," + parseInt(surfaceColor(surface, kind).slice(3, 5), 16) + ",255)";
  }
  // A small green-channel offset marks the shorter, broadly striped
  // field turf. Draw paths last so the field cannot cover paving.
  paintAthleticFields(ctx, fields);
  // The perimeter includes full versions of several campus-clipped ways.
  const owned = new Set(perimeterRoads.map(({ id }) => id));
  const groundsLength = new Map<number, number>();
  const surveyWidth = new Map<number, number>();
  const surveyLines = new Map<number, number[][][]>();
  for (const { geometry, properties: p } of roads.features) {
    const id = osmNumber(p.osm_id);
    const line = (geometry.coordinates as number[][]).map(([x, z]) => [x, z]);
    groundsLength.set(id, (groundsLength.get(id) ?? 0) + pathLength(line));
    surveyWidth.set(id, p.width_m);
    const parts = surveyLines.get(id) ?? [];
    parts.push(line);
    surveyLines.set(id, parts);
  }
  const plazaIds = new Set<number>();
  for (const { properties } of plazas.features) plazaIds.add(osmNumber(properties.osm_id));
  const continuations = new Set<number>();
  for (const street of surfaces.streets) {
    const grounds = groundsLength.get(street.id);
    if (grounds != null && pathLength(street.line) > grounds + 2) continuations.add(street.id);
  }
  paintCampusDistricts(ctx, owned, continuations, surveyWidth, surveyLines, plazaIds, greens);
  paintAthleticFields(ctx, fields);
  paintPerimeter(ctx, trace);
  paintSurveyedWalks(ctx, roads, plazas, owned, paint, true);
  for (const { line, width, kind } of perimeterRoads) {
    if (kind !== "crossing") continue;
    trace(line);
    paintCrossing(ctx, width);
  }
  ctx.fillStyle = paint("concrete", "path");
  paintBridgeAprons(ctx);
  paintEntranceAprons(ctx);
  let bitmap: Uint8ClampedArray | null = ctx.getImageData(0, 0, size, size).data;
  function onPaving(x: number, z: number) {
    if (!bitmap) throw new Error("onPaving called after finish released the ground bitmap");
    if (x < left || z < top || x >= left + span || z >= top + span) return false;
    const i = Math.floor((z - top) * scale) * size + Math.floor((x - left) * scale);
    return bitmap[4 * i] > 96;
  }
  function finish(trees: TreeInstance[], rings: { x: number; z: number }[][]) {
    // Every tree is placed by now. This is 67 MB at full size.
    bitmap = null;
    ctx.globalCompositeOperation = "multiply";
    for (const { x, z, crown } of trees) {
      if (x < left || z < top || x >= left + span || z >= top + span) continue;
      const r = crown * 1.28;
      const shadow = ctx.createRadialGradient(x, z, 0, x, z, r);
      shadow.addColorStop(0, "#ffff38");
      shadow.addColorStop(0.19, "#ffffa6");
      shadow.addColorStop(1, "#ffffff");
      ctx.fillStyle = shadow;
      ctx.fillRect(x - r, z - r, 2 * r, 2 * r);
    }
    for (const ring of rings) {
      trace(ring.map(({ x, z }) => [x, z]));
      ctx.closePath();
      for (const width of [4, 2, 0.8]) {
        ctx.strokeStyle = "#ffffce";
        ctx.lineWidth = width;
        ctx.stroke();
      }
    }
    const map = new CanvasTexture(canvas);
    map.flipY = false;
    map.anisotropy = 8;
    return map;
  }
  const wide = document.createElement("canvas");
  wide.width = width;
  wide.height = depth;
  const far = wide.getContext("2d", { willReadFrequently: true })!;
  far.fillStyle = "#0000ff";
  far.fillRect(0, 0, width, depth);
  far.translate(-extent.left, -extent.top);
  // East Main Campus, including Leeds and the Engineering passage, sits
  // outside the inner 3 m canvas. Paint the same surveyed walks, plazas
  // and lawns there so those entries keep OSM width and geometry.
  paintCampusDistricts(far, owned, continuations, surveyWidth, surveyLines, plazaIds, greens);
  // East Main Campus has no perimeter pass, so surveyed walks keep the
  // full clip here, including ways the inner canvas leaves to perimeter.
  paintSurveyedWalks(far, roads, plazas, owned, paint, false);
  far.fillStyle = paint("concrete", "path");
  paintEntranceAprons(far);
  const clean = far.getImageData(0, 0, width, depth);
  const extraTrees = districtTrees(far);
  far.putImageData(clean, 0, 0);
  far.globalCompositeOperation = "multiply";
  for (const { x, z, crown } of extraTrees) {
    const shade = far.createRadialGradient(x, z, 0, x, z, crown);
    shade.addColorStop(0, "#ffff68");
    shade.addColorStop(1, "#ffffff");
    far.fillStyle = shade;
    far.fillRect(x - crown, z - crown, crown * 2, crown * 2);
  }
  const outer = new CanvasTexture(wide);
  outer.flipY = false;
  return { onPaving, finish, outer, extraTrees };
}

type Point = Node<"vec2">;

// Ease the taller west lawn blades into the adjoining walks, in world coordinates.
const quadLawn = (p: Point) => {
  const edge = smoothstep(vec2(69, 21), vec2(83, 32), abs(p.sub(vec2(-120, -1))));
  return float(1).sub(edge.x).mul(float(1).sub(edge.y));
};

/** What the painted masks hold at a point: red for paving, green for the kind
 * of surface, blue for shade. Both ground and grass read the same high-resolution
 * central mask. A vertex shader has no derivatives, so it must name a mip level. */
function coverage(inner: Texture | null, outer: Texture | null, level?: number) {
  const near = textureNode(inner ?? undefined),
    wide = textureNode(outer ?? undefined);
  const read = (map: typeof near, uv: Point) => {
    const sample = map.sample(uv);
    return (level === undefined ? sample : sample.level(float(level))).rgb;
  };
  return (p: Point) => {
    const uv = p.sub(vec2(left, top)).div(span);
    const far = p.sub(vec2(extent.left, extent.top)).div(vec2(width, depth));
    const edge = abs(uv.sub(0.5));
    const painted = mix(read(near, uv), read(wide, far), smoothstep(0.495, 0.5, maxNode(edge.x, edge.y)));
    // Past the survey the last row of paint would smear into stripes. Plain grass instead.
    const past = abs(far.sub(0.5));
    return mix(painted, vec3(0, 0, 1), smoothstep(0.494, 0.499, maxNode(past.x, past.y))) as Node<"vec3">;
  };
}
/** Tree shade on the ground, from the blue channel of the mask. */
const shaded = (blue: Node<"float">) => mix(vec3(0.5, 0.55, 0.72), vec3(1), blue);

/** Lawn, paths, roads and painted water on the ground, by the masks. */
const groundColor = (mask: Texture, outer: Texture, grass: Texture, paving: Texture) =>
  Fn(() => {
    const p = positionWorld.xz;
    const at = coverage(mask, outer);
    const m = at(p).toVar();
    // 5-tap rotated Gaussian filter eliminates 25 cm / 50 cm bilinear diamond
    // scallops on diagonal path edges while keeping field lines sharp.
    const taps = [
      [0.12, 0.29],
      [-0.12, -0.29],
      [-0.29, 0.12],
      [0.29, -0.12],
    ].map(([x, z]) => at(p.add(vec2(x, z))));
    const soft = m.mul(0.24).add(taps[0].add(taps[1]).add(taps[2]).add(taps[3]).mul(0.19)).toVar();
    const pathEdge = clampNode(fwidth(soft.r).mul(1.15), 0.075, 0.35);
    const paved = smoothstep(float(0.48).sub(pathEdge), float(0.48).add(pathEdge), soft.r).toVar();
    const blades = textureNode(grass);
    const closeup = blades.sample(p.div(3.2)).rgb;
    const turned = vec2(p.x.mul(0.8).add(p.y.mul(0.6)), p.y.mul(0.8).sub(p.x.mul(0.6)));
    const broad = blades.sample(turned.div(22)).rgb;
    // Flat color first. Broad patches of drier turf and soft mowing bands
    // carry the lawn, and single blades only show around the feet.
    const away = length(positionView).toVar();
    const near = float(1).sub(smoothstep(4, 30, away)).toVar();
    const drift = lumps(vec3(p.mul(0.034), 1)).mul(0.65).add(lumps(vec3(p.mul(0.13), 7)).mul(0.35)).toVar();
    const dry = smoothstep(0.5, 0.92, drift.add(broad.r.sub(0.2).mul(0.5)));
    const turf = mix(color(palette.grass), color(palette.dryGrass), dry.mul(0.75)).toVec3().toVar();
    const marks = m.g.sub(m.r);
    const field = smoothstep(0.03, 0.18, marks);
    const mow = mix(
      tanh(sin(p.y.mul(1.64).add(p.x.mul(0.12))).mul(3)).mul(0.035),
      tanh(sin(p.x.mul(0.55)).mul(5)).mul(0.075),
      field,
    );
    turf.mulAssign(mow.mul(float(1).sub(smoothstep(90, 260, away))).add(1));
    turf.mulAssign(mix(1, dot(closeup, vec3(0.4, 1, 0.2)).mul(1.35).add(0.8), near.mul(0.55).add(0.12)));
    turf.assign(mix(turf, vec3(0.78, 0.76, 0.62), smoothstep(0.19, 0.72, marks).mul(0.85)));
    turf.mulAssign(smoothstep(0.04, 0.45, soft.r).mul(-0.2).add(1));
    const slabs = textureNode(paving);
    const stone = slabs.sample(p.div(5)).rgb;
    // The smallest mip is the average color of the whole texture.
    const plain = slabs.sample(p.div(5)).level(float(12)).rgb;
    const value = soft.g.div(maxNode(soft.r, 0.01));
    const grain = mix(vec3(1), stone.div(plain), near.mul(0.4).add(0.16)).mul(drift.mul(0.12).add(0.94));
    const asphalt = mix(vec3(1), grain, 0.6).mul(color(palette.asphalt));
    const walk = grain.mul(color(palette.path)).mul(clampNode(value.mul(1.36), 0.7, 1.08));
    const path = mix(asphalt, walk, smoothstep(0.29, 0.49, value));
    const wet = float(1).sub(smoothstep(0.025, 0.09, soft.g)).mul(paved);
    const water = color(palette.water).mul(drift.mul(0.3).add(0.85));
    return mix(mix(turf, path, paved), water, wet).mul(shaded(soft.b));
  })();

const cols = span / 3 + (width - span) / 9,
  rows = span / 3 + (depth - span) / 9;
function vertex(i: number, n: number, origin: number, start: number) {
  const k = i - (start - origin) / 9;
  const apron = [0, 9, 18, 27, 36, 45, 165, 360, 900];
  const edge = Math.min(i, n - i);
  const distance = edge < 8 ? apron[8 - edge] - 9 * (8 - edge) : 0;
  return (
    start + k * 3 + Math.min(k, 0) * 6 + Math.max(k - span / 3, 0) * 6 + (i < n / 2 ? -distance : distance)
  );
}

export function campusSurface(elevationAt: Elevation, mask: Texture, loader: TextureLoader, outer: Texture) {
  // Fill the buffers of a plane this size directly. Its own values would all be replaced.
  const grid = new PlaneGeometry(width, depth);
  Object.assign(grid.parameters, { widthSegments: cols, heightSegments: rows });
  const stride = cols + 1;
  const points = new Float32Array(stride * (rows + 1) * 3),
    uv = new Float32Array(stride * (rows + 1) * 2),
    indices = new Uint32Array(cols * rows * 6);
  for (let i = 0, k = 0; i < stride * (rows + 1); i++) {
    const col = i % stride,
      row = Math.floor(i / stride);
    const x = vertex(col, cols, extent.left, left),
      z = vertex(row, rows, extent.top, top);
    points[3 * i] = x;
    points[3 * i + 1] = elevationAt(x, z);
    points[3 * i + 2] = z;
    uv[2 * i] = (x - left) / span;
    uv[2 * i + 1] = 1 - (z - top) / span;
    if (col === cols || row === rows) continue;
    for (const corner of [i, i + stride, i + 1, i + stride, i + stride + 1, i + 1]) indices[k++] = corner;
  }
  grid.setAttribute("position", new BufferAttribute(points, 3));
  grid.setAttribute("uv", new BufferAttribute(uv, 2));
  grid.setIndex(new BufferAttribute(indices, 1));
  vertexNormals(grid);
  const tile = (id: string) => {
    const texture = loader.load("./textures/" + id + ".webp");
    texture.wrapS = texture.wrapT = RepeatWrapping;
    texture.colorSpace = SRGBColorSpace;
    texture.anisotropy = 8;
    return texture;
  };
  const grass = tile("grass"),
    paving = tile("paving");
  const material = groundSurface({ map: mask }, groundColor(mask, outer, grass, paving));
  const surface = new Mesh(grid, material);
  surface.add(eastSkyline(elevationAt));
  surface.name = "core-ground";
  surface.receiveShadow = true;
  return surface;
}

/** Keep one patch of cut grass around the viewer. The patch wraps in world
 * space, with zero height at the seam so turning or walking never slides it.
 * Sample the terrain triangles directly for the foot of each tuft. */
export function lawnBlades(
  surface: Mesh<PlaneGeometry, MeshStandardMaterial>,
  mobile: boolean,
  outer: Texture | null = surface.material.map,
) {
  const points = surface.geometry.getAttribute("position");
  const heights = new Float32Array(points.count);
  for (let i = 0; i < points.count; i++) heights[i] = points.getY(i);
  const size = surface.geometry.parameters.widthSegments + 1;
  const elevation = new DataTexture(
    heights,
    size,
    surface.geometry.parameters.heightSegments + 1,
    RedFormat,
    FloatType,
  );
  elevation.needsUpdate = true;
  const positions = [],
    colors = [],
    centers = [];
  let seed = 734;
  const random = () => (seed = Math.imul(48271, seed) >>> 0) / 4294967296;
  const reach = 7;
  const count = mobile ? 9000 : 20000;
  for (let i = 0; i < count; i++) {
    const x = random() * 2 * reach,
      z = random() * 2 * reach;
    const shade = 0.74 + random() * 0.7;
    for (let j = 0; j < 3; j++) {
      const a = random() * Math.PI * 2;
      const dx = Math.sin(a),
        dz = Math.cos(a);
      const h = 0.026 + 0.052 * random();
      const r = 0.006 + random() * 0.006;
      positions.push(-dz * r, -0.009, dx * r, dz * r, -0.009, -dx * r, dx * h * 0.54, h, dz * h * 0.54);
      for (const brightness of [0.44, 0.47, 1.53]) {
        const k = brightness * shade;
        // Linear colors fit in [0, 0.5]. Store at twice their value
        // for precision, then restore the scale in the vertex shader.
        colors.push(Math.round(0.133 * k * 510), Math.round(0.207 * k * 510), Math.round(0.047 * k * 510));
        centers.push(x, z);
      }
    }
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new Float32BufferAttribute(positions, 3));
  geometry.setAttribute("color", new Uint8BufferAttribute(colors, 3, true));
  geometry.setAttribute("center", new Float32BufferAttribute(centers, 2));
  const at = coverage(surface.material.map, outer, 0);
  const tone = varyingProperty("vec3", "bladeTone");
  /** Height of the terrain triangle under a root, `q` metres from the corner of the fine grid. */
  const footing = (q: Point) => {
    const cell = vec2((left - extent.left) / 9, (top - extent.top) / 9)
      .add(q.div(9))
      .add(clampNode(q, 0, span).mul(2 / 9))
      .toVar();
    const corner = ivec2(floor(cell)).toVar();
    const f = fract(cell).toVar();
    const lower = f.x.add(f.y).lessThan(1);
    const base = corner.add(select(lower, ivec2(0, 0), ivec2(1, 1)));
    const weights = select(lower, f, vec2(1).sub(f.yx)).toVar();
    const height = (ij: Node<"ivec2">) => textureLoad(elevation, ij).r;
    return height(base)
      .mul(weights.x.oneMinus().sub(weights.y))
      .add(height(corner.add(ivec2(1, 0))).mul(weights.x))
      .add(height(corner.add(ivec2(0, 1))).mul(weights.y));
  };
  // The blades keep the light of the turf below, also in canopy shade.
  const blades = leaves({ side: DoubleSide }, tone, 0.04);
  withNodes(blades, {
    normalNode: transformNormalToView(vec3(0, 1, 0)),
    positionNode: Fn(() => {
      const position = positionGeometry;
      const offset = mod(attribute<"vec2">("center", "vec2").sub(cameraPosition.xz).add(reach), reach * 2)
        .sub(reach)
        .toVar();
      const root = cameraPosition.xz.add(offset).toVar();
      const mask = at(root).toVar();
      const field = smoothstep(0.03, 0.18, mask.g.sub(mask.r));
      const size = float(1)
        .sub(smoothstep(3.5, 7, length(offset)))
        .mul(float(1).sub(smoothstep(0.22, 0.48, mask.r)))
        .mul(field.mul(-0.56).add(1))
        .toVar();
      // Bend neighboring tips toward the same side and spread the
      // three blades of a tuft. Keep the maximum extent under 12 cm.
      const quad = quadLawn(root).toVar();
      const tip = step(0.0001, position.y).toVar();
      const rise = position.y.mul(tip);
      const spread = position.xz.mul(quad.mul(0.4).add(1)).add(vec2(0.38, 0.15).mul(rise).mul(quad));
      const y = position.y.mul(quad.mul(tip).mul(0.32).add(1));
      // Only the tip bends. The seam fade, paving mask and roots stay put.
      const gust = campusBreeze(root).toVar();
      const flex = y.mul(tip).mul(size);
      const flat = root.add(spread.mul(size)).add(gust.mul(flex).mul(0.27));
      const lift = footing(root.sub(vec2(left, top))).add(y.mul(size)).sub(dot(gust, gust).mul(flex).mul(0.04));
      const own = attribute<"vec3">("color", "vec3").mul(0.5);
      const turf = color(palette.grass).mul(mix(0.72, 1.12, tip));
      tone.assign(mix(own, turf, 0.82).mul(shaded(mask.b)));
      return vec3(flat.x, lift, flat.y);
    })(),
  });
  const mesh = new Mesh(geometry, blades);
  mesh.name = "cut-grass";
  mesh.frustumCulled = false;
  mesh.receiveShadow = true;
  const cull = grassVisibility(geometry, reach);
  function update(view: Volumes, eye: Vector3) {
    // All roots lie on triangles between these grid vertices, even on the bluff.
    let low = Infinity,
      high = -Infinity;
    const index = (q: number, start: number, origin: number) =>
      (q - origin) / 9 + (Math.min(span, Math.max(0, q - start)) * 2) / 9;
    const col = index(eye.x, left, extent.left),
      row = index(eye.z, top, extent.top);
    for (let z = Math.floor(row) - 3; z <= Math.ceil(row) + 3; z++) {
      for (let x = Math.floor(col) - 3; x <= Math.ceil(col) + 3; x++) {
        const y = heights[z * size + x];
        low = Math.min(low, y);
        high = Math.max(high, y);
      }
    }
    cull(view, eye, low, high);
  }
  return { mesh, update };
}
