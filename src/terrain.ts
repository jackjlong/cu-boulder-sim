import { districtTrees, extent, width, depth, outerGrade, surfaces, works } from "./districts.ts";
import { eastSkyline, paintPerimeter, paintCrossing, perimeterRoads } from "./perimeter.ts";
import { paintBridgeAprons } from "./varsitySite.ts";
import type { Node } from "three/webgpu";
import {
  abs,
  clamp as clampNode,
  color,
  float,
  fwidth,
  length,
  max as maxNode,
  mix,
  positionView,
  positionWorld,
  smoothstep,
  texture as textureNode,
  vec2,
  vec3,
} from "three/tsl";
import { palette } from "./palette.ts";
import { SurfaceMaterial, concrete, createGrass, type Nodes } from "./surfaces/index.ts";
import { asphaltNodes, lawnNodes, mulchNodes, walkNodes } from "./surfaces/ground.ts";
import { kerbs, leedsPatch, paintLeeds } from "./leedsGround.ts";
import { vertexNormals } from "./normals.ts";
import { BufferAttribute, BufferGeometry, CanvasTexture, DoubleSide, Mesh, PlaneGeometry, type Texture } from "three";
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

/** Where blades of grass stand, read back from a painted map at every `step` pixels. */
function turfOf(data: Uint8ClampedArray, w: number, h: number, step: number) {
  const cols = w / step;
  const turf = new Uint8Array(cols * (h / step));
  for (let i = 0; i < turf.length; i++) {
    const k = 4 * (Math.floor(i / cols) * step * w + (i % cols) * step);
    // The green offset of a sports field shortens its grass.
    turf[i] = data[k] > 96 ? 0 : data[k + 1] - data[k] > 20 ? 110 : 255;
  }
  return turf;
}

/** Packed orthographic map. Red is path coverage, green is pavement
 * reflectance, blue stores contact shadows, including under tree crowns. */
export function groundsMap(
  roads: GeoCollection<LineProps>,
  plazas: GeoCollection<PlazaProps>,
  greens: GeoCollection<GreenProps>,
  fields: number[][][],
) {
  const size = 4096;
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
  const innerTurf = turfOf(bitmap, size, size, 2);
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
  const outerTurf = turfOf(clean.data, width, depth, 1);
  // Leeds has ground of its own, drawn ten times finer.
  const { x0, z0, x1, z1 } = leedsPatch;
  const near = document.createElement("canvas");
  near.width = (x1 - x0) * FINE;
  near.height = (z1 - z0) * FINE;
  const leeds = near.getContext("2d", { willReadFrequently: true })!;
  leeds.fillStyle = "#0000ff";
  leeds.fillRect(0, 0, near.width, near.height);
  leeds.setTransform(FINE, 0, 0, FINE, -x0 * FINE, -z0 * FINE);
  leeds.lineJoin = leeds.lineCap = "round";
  paintCampusDistricts(leeds, owned, continuations, surveyWidth, surveyLines, plazaIds, greens);
  paintSurveyedWalks(leeds, roads, plazas, owned, paint, false);
  paintLeeds(leeds);
  const leedsData = leeds.getImageData(0, 0, near.width, near.height).data;
  const patch = new CanvasTexture(near);
  patch.flipY = false;
  patch.anisotropy = 8;
  /** Green and blue tell lawn from mulch where nothing is paved. */
  const leedsTurf = new Uint8Array((near.width * near.height) / 4);
  for (let i = 0; i < leedsTurf.length; i++) {
    const w = near.width / 2;
    const k = 4 * (Math.floor(i / w) * 2 * near.width + (i % w) * 2);
    leedsTurf[i] = leedsData[k] < 96 && leedsData[k + 2] > 128 ? 255 : 0;
  }
  const inLeeds = (x: number, z: number) => x > x0 && z > z0 && x < x1 && z < z1;
  /** 1 on lawn, less on short sports turf, 0 on paving. */
  const turf = (x: number, z: number) => {
    if (inLeeds(x, z))
      return leedsTurf[Math.floor(((z - z0) * FINE) / 2) * (near.width / 2) + Math.floor(((x - x0) * FINE) / 2)] / 255;
    if (x >= left && z >= top && x < left + span && z < top + span)
      return innerTurf[Math.floor(((z - top) * scale) / 2) * (size / 2) + Math.floor(((x - left) * scale) / 2)] / 255;
    const i = Math.floor(x - extent.left),
      j = Math.floor(z - extent.top);
    return i < 0 || j < 0 || i >= width || j >= depth ? 1 : outerTurf[j * width + i] / 255;
  };
  return { onPaving, finish, outer, extraTrees, turf, patch };
}

/** Pixels per metre of the Leeds paint. */
const FINE = 10;

type Point = Node<"vec2">;

/** What the painted masks hold at a point: red for paving, green for the kind
 * of surface, blue for shade. */
function coverage(inner: Texture, outer: Texture) {
  const near = textureNode(inner),
    wide = textureNode(outer);
  return (p: Point) => {
    const uv = p.sub(vec2(left, top)).div(span);
    const far = p.sub(vec2(extent.left, extent.top)).div(vec2(width, depth));
    const edge = abs(uv.sub(0.5));
    const painted = mix(near.sample(uv).rgb, wide.sample(far).rgb, smoothstep(0.495, 0.5, maxNode(edge.x, edge.y)));
    // Past the survey the last row of paint would smear into stripes. Plain grass instead.
    const past = abs(far.sub(0.5));
    return mix(painted, vec3(0, 0, 1), smoothstep(0.494, 0.499, maxNode(past.x, past.y))) as Node<"vec3">;
  };
}

/** Lawn, walks, roads and painted water, blended by the masks. */
function groundNodes(at: (p: Point) => Node<"vec3">, reach: number, beds: boolean): Nodes {
  const lawn = lawnNodes(),
    walk = walkNodes(1.5, 0),
    asphalt = asphaltNodes();
  const p = positionWorld.xz;
  const m = at(p).toVar();
  // Five turned taps smooth the pixel steps on diagonal path edges while keeping field lines sharp.
  const taps = [
    [0.12, 0.29],
    [-0.12, -0.29],
    [-0.29, 0.12],
    [0.29, -0.12],
  ].map(([x, z]) => at(p.add(vec2(x * reach, z * reach)) as Point));
  const soft = m.mul(0.24).add(taps[0].add(taps[1]).add(taps[2]).add(taps[3]).mul(0.19)).toVar();
  const pathEdge = clampNode(fwidth(soft.r).mul(1.15), 0.075, 0.35);
  const paved = smoothstep(float(0.48).sub(pathEdge), float(0.48).add(pathEdge), soft.r).toVar();
  const marks = m.g.sub(m.r);
  const value = soft.g.div(maxNode(soft.r, 0.01));
  const pale = smoothstep(0.29, 0.49, value).toVar();
  const wet = float(1).sub(smoothstep(0.025, 0.09, soft.g)).mul(paved);
  // Painted lines on sports turf.
  const turf = mix(lawn.colorNode as Colour, vec3(0.62, 0.61, 0.55), smoothstep(0.19, 0.72, marks).mul(0.8));
  const tone = clampNode(value.mul(1.36), 0.7, 1.08);
  // Sealed and newer asphalt is darker than the rest.
  const worn = (asphalt.colorNode as Colour).mul(mix(0.62, 1, smoothstep(0.14, 0.21, value)));
  const path = mix(worn, (walk.colorNode as Colour).mul(tone), pale);
  if (beds) {
    const mulch = mulchNodes();
    const bed = smoothstep(0.42, 0.58, float(1).sub(soft.b)).toVar();
    return {
      colorNode: mix(mix(turf, path, paved), mulch.colorNode as Colour, bed),
      normalNode: mix(mix(lawn.normalNode as Colour, mix(asphalt.normalNode as Colour, walk.normalNode as Colour, pale), paved), mulch.normalNode as Colour, bed).normalize(),
      roughnessNode: float(0.92),
    };
  }
  // Sun shadows end 260 m out. Beyond that the painted ones carry on.
  const shade = mix(vec3(0.46, 0.5, 0.58), vec3(1), mix(1, soft.b, smoothstep(170, 250, length(positionView))));
  const colorNode = mix(mix(turf, path, paved), color(palette.water).mul(0.5), wet).mul(shade);
  const normalNode = mix(lawn.normalNode as Colour, mix(asphalt.normalNode as Colour, walk.normalNode as Colour, pale), paved).normalize();
  return { colorNode, normalNode, roughnessNode: mix(mix(float(0.95), float(0.88), paved), float(0.2), wet) };
}
type Colour = Node<"vec3">;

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

export function campusSurface(elevationAt: Elevation, mask: Texture, outer: Texture) {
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
    // The fine ground at Leeds lies over this one, which drops out of its way.
    const covered = x > leedsPatch.x0 && z > leedsPatch.z0 && x < leedsPatch.x1 && z < leedsPatch.z1;
    points[3 * i + 1] = elevationAt(x, z) - (covered ? 4 : 0);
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
  const material = new SurfaceMaterial("ground", {}, groundNodes(coverage(mask, outer), 1, false));
  const surface = new Mesh(grid, material);
  surface.add(eastSkyline(elevationAt));
  surface.name = "core-ground";
  surface.receiveShadow = true;
  return surface;
}

/** Measured ground around Leeds on a 1 m grid, with its kerbs. */
export function leedsSurface(elevationAt: Elevation, mask: Texture) {
  const { x0, z0, x1, z1, columns, rows: deep } = leedsPatch;
  const grid = new PlaneGeometry(x1 - x0, z1 - z0, columns - 1, deep - 1);
  const points = grid.getAttribute("position") as BufferAttribute;
  for (let i = 0; i < points.count; i++) {
    const x = x0 + (i % columns),
      z = z0 + Math.floor(i / columns);
    points.setXYZ(i, x, elevationAt(x, z), z);
  }
  vertexNormals(grid);
  const painted = textureNode(mask);
  const at = (p: Point) => painted.sample(p.sub(vec2(x0, z0)).div(vec2(x1 - x0, z1 - z0))).rgb as Node<"vec3">;
  const surface = new Mesh(grid, new SurfaceMaterial("ground", { name: "leeds-ground" }, groundNodes(at, 0.18, true)));
  surface.name = "leeds-ground";
  surface.receiveShadow = true;

  // Kerb stones follow the ground every half metre.
  const position: number[] = [],
    index: number[] = [];
  for (const line of kerbs) {
    const spots: [number, number][] = [];
    for (let i = 1; i < line.length; i++) {
      const [ax, az] = line[i - 1],
        [bx, bz] = line[i];
      const parts = Math.max(1, Math.round(Math.hypot(bx - ax, bz - az) / 0.5));
      for (let t = i === 1 ? 0 : 1; t <= parts; t++) spots.push([ax + ((bx - ax) * t) / parts, az + ((bz - az) * t) / parts]);
    }
    spots.forEach(([x, z], i) => {
      const a = spots[Math.max(0, i - 1)],
        b = spots[Math.min(spots.length - 1, i + 1)];
      const long = Math.hypot(b[0] - a[0], b[1] - a[1]);
      const nx = ((b[1] - a[1]) / long) * 0.08,
        nz = (-(b[0] - a[0]) / long) * 0.08;
      const y = elevationAt(x, z);
      const row = position.length / 3;
      // Foot, shoulder, shoulder, foot. The top corners are eased by a narrow chamfer.
      for (const [side, h] of [[1.25, -0.2], [1, 0.11], [0.8, 0.13], [-0.8, 0.13], [-1, 0.11], [-1.25, -0.2]])
        position.push(x + nx * side, y + h, z + nz * side);
      if (i) for (let k = 0; k < 5; k++) index.push(row + k - 6, row + k - 5, row + k, row + k, row + k - 5, row + k + 1);
      // Close both ends.
      if (i === 0 || i === spots.length - 1) for (let k = 1; k < 5; k++) index.push(row, row + k, row + k + 1);
    });
  }
  const stones = new BufferGeometry();
  stones.setAttribute("position", new BufferAttribute(new Float32Array(position), 3));
  stones.setIndex(index);
  const flat = stones.toNonIndexed();
  flat.computeVertexNormals();
  const kerb = new Mesh(flat, concrete({ color: 0xaea08f, boards: false, side: DoubleSide }));
  kerb.name = "leeds-kerbs";
  kerb.castShadow = kerb.receiveShadow = true;
  surface.add(kerb);
  return surface;
}

/** Blades of mown grass near the eye, standing on the drawn ground. */
export function lawnBlades(surface: Mesh<PlaneGeometry>, leeds: Mesh<PlaneGeometry>, turf: (x: number, z: number) => number) {
  const patch = leeds.geometry.getAttribute("position");
  const points = surface.geometry.getAttribute("position");
  const { widthSegments } = surface.geometry.parameters;
  const heights = new Float32Array(points.count);
  for (let i = 0; i < points.count; i++) heights[i] = points.getY(i);
  const stride = widthSegments + 1;
  const cell = (q: number, start: number, origin: number) =>
    (q - origin) / 9 + (Math.min(span, Math.max(0, q - start)) * 2) / 9;
  /** Height of the terrain triangle at a point inside the survey. */
  const height = (x: number, z: number) => {
    const { x0, z0, x1, z1, columns } = leedsPatch;
    if (x > x0 && z > z0 && x < x1 && z < z1) {
      const i = Math.floor(x - x0),
        k = Math.floor(z - z0) * columns + i;
      const a = x - x0 - i,
        b = (z - z0) % 1;
      return a + b < 1
        ? patch.getY(k) * (1 - a - b) + patch.getY(k + 1) * a + patch.getY(k + columns) * b
        : patch.getY(k + columns + 1) * (a + b - 1) + patch.getY(k + columns) * (1 - a) + patch.getY(k + 1) * (1 - b);
    }
    const u = Math.min(cols - 1.001, Math.max(0, cell(x, left, extent.left))),
      v = Math.min(rows - 1.001, Math.max(0, cell(z, top, extent.top)));
    const i = Math.floor(u),
      j = Math.floor(v);
    const a = u - i,
      b = v - j;
    const k = j * stride + i;
    return a + b < 1
      ? heights[k] * (1 - a - b) + heights[k + 1] * a + heights[k + stride] * b
      : heights[k + stride + 1] * (a + b - 1) + heights[k + stride] * (1 - a) + heights[k + 1] * (1 - b);
  };
  return createGrass({ height, cover: turf });
}
