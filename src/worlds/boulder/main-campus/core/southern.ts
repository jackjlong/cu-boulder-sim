import {
  centredBox,
  cornerBox,
  type Bucket,
  type Pt,
  type Bay,
  type Facade,
  addBox,
  addWalls,
  addHip,
  addSouthGable,
  mass,
  clipX,
  clipZ,
  pushBay,
  addOpenings,
  addDoors,
} from "./facade.ts";

export function southern(f: Facade): boolean {
  const {
    building,
    ring,
    mains,
    y0,
    datum,
    elevationAt,
    walls,
    tile,
    trim,
    doors,
    recesses,
    glass,
    frames,
  } = f;
  if (building.name !== "Imig Music") return false;
  // Split the teaching wing and theater roofs. A whole-footprint
  // cornice here would cross both the stair glazing and fly tower.
  const north = clipZ(ring, 273.8, "le");
  const west = clipX(clipZ(ring, 272.8, "ge"), 154, "le");
  for (const wing of [north, west]) mass(walls, tile, trim, wing, y0, datum - y0 + 9.25, 2.12);
  addWalls(walls, ring, y0 - 1, datum + 7.97);
  musicWing(walls, tile, trim, doors, glass, elevationAt);
  for (let i = 0; i < ring.length; i++) {
    const a = ring[i],
      b = ring[(i + 1) % ring.length];
    const x = (a.x + b.x) / 2,
      z = (a.z + b.z) / 2;
    if (x > 190 && z > 280) continue;
    if (x < 134.2 && z > 286 && z < 308) continue;
    if (z > 338) {
      // Teaching-wing south lights stay below the concert-hall eave.
      addOpenings(
        [
          { x: 128.8, z: 338.9 },
          { x: 152.6, z: 338.9 },
        ],
        datum,
        datum + 7.4,
        [],
        recesses,
        glass,
        datum + 1.11,
        frames,
        "standard",
        elevationAt,
      );
      continue;
    }
    addOpenings([a, b], datum, datum + 8.68, mains, recesses, glass, datum + 0.99, frames, "standard", elevationAt);
  }
  addDoors(doors, ring, datum, mains, trim, glass, elevationAt);
  return true;
}

function northArch(
  trim: Bucket,
  doors: Bucket,
  x: number,
  y0: number,
  z: number,
  w: number,
  h: number,
  ox: number,
  oz: number,
) {
  const along = ox === 0 ? 1 : 0;
  addBox(
    doors,
    {
      x: x - (along ? w / 2 : 0.1) + ox * 0.02,
      y: y0,
      z: z - (along ? 0.1 : w / 2) + oz * 0.02,
    },
    { x: along ? w : 0.2, y: 0, z: 0 },
    { x: 0, y: h * 0.62, z: 0 },
    { x: 0, y: 0, z: along ? 0.2 : w },
  );
  for (let i = 0; i < 10; i++) {
    const a0 = (i * Math.PI) / 10;
    const a1 = ((i + 1) * Math.PI) / 10;
    const r0 = w * 0.5;
    const r1 = w * 0.5 + 0.28;
    const p = (a: number, r: number) => ({
      x: x + Math.cos(a) * r * (along ? 1 : 0) + ox * 0.12,
      y: y0 + h * 0.62 + Math.sin(a) * r * 0.72,
      z: z + Math.cos(a) * r * (along ? 0 : 1) + oz * 0.12,
    });
    trim.face([p(a0, r0), p(a0, r1), p(a1, r1), p(a1, r0)], { x: ox, y: 0.2, z: oz });
  }
}

// The south extension and field elevation of Imig share a tall concert
// volume. Sizes are inferred from CU Music's two exterior views, fitted
// inside the existing OSM outline. Keep the original west and north walls.
function musicWing(
  walls: Bucket,
  tile: Bucket,
  trim: Bucket,
  doors: Bucket,
  glass: Bay[],
  grade: (x: number, z: number) => number,
) {
  const base = grade(162, 338.84);
  function block(bucket: Bucket, x: number, y: number, z: number, w: number, h: number, d: number) {
    centredBox(bucket, x, base + y, z, w, h, d);
  }
  function volume(x0: number, x1: number, z0: number, z1: number, h: number, rise: number) {
    const ring = [
      { x: x0, z: z0 },
      { x: x1, z: z0 },
      { x: x1, z: z1 },
      { x: x0, z: z1 },
    ];
    addWalls(walls, ring, base - 3.2, base + h);
    addSouthGable(tile, ring, base + h, rise, 0.15);
    for (const x of [x0, x1]) block(doors, x, h, z0 + (z1 - z0) / 2, 0.25, 0.17, z1 - z0 + 0.2);
  }
  // Teaching wing stays lower and tiled. The concert hall, fly tower and
  // recital rooms rise behind the Wardenburg stair curtain.
  volume(128.8, 152.7, 318.4, 338.92, 8.55, 1.72);
  volume(153, 175.8, 273.5, 338.98, 16.6, 2.35);
  volume(175.8, 184.1, 302.5, 338.79, 8.84, 1.32);
  volume(175.9, 191.2, 274.7, 286.6, 7.3, 1.24);
  volume(159, 181, 286, 319, 21.6, 1.55);
  volume(176, 190.6, 287, 328, 17.2, 1.85);
  volume(184, 199.08, 317.56, 338.72, 10.15, 1.62);
  volume(181, 197.32, 282.79, 311.92, 10.32, 1.72);
  function south(x: number, y: number, w: number, h: number, z: number) {
    block(trim, x, y, z, w + 0.34, h + 0.35, 0.245);
    pushBay(glass, x, base + y, z + 0.13, -1, 0, 0, -1, w, h, 1);
  }
  function east(z: number, y: number, w: number, h: number, x: number) {
    block(trim, x, y, z, 0.33, h + 0.37, w + 0.38);
    pushBay(glass, x + 0.18, base + y, z, 0, 1, -1, 0, w, h, 1);
  }
  // South arcade and the limestone stair curtain from CU Music's
  // Wardenburg photos. Keep the projecting glass inside z=339.55.
  block(doors, 164.3, 1.8, 339.07, 21.4, 3.8, 0.23);
  for (const x of [154, 157.7, 161.95, 166.2, 170.5, 175.2]) block(walls, x, 1.69, 339.1, 0.86, 4.13, 0.39);
  for (const x of [159.7, 164.13, 168.4, 172.92]) south(x, 1.53, 2.21, 2.78, 339.14);
  block(trim, 159.72, 9.35, 339.22, 6.15, 12.35, 0.42);
  block(trim, 159.72, 3.18, 339.28, 6.35, 0.42, 0.5);
  block(trim, 159.72, 2.62, 339.34, 6.45, 0.38, 0.52);
  pushBay(glass, 159.72, base + 9.35, 339.49, -1, 0, 0, -1, 5.35, 11.55, 1);
  for (const x of [158.05, 159.72, 161.39]) block(doors, x, 9.35, 339.5, 0.07, 11.45, 0.05);
  for (const y of [5.55, 7.55, 9.55, 11.55, 13.55]) block(doors, 159.72, y, 339.5, 5.35, 0.06, 0.05);
  for (const x of [164.45, 167.24, 170.03, 172.82])
    for (const h of [6.21, 12.7]) south(x, h, 1.06, 2.27, 339.04);
  // Teaching-wing chimneys from the Wardenburg expansion photos.
  for (const x of [136.4, 146.8]) {
    archedChimney(walls, trim, doors, x, 336.2, base + 8.15, 1.35, 1.22, 2.55);
  }
  for (const x of [138.2, 149.6]) {
    south(x, 2.15, 1.18, 2.05, 339.02);
    south(x, 5.35, 1.18, 2.05, 339.02);
  }
  south(192.4, 5.17, 3.73, 6.39, 338.86);
  for (const x of [177.65, 180.15, 182.65]) for (const y of [2.33, 5.81]) south(x, y, 1.25, 2.1, 338.99);
  south(155.89, 12.3, 1.04, 2.43, 339.04);
  for (const z of [321.09, 328.05, 335.01]) {
    block(trim, 199.23, 4.48, z, 0.61, 7.36, 3.92);
    east(z, 4.92, 3.33, 6.14, 199.43);
    for (const dz of [-0.82, 0.82]) block(doors, 199.48, 4.92, z + dz, 0.05, 6.05, 0.07);
    for (const y of [3.15, 4.92, 6.7]) block(doors, 199.48, y, z, 0.05, 0.07, 3.2);
  }
  for (const z of [285.01, 307.4]) east(z, 2.16, 2.16, 4.45, 197.64);
  // Field-facing entry pavilion and the south arched opening.
  block(walls, 197.85, 2.15, 313.55, 1.55, 4.3, 3.4);
  addSouthGable(
    tile,
    [
      { x: 196.9, z: 311.7 },
      { x: 199.15, z: 311.7 },
      { x: 199.15, z: 315.4 },
      { x: 196.9, z: 315.4 },
    ],
    base + 4.3,
    1.05,
    0.12,
  );
  east(313.55, 1.55, 1.85, 2.55, 198.85);
  northArch(trim, doors, 198.55, base, 284.55, 2.15, 3.55, 1, 0);
  // The lower roof and paired lights occupy the return between the east
  // rehearsal rooms. Keep the walking recess open.
  block(doors, 191.49, 0.54, 314.76, 0.14, 4.11, 4.91);
  for (const z of [313.7, 315.83]) east(z, 0.56, 1.67, 3.61, 191.51);
  block(trim, 191.51, 2.97, 314.76, 0.48, 0.46, 5.24);
  block(tile, 191.55, 3.29, 314.76, 0.63, 0.28, 5.29);
  for (const z of [284.98, 307.53]) east(z, 7.16, 1.58, 2.48, 197.51);
  // The central bays sit on a slight bow. Keep the upper row proud of
  // the curved wall instead of sinking back into the original footprint.
  block(walls, 198.2, 7.57, 296.62, 2.18, 3.65, 16.59);
  block(tile, 198.17, 9.53, 296.62, 2.73, 0.39, 16.84);
  for (let i = 0; i < 5; i++) east(290.18 + i * 2.96, 7.77, 1.05, 1.52, 199.34);
  // Recessed display bays and carved heads facing Farrand Field.
  block(walls, 198.41, 1.7, 296.62, 1.71, 8.21, 16.59);
  block(trim, 199.3, 5.63, 296.62, 0.47, 0.27, 16.93);
  for (let i = -2; i <= 2; i++) {
    block(trim, 199.32, 2.09, 296.62 + i * 3.21, 0.26, 6.98, 0.19);
    block(trim, 199.31, 5.34, 296.62 + i * 3.21, 0.43, 0.38, 0.56);
  }
  for (let i = -1.5; i < 2; i++) {
    const z = 296.62 + i * 3.21;
    block(trim, 199.34, 4.53, z, 0.22, 0.19, 2.7);
    for (let j = -2; j <= 2; j++) block(doors, 199.33, 4.97, z + j * 0.49, 0.12, 0.56, 0.35);
  }
  for (const z of [292, 296, 300, 304]) east(z, 14.37, 0.99, 2.12, 190.65);
  for (const z of [293, 298, 303, 308]) east(z, 18.94, 1.02, 1.96, 181.08);
}

function rect(x: number, z: number, w: number, d: number): Pt[] {
  return [
    { x: x - w / 2, z: z - d / 2 },
    { x: x + w / 2, z: z - d / 2 },
    { x: x + w / 2, z: z + d / 2 },
    { x: x - w / 2, z: z + d / 2 },
  ];
}

/** Klauder dovecote stack: sandstone shaft, arched vents, limestone cap. */
function archedChimney(
  walls: Bucket,
  trim: Bucket,
  doors: Bucket,
  x: number,
  z: number,
  y: number,
  w: number,
  d: number,
  h: number,
) {
  addBox(walls, { x: x - w / 2, y, z: z - d / 2 }, { x: w, y: 0, z: 0 }, { x: 0, y: h, z: 0 }, { x: 0, y: 0, z: d });
  cornerBox(trim, x - w / 2 - 0.12, y + h - 0.08, z - d / 2 - 0.12, w + 0.24, 0.22, d + 0.24);
  addHip(trim, rect(x, z, w + 0.18, d + 0.18), y + h + 0.12, 0.38, 0.08);
  const ventY = y + h - 1.55;
  const openings = w > 2.1 ? [-0.62, 0, 0.62] : [-0.38, 0.38];
  for (const dx of openings) {
    cornerBox(doors, x + dx - 0.22, ventY, z - d / 2 - 0.04, 0.44, 0.92, 0.12);
    cornerBox(doors, x + dx - 0.22, ventY, z + d / 2 - 0.08, 0.44, 0.92, 0.12);
    for (let i = 0; i < 8; i++) {
      const a0 = (i * Math.PI) / 8;
      const a1 = ((i + 1) * Math.PI) / 8;
      const p = (a: number, r: number, face: number) => ({
        x: x + dx + Math.cos(a) * r,
        y: ventY + 0.92 + Math.sin(a) * r * 0.72,
        z: z + face,
      });
      trim.face(
        [p(a0, 0.22, -d / 2 - 0.05), p(a0, 0.34, -d / 2 - 0.05), p(a1, 0.34, -d / 2 - 0.05), p(a1, 0.22, -d / 2 - 0.05)],
        { x: 0, y: 0.2, z: -1 },
      );
      trim.face(
        [p(a0, 0.22, d / 2 + 0.05), p(a1, 0.22, d / 2 + 0.05), p(a1, 0.34, d / 2 + 0.05), p(a0, 0.34, d / 2 + 0.05)],
        { x: 0, y: 0.2, z: 1 },
      );
    }
  }
}
