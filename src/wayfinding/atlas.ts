import { buffPool } from "../halls/recCenter.ts";
import { sites as districts, surfaces, works, continuationTails, osmNumber, pathLength } from "../districts.ts";
import { hillCrossings, hillPaths, hillRings, hillRoads, mapArea, mapDeep, mapWide } from "../hill/ways.ts";
import { basinRing } from "../trumbo.ts";
import { historicRings } from "../historic.ts";
import { northRings } from "../north.ts";
import { franklinField, perimeterRoads } from "../perimeter.ts";
import { roads } from "../campus.ts";
import { folsomOutline, folsomNorth, folsomPitch } from "../folsom.ts";
import { lakeOutline, bridgeEnds, paintBridgeAprons } from "../varsitySite.ts";
import { sewallHall, sewallField, sewallCourt } from "../sewall.ts";
import farrand from "../../data/processed/boulder/main-campus/core/farrand.json" with { type: "json" };
import { coreBuildings } from "../worlds/boulder/main-campus/core/footprints.ts";
import buildingCodes from "../../data/processed/boulder/codes.json" with { type: "json" };
import plazasRaw from "../../data/processed/boulder/main-campus/grounds/plazas.geojson?raw";
import greensRaw from "../../data/processed/boulder/main-campus/grounds/greens.geojson?raw";
import type { GeoCollection, GreenProps, PlazaProps } from "../worlds/boulder/main-campus/grounds/types.ts";

// The drawing of the campus from above that both maps share. It is worked out once as a list of strokes in metres, so
// the big map can draw it sharp at any scale. The small map uses one picture of it.

/** Colors of the maps, from the same dark teal as the rest of the interface. */
export const ink = {
  land: "#193536",
  lawn: "#2c5a4b",
  water: "#2f7796",
  parking: "#223f40",
  street: "#648079",
  path: "#446a62",
  hall: "#c39a78",
  other: "#41595a",
  edge: "#4b382e",
  works: "#6d4a38",
  bronze: "#665338",
  bridge: "#e8d3ab",
};

const codes = new Set(Object.values(buildingCodes));
const plazas = JSON.parse(plazasRaw) as GeoCollection<PlazaProps>;
const lawns = JSON.parse(greensRaw) as GeoCollection<GreenProps>;
const bronze = northRings[0].map(({ x, z }) => [x, z]);
const theater = historicRings.map((r) => r.map(({ x, z }) => [x, z]));

type Paint = (ctx: CanvasRenderingContext2D) => void;
const outline = (line: number[][]) => {
  const path = new Path2D();
  for (const [x, z] of line) path.lineTo(x, z);
  return path;
};

function strokes() {
  const steps: Paint[] = [];
  function fillArea(ring: number[][], color: string) {
    const path = outline(ring);
    path.closePath();
    steps.push((ctx) => {
      ctx.fillStyle = color;
      ctx.fill(path);
    });
  }
  function strokeLine(line: number[][], widthM: number, color: string, dash?: number[]) {
    const path = outline(line);
    steps.push((ctx) => {
      ctx.lineCap = dash ? "butt" : "round";
      ctx.setLineDash(dash ?? []);
      ctx.strokeStyle = color;
      ctx.lineWidth = widthM;
      ctx.stroke(path);
    });
  }
  const strokeCrossing = (line: number[][], widthM: number) => strokeLine(line, widthM, pathInk, [0.7, 0.65]);
  for (const r of surfaces.fields) fillArea(r, ink.lawn);
  for (const r of surfaces.water) fillArea(r, ink.water);
  for (const r of surfaces.parking) fillArea(r, ink.parking);
  // Surveyed lawns sit above district parking so Main Campus turf keeps
  // the OSM green rings. Athletic pitches stay with the field fill.
  for (const { geometry, properties } of lawns.features) {
    if (properties.kind === "field") continue;
    fillArea((geometry.coordinates as number[][][])[0], ink.lawn);
  }
  for (const ring of [farrand.ring, sewallField, folsomPitch, franklinField.ring]) fillArea(ring, ink.lawn);
  const extended = new Set(perimeterRoads.map((r) => "way/" + r.id));
  // Grounds is the Main Campus survey. District streets keep a way only when
  // they continue past the campus clip, so the same OSM id is not stroked twice.
  const groundsLength = new Map<number, number>();
  const groundsWidth = new Map<number, number>();
  const surveyLines = new Map<number, number[][][]>();
  for (const { geometry, properties } of roads.features) {
    const id = osmNumber(properties.osm_id);
    const line = (geometry.coordinates as number[][]).map(([x, z]) => [x, z]);
    groundsLength.set(id, (groundsLength.get(id) ?? 0) + pathLength(line));
    groundsWidth.set(id, properties.width_m);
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
  const owned = new Set<number>();
  for (const { id } of perimeterRoads) if (id > 0) owned.add(id);
  for (const id of groundsLength.keys()) owned.add(id);
  const streetInk = ink.street;
  const pathInk = ink.path;
  // Districts keep off-campus tails. Surveyed grounds then restore Main
  // Campus vertices and OSM widths, matching the walkable terrain paint.
  for (const pass of ["road", "path", "crossing"] as const) {
    for (const { id, line, width, kind } of surfaces.streets) {
      if (kind !== pass || plazaIds.has(id)) continue;
      const widthM = groundsWidth.get(id) ?? width;
      const tone = pass === "road" ? streetInk : pathInk;
      if (continuations.has(id)) {
        for (const tail of continuationTails(line, surveyLines.get(id) ?? [])) {
          if (pass === "crossing") strokeCrossing(tail, Math.max(3, widthM));
          else strokeLine(tail, widthM, tone);
        }
        continue;
      }
      if (owned.has(id)) continue;
      if (pass === "crossing") strokeCrossing(line, Math.max(3, widthM));
      else strokeLine(line, widthM, tone);
    }
  }
  for (const { line, width, kind } of perimeterRoads) {
    if (kind === "crossing") continue;
    strokeLine(line, width, kind === "street" || kind === "broadway" ? streetInk : pathInk);
  }
  for (const pass of ["street", "path"] as const) {
    for (const { geometry, properties } of roads.features) {
      const street = properties.class === "street" || properties.class === "arterial";
      if (street !== (pass === "street")) continue;
      if (
        properties.footway === "crossing" ||
        properties.osm_id === "way/46198142" ||
        extended.has(properties.osm_id)
      )
        continue;
      strokeLine(geometry.coordinates as number[][], properties.width_m, street ? streetInk : pathInk);
    }
  }
  for (const { geometry } of plazas.features)
    fillArea((geometry.coordinates as number[][][])[0], pathInk);
  for (const { geometry, properties } of roads.features) {
    if (properties.tunnel || properties.footway !== "crossing" || extended.has(properties.osm_id)) continue;
    strokeCrossing(geometry.coordinates as number[][], properties.width_m);
  }
  for (const { line, width, kind } of perimeterRoads) {
    if (kind !== "crossing") continue;
    strokeCrossing(line, width);
  }
  for (const { line, width } of hillRoads) strokeLine(line, width, streetInk);
  for (const { line, width } of hillPaths) strokeLine(line, width, pathInk);
  for (const { line, width } of hillCrossings) strokeCrossing(line, width);
  for (const ring of hillRings) fillArea(ring, ink.other);
  // Match the walkable paving that OSM centerlines leave short of a door.
  for (const [x, z, w, d] of [
    [-89, 135, 45, 36],
    [-43.1, -14.3, 16.2, 26.6],
    [256.35, 221.28, 4.3, 13.4],
    [247, 221.5, 23, 10.5],
    [489, 437, 26, 12],
    [87.09, -99.15, 26.9, 9.3],
    [-164, 149.65, 2.88, 26.5],
    [-169.5, 146.5, 13.88, 5.6],
    [398.1, 291.45, 28.5, 12.4],
    [152, 338, 21, 7],
    [119.05, 262.35, 14.4, 4.5],
    [89.1, 98.5, 10.4, 4.7],
    [95.7, 101.6, 3.7, 8.1],
    [37.1, 277.1, 10.6, 6.2],
    [43.9, 252.8, 6.4, 5.1],
    [-82.2, 238.6, 4.5, 4.5],
    [-3, -179.3, 6, 10.6],
    [-67, -204.58, 9, 4.15],
    [-180, -120, 35, 9],
    [-165.3, -115, 5.5, 13],
    [-85.1, 238.55, 62.1, 10.7],
    [-64, 247, 4.5, 4.6],
    [-86.2, 252.4, 8.1, 3.8],
    [307.4, 34.55, 60.2, 8.3],
    [602.1, 247.7, 12.2, 15.2],
    [762.2, 141.35, 6.6, 7.15],
  ])
    fillArea([[x, z], [x + w, z], [x + w, z + d], [x, z + d]], pathInk);
  for (const [x0, z0, x1, z1] of [
    [271.19, -3.52, 260.95, 2.83],
    [293.32, 18.55, 290.12, 30.52],
    [311.83, 27.41, 310.06, 35.43],
    [363.48, 28.68, 371.28, 31.53],
    [379.63, 21.55, 383.68, 27.41],
    [401.63, -0.13, 404.61, 8.86],
    [446.77, -45.58, 450.49, -45.05],
    [450.52, -109.38, 454.96, -109.23],
  ] as const) {
    strokeLine([[x0, z0], [x1, z1]], 3.2, pathInk);
  }
  for (const b of districts) fillArea(b.ring, b.district ? ink.hall : ink.other);
  for (const r of works) fillArea(r, ink.works);
  // Houses around the campus have no building code, and stay in the background.
  for (const { ring, name } of coreBuildings) {
    fillArea(ring, codes.has(name) ? ink.hall : ink.other);
    strokeLine([...ring, ring[0]], 0.8, ink.edge);
  }
  fillArea(sewallHall.ring, ink.hall);
  fillArea(sewallCourt, ink.lawn);
  fillArea(folsomOutline, ink.hall);
  fillArea(folsomNorth, ink.hall);
  for (const outline of theater) fillArea(outline, ink.hall);
  fillArea(basinRing, ink.water);
  fillArea(buffPool, ink.water);
  fillArea(bronze, ink.bronze);
  fillArea(lakeOutline, ink.water);
  steps.push((ctx) => {
    ctx.fillStyle = pathInk;
    paintBridgeAprons(ctx);
  });
  // Walkable deck is 3.88 m across, wider than the 1.8 m OSM centerline.
  strokeLine(bridgeEnds, 3.88, ink.bridge);
  return steps;
}

let steps: Paint[] | undefined;
/** Draws the campus in metres, on a canvas that is already moved and scaled. */
export function paintCampus(ctx: CanvasRenderingContext2D) {
  steps ??= strokes();
  ctx.save();
  ctx.lineJoin = "round";
  for (const step of steps) step(ctx);
  ctx.restore();
}

/** One picture of the whole area, a pixel for each metre. */
export function campusPicture() {
  const canvas = document.createElement("canvas");
  canvas.width = mapWide;
  canvas.height = mapDeep;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = ink.land;
  ctx.fillRect(0, 0, mapWide, mapDeep);
  ctx.translate(-mapArea.left, -mapArea.top);
  paintCampus(ctx);
  return canvas;
}
