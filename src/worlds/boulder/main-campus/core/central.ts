import {
  centredBox as box,
  addBox,
  addHip,
  addPyramid,
  addWalls,
  addDoors,
  addOpenings,
  pushBay,
  type Bucket,
  type Facade,
} from "./facade.ts";

export function central(f: Facade): boolean {
  switch (f.building.name) {
    case "Ekeley Sciences Building":
      ekeley(f);
      break;
    case "Ketchum Arts and Sciences Building":
      ketchum(f);
      break;
    case "Lucile Berkeley Buchanan Building":
      buchanan(f);
      break;
    default:
      return false;
  }
  addDoors(
    f.doors,
    f.ring,
    f.datum,
    f.building.entrances.filter((e) => e.kind !== "service"),
    f.trim,
    f.glass,
    f.elevationAt,
  );
  return true;
}

function roof(b: Bucket, x: number, z: number, w: number, d: number, y: number, h: number, pyramid = false) {
  const ring = [
    { x: x - w / 2, z: z - d / 2 },
    { x: x + w / 2, z: z - d / 2 },
    { x: x + w / 2, z: z + d / 2 },
    { x: x - w / 2, z: z + d / 2 },
  ];
  (pyramid ? addPyramid : addHip)(b, ring, y, h, 0.52);
}

// A facade can straddle a door vertex. Follow the line through both ends
// to keep the trim close to the masonry, even on slightly skewed wings.
// u is world X along a north or south wall and Z on an east or west wall.
function front(f: Facade, i: number, span = 1) {
  const a = f.ring[i % f.ring.length],
    b = f.ring[(i + span) % f.ring.length];
  const len = Math.hypot(b.x - a.x, b.z - a.z),
    ax = (b.x - a.x) / len,
    az = (b.z - a.z) / len;
  const alongX = Math.abs(ax) > 0.7;
  function pt(u: number, y: number, d: number) {
    const t = alongX ? (u - a.x) / ax : (u - a.z) / az;
    return { x: a.x + ax * t + az * d, y, z: a.z + az * t - ax * d };
  }
  function panel(bucket: Bucket, u: number, y: number, w: number, h: number, depth = 0.14, start = -0.03) {
    const p = pt(u, y - h / 2, start);
    addBox(
      bucket,
      { ...p, x: p.x - (ax * w) / 2, z: p.z - (az * w) / 2 },
      { x: ax * w, y: 0, z: az * w },
      { x: 0, y: h, z: 0 },
      { x: az * (depth - start), y: 0, z: -ax * (depth - start) },
    );
  }
  function pane(u: number, y: number, w: number, h: number, sill = true) {
    function bay(
      group: Facade["glass"],
      cy: number,
      offset: number,
      width: number,
      height: number,
      d: number,
    ) {
      const p = pt(u, cy, offset);
      pushBay(group, p.x, p.y, p.z, ax, az, -az, ax, width, height, d);
    }
    bay(f.recesses, y, 0.038, w + 0.19, h + 0.18, 0.114);
    bay(f.glass, y, 0.108, w, h, 1);
    if (sill) bay(f.frames, y - h / 2 - 0.11, 0.095, w + 0.35, 0.15, 0.25);
  }
  function arch(u: number, y: number, r: number, band: number, relief = false) {
    const n = { x: az, y: 0, z: -ax };
    const point = (angle: number, radius: number, d: number) =>
      pt(u + Math.cos(angle) * radius, y + Math.sin(angle) * radius, d);
    const count = r > 1.5 ? 14 : 8;
    for (let k = 0; k < count; k++) {
      const l = (k * Math.PI) / count,
        t = ((k + 1) * Math.PI) / count;
      f.doors.face([pt(u, y, 0.085), point(l, r, 0.085), point(t, r, 0.085)], n);
      function course(bucket: Bucket, inner: number, outer: number, d: number) {
        bucket.face([point(l, inner, d), point(t, inner, d), point(t, outer, d), point(l, outer, d)], n);
      }
      course(f.trim, r, r + band, 0.174);
      if (relief) {
        // Reveal and shadow line around the pale cut-stone molding.
        course(f.slate, r + band * 0.81, r + band, 0.177);
        course(f.slate, r - band * 0.37, r + band * 0.16, 0.181);
        if (r > 2) {
          course(f.slate, r - 0.47, r - 0.34, 0.118);
          if (k % 2 === 1)
            f.slate.face(
              [
                point(l - 0.024, 0.13, 0.119),
                point(l + 0.024, 0.13, 0.119),
                point(l + 0.014, r - 0.38, 0.119),
                point(l - 0.014, r - 0.38, 0.119),
              ],
              n,
            );
        }
      }
    }
  }
  function lantern(u: number, y: number) {
    panel(f.doors, u, y, 0.42, 0.63, 0.204);
    panel(f.trim, u, y, 0.29, 0.46, 0.224);
    panel(f.doors, u, y + 0.37, 0.52, 0.11, 0.224);
  }
  return { pane, panel, arch, lantern };
}
function shell(f: Facade, material: Bucket, eave: number, custom: number[], skipCornice?: number) {
  addWalls(material, f.ring, f.y0 - 0.7, eave);
  f.ring.forEach((a, i) => {
    const b = f.ring[(i + 1) % f.ring.length],
      l = Math.hypot(b.x - a.x, b.z - a.z);
    if (l < 0.35) return;
    const u = Math.abs(b.x - a.x) > Math.abs(b.z - a.z) ? (a.x + b.x) / 2 : (a.z + b.z) / 2;
    if (i !== skipCornice) front(f, i).panel(f.trim, u, eave - 0.15, l, 0.32, 0.32);
    if (!custom.includes(i))
      addOpenings(
        [a, b],
        f.datum,
        eave - 0.38,
        f.building.entrances,
        f.recesses,
        f.glass,
        f.datum + 1.06,
        f.frames,
        "standard",
        f.elevationAt,
      );
  });
}

// North ribbon and rooftop plant across the quad. The gabled east and
// west ends flank a taller lab block. South entrance treatment inferred.
function ekeley(f: Facade) {
  const y = f.datum,
    e = y + 12.24;
  shell(f, f.walls, e, [0, 1, 13, 8, 20, 11, 17]);
  roof(f.tile, -80.51, 63.11, 39.1, 54.05, e, 2.81);
  roof(f.tile, -45.71, 81.9, 23.6, 16.19, e + 0.02, 1.98);
  roof(f.tile, -33.52, 81.9, 2.45, 10.45, e + 0.05, 0.6);
  for (const [x, w, d, z] of [
    [-108.4, 18.51, 33.1, 58.54],
    [-52.12, 18.58, 45.4, 64.94],
    [-106.91, 15.72, 6.8, 77.4],
  ]) {
    roof(f.tile, x, z, w, d, e + 0.04, 2.12);
  }
  const north = front(f, 13);
  north.panel(f.trim, -80.5, y + 8.37, 38.67, 0.73, 0.21);
  north.panel(f.slate, -80.5, y + 10.15, 38.35, 2.91, 0.056);
  for (let i = 0; i < 19; i++) north.pane(-98.5 + i * 2, y + 10.15, 1.73, 2.56, false);
  for (const u of [-91.5, -69.5]) {
    north.panel(f.trim, u, y + 3.75, 1.91, 8.62, 0.058);
    for (const v of [1.58, 5.83]) north.pane(u, y + v, 1.49, 3.08, false);
  }
  for (const [i, x] of [
    [11, -108.6],
    [17, -48.84],
  ]) {
    const wing = front(f, i);
    for (const dx of [-3.46, 0, 3.46]) {
      wing.panel(f.trim, x + dx, y + 6.48, 2.43, 9.75, 0.067);
      for (const h of [3, 6.42, 9.87]) wing.pane(x + dx, y + h, 2.04, 2.62, false);
    }
  }
  for (const [idx, x] of [
    [8, -119.12],
    [20, -41.08],
  ]) {
    const end = front(f, idx),
      z = 52.36;
    const h = e + 2.81,
      top = h + 2.46;
    const back = x + (idx === 8 ? 9 : -9);
    box(f.walls, (x + back) / 2, e + 1.35, z, 9, 2.92, 8.71);
    const apex = { x, y: top, z },
      left = { x, y: h, z: z - 4.355 },
      right = { x, y: h, z: z + 4.355 };
    f.walls.face([left, right, apex], { x: idx === 8 ? -1 : 1, y: 0, z: 0 });
    f.walls.face(
      [left, right, apex].map((p) => ({ ...p, x: back })),
      { x: idx === 8 ? 1 : -1, y: 0, z: 0 },
    );
    for (const edge of [left, right])
      f.tile.face([edge, apex, { ...apex, x: back }, { ...edge, x: back }], { x: 0, y: 1, z: 0 });
    for (const u of [-2.13, 2.13]) {
      for (const v of [2.1, 5.72, 9.34]) end.pane(z + u, y + v, 1.55, 2.21);
    }
    end.arch(z, h - 0.39, 0.77, 0.18);
    end.panel(f.trim, z, h - 0.49, 1.9, 0.19);
  }
  const south = front(f, 0, 2);
  for (const s of [-1, 1]) {
    for (const dx of [4.1, 7.21, 10.32, 13.43, 16.54]) {
      const u = -80.47 + s * dx;
      south.panel(f.trim, u, y + 6.48, 2.37, 10.04, 0.047);
      for (const h of [2.82, 6.4, 9.99]) south.pane(u, y + h, 2.08, 2.7, false);
    }
    south.panel(f.rose, -80.47 + s * 1.98, y + 5.9, 0.54, 12.21, 0.172);
    box(f.walls, -80.47 + s * 17.6, e + 1.96, 49, 2.57, 5.55, 2.3);
    box(f.trim, -80.47 + s * 17.6, e + 4.59, 49, 2.91, 0.35, 2.51);
    for (const offset of [-0.69, 0, 0.69])
      box(f.doors, -80.47 + s * 17.6 + offset, e + 3.93, 47.83, 0.37, 0.65, 0.12);
    roof(f.tile, -80.47 + s * 17.6, 49, 2.58, 2.28, e + 4.77, 0.56, true);
  }
  south.panel(f.trim, -80.47, y + 3.51, 4.76, 0.31, 0.213);
  for (const h of [6.4, 9.99]) south.pane(-80.47, y + h, 2.43, 2.7);
}
// Ketchum's raised reading-room windows, narrow lower lights and stone
// spandrels repeat along the recessed center of the H-shaped plan.
function ketchum(f: Facade) {
  const y = f.elevationAt(54.3, 60.4),
    e = y + 12.88;
  shell(f, f.walls, e, [0, 3, 4, 5, 6, 7, 8, 11, 12, 17, 18, 19, 20, 21, 22, 25]);
  roof(f.tile, 54.14, 68.66, 45.55, 16.89, e, 2.47);
  for (const x of [26.19, 82.27]) roof(f.tile, x, 68.51, 12.95, 30.11, e + 0.04, 2.55);
  for (const [i, c] of [
    [11, 54.3],
    [25, 53.96],
  ]) {
    for (const s of [-1, 1]) {
      const wing = front(f, s === (i === 11 ? 1 : -1) ? i + 1 : i);
      for (let k = 1; k <= 4; k++) {
        const u = c + s * k * 4.75;
        wing.panel(f.trim, u, y + 6.21, 4.09, 4.29, 0.061);
        wing.pane(u, y + 6.21, 3.27, 3.71);
        wing.pane(u, y + 10.57, 2.66, 2.17);
        for (const sign of [-1, 1]) wing.pane(u + sign * 0.94, y + 2.22, 1.13, 1.96);
      }
    }
    // The two segments meet at a slight angle. Fit the door trim to that vertex.
    const portal = front(f, i);
    portal.panel(f.trim, c, y + 3.81, 4.33, 0.72, 0.188);
    for (const dir of [-1, 1]) portal.panel(f.trim, c + dir * 1.58, y + 1.62, 0.51, 3.88, 0.149);
    portal.pane(c, y + 6.21, 3.27, 3.71);
    portal.pane(c, y + 10.57, 2.66, 2.17);
  }
  for (const [idx, x, z] of [
    [5, 18.5, 68.56],
    [19, 90.1, 69.03],
  ]) {
    const door = front(f, idx, 2);
    roof(f.tile, x, 68.6, 3.83, 5.21, e + 0.09, 1.27, true);
    const lintel = f.elevationAt(f.ring[idx].x, z) + 3.53;
    const top = y + 12.03;
    door.panel(f.trim, z, (lintel + top) / 2, 3.42, top - lintel, 0.078);
    door.panel(f.trim, z, lintel, 3.72, 0.41, 0.191);
    door.pane(z, (lintel + y + 8.12) / 2, 2.47, y + 7.21 - lintel);
    door.pane(z, y + 10.28, 2.47, 3.18);
    for (const wingIndex of [idx - 2, idx + 3]) {
      const wing = front(f, wingIndex);
      const centerZ = (f.ring[wingIndex].z + f.ring[wingIndex + 1].z) / 2;
      for (const d of [-2.46, 2.46]) {
        wing.panel(f.trim, centerZ + d, y + 6.23, 4, 4.27, 0.077);
        for (const h of [2.36, 6.23, 10.28]) wing.pane(centerZ + d, y + h, 3.26, h === 6.23 ? 3.68 : 2.21);
      }
    }
  }
}

function buchanan(f: Facade) {
  const y = f.datum,
    e = y + 11.83;
  shell(f, f.walls, e, [2, 3, 5, 8], 8);
  roof(f.tile, -232.81, 142.24, 16.21, 70.72, e, 1.45);
  roof(f.tile, -219.61, 115.85, 20.63, 14.82, e + 0.06, 1.63);
  const wing = front(f, 5);
  for (let k = 0; k < 9; k++) {
    const z = 125.41 + 4.38 * k;
    for (const h of [2.11, 5.99, 9.86]) wing.pane(z, y + h, 1.49, 2.64, false);
  }
  const south = front(f, 8);
  const north = front(f, 2, 2);
  for (const z of [111.22, 113.94, 119.62, 121.67]) {
    for (const h of [2.11, 5.99, 9.86]) north.pane(z, y + h, 1.22, 2.62, false);
  }
  for (const h of [5.99, 9.86]) north.pane(116.89, y + h, 1.38, 2.62, false);
  // Tall end pavilion with shallow loggia and a slender offset chimney.
  box(f.walls, -232.85, e + 1.01, 172.68, 15.51, 2.13, 9.11);
  roof(f.tile, -232.85, 172.68, 15.97, 9.62, e + 2.12, 1.16);
  for (const h of [2.15, 5.87]) {
    for (const z of [169.91, 175.42]) south.pane(z, y + h, 1.29, 1.76, false);
  }
  for (const z of [169.94, 172.62, 175.3]) {
    south.pane(z, y + 11.13, 2.12, 3.99, false);
    for (const slope of [-1, 1]) {
      addBox(
        f.trim,
        { x: -224.93, y: y + 9.21 + (slope < 0 ? 1 : 0), z: z - 1.05 },
        { x: 0.046, y: 0, z: 0 },
        { x: 0, y: 0.075, z: 0 },
        { x: 0, y: slope, z: 2.1 },
      );
    }
  }
  south.panel(f.trim, 172.64, y + 9.14, 8.63, 0.26, 0.223);
  box(f.walls, -225.92, e + 2.67, 168.74, 1.41, 5.81, 1.2);
  box(f.trim, -225.92, e + 5.58, 168.74, 1.67, 0.26, 1.42);
  for (const [face, z] of [
    [wing, 164.88],
    [north, 116.89],
  ] as const) {
    face.panel(f.slate, z, y + 3.56, 4.27, 0.28, 0.19);
    face.panel(f.tile, z, y + 3.79, 4.13, 0.18, 0.227);
    for (const side of [-1, 1]) {
      face.panel(f.rose, z + side * 1.84, y + 1.6, 0.35, 3.67, 0.184);
      face.panel(f.trim, z + side * 1.84, y + 3.18, 0.48, 0.44, 0.203);
    }
  }
}
