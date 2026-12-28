// Work out the light inside a building and write its three pictures.
//   node --experimental-strip-types scripts/interiors/bake.mjs leeds [draft]
// Lamps, sky and the first sunlight on every surface are traced, then the light that bounces between them.
// Direct sun is left out of the pictures, because the game draws it live. Same rooms in, same pictures out.
import { spawnSync } from "node:child_process";
import { mkdtempSync, writeFileSync } from "node:fs";
import { availableParallelism, tmpdir } from "node:os";
import { join } from "node:path";
import { isMainThread, parentPort, Worker, workerData } from "node:worker_threads";
import { BufferAttribute, BufferGeometry, DoubleSide, Ray, Vector3 } from "three";
import { MeshBVH } from "three-mesh-bvh";
import { bakeKey, Builder, LIGHT_WIDTH } from "../../src/interiors/build.ts";
import { skinRow } from "../../src/interiors/skins.ts";

/** Where each building's rooms and pictures are. */
const BUILDINGS = {
  sigmaNu: { rooms: "../../src/interiors/sigmaNu/room.ts", out: "src/interiors/sigmaNu/tex/sigma-nu" },
  rec: { rooms: "../../src/interiors/rec/room.ts", out: "src/interiors/rec/tex/rec" },
  hellems: { rooms: "../../src/interiors/hellems/room.ts", out: "src/interiors/hellems/tex/hellems" },
  c4c: { rooms: "../../src/interiors/c4c/index.ts", out: "src/interiors/c4c/tex/c4c" },
  norlin: { rooms: "../../src/interiors/norlin/room.ts", out: "src/interiors/norlin/tex/norlin" },
  umc: { rooms: "../../src/interiors/umc/room.ts", out: "src/interiors/umc/tex/umc" },
  leeds: { rooms: "../../src/leeds/interior/index.ts", out: "src/leeds/interior/tex/leeds" },
};
// These three match src/interiors/surface.ts, which cannot be read here because it needs a page.
const LIGHT_TOP = 4;
const MIRROR = 256;
const MIRRORS_WIDE = 4;

const name = isMainThread ? process.argv[2] : workerData.name;
const draft = isMainThread ? process.argv[3] === "draft" : workerData.draft;
const building = BUILDINGS[name];
if (!building) throw new Error("Usage: bake.mjs " + Object.keys(BUILDINGS).join("|") + " [draft]");
const { collect, grid, enclosed } = await import(building.rooms);
const builder = new Builder();
for (const _ of collect(builder));
const height = builder.pack();
const { charts, lamps, sections, skins } = builder;
const texels = LIGHT_WIDTH * height;
const [nx, ny, nz] = grid.cells;
const cells = nx * ny * nz;

// --- the scene ---
const lists = sections.flatMap((s) => [s.lit, s.loose]);
const corners = lists.reduce((n, s) => n + s.position.length / 3, 0);
const position = new Float32Array(corners * 3);
const skinOf = new Uint8Array(corners / 3);
const chartOf = new Int32Array(corners / 3).fill(-1);
let at = 0;
for (const section of sections)
  for (const soup of [section.lit, section.loose]) {
    position.set(soup.position, at * 3);
    for (let i = 0; i < soup.skin.length; i += 3) skinOf[(at + i) / 3] = soup.skin[i];
    if (soup === section.lit) charts.forEach((chart, c) => chart.section === section && chartOf.fill(c, (at + chart.first) / 3, (at + chart.first + chart.count) / 3));
    at += soup.position.length / 3;
  }
const geometry = new BufferGeometry();
geometry.setAttribute("position", new BufferAttribute(position, 3));
const bvh = new MeshBVH(geometry, { maxLeafSize: 4 });
const index = geometry.index.array;
const rows = skins.map(skinRow);

// --- light from outside. The same sky curve as src/surfaces/sky.ts, a little stronger, as cameras see windows. ---
const when = new Date("2025-09-26T20:40:00Z");
const sun = (() => {
  const rad = Math.PI / 180;
  const days = when.getTime() / 86400000 - 10957.5;
  const g = (357.529 + 0.98560028 * days) * rad;
  const q = 280.459 + 0.98564736 * days;
  const longitude = (q + 1.915 * Math.sin(g) + 0.02 * Math.sin(2 * g)) * rad;
  const tilt = (23.439 - 3.6e-7 * days) * rad;
  const right = Math.atan2(Math.cos(tilt) * Math.sin(longitude), Math.cos(longitude));
  const up = Math.asin(Math.sin(tilt) * Math.sin(longitude));
  const sidereal = ((18.697374558 + 24.06570982441908 * days) * 15 - 105.2635) * rad;
  const hour = sidereal - right;
  const lat = 40.0055 * rad;
  const h = Math.asin(Math.sin(lat) * Math.sin(up) + Math.cos(lat) * Math.cos(up) * Math.cos(hour));
  return new Vector3(-Math.cos(up) * Math.sin(hour), Math.sin(h), -(Math.sin(up) * Math.cos(lat) - Math.cos(up) * Math.cos(hour) * Math.sin(lat))).normalize();
})();
const SUN = [1, 0.945, 0.865];
const DAY = 2;
/** Lamps shine this much stronger than their listed power, to sit well beside the daylight. */
const LAMP = 5;
const CEILING = 1.75;
/** A camera indoors sets its white by the lamps, and strong carpet colors spread less than plain bounces would. */
const WHITE = [1.06, 1.08, 1.13];
const PALE = 0.55;
/** Daylight in a floor's mirror picture, against the soft light it gives a room. Fitted by eye to the Olson floor. */
const GLARE = 2.5;
function sky(x, y, z, out) {
  if (y < 0) {
    out[0] = 0.215;
    out[1] = 0.2;
    out[2] = 0.15;
    return;
  }
  const h = Math.max(y, 0.012);
  const c = Math.min(1, Math.max(-1, x * sun.x + y * sun.y + z * sun.z));
  const glow = (a, k) => (Math.exp(-3 * a) - 0.00898) * 10 + 1 + k * k * 0.45;
  const depth = (1 - Math.exp(-0.32 / h)) / (1 - Math.exp(-0.32));
  const bright = Math.min(6, (glow(Math.acos(c), c) / glow(Math.acos(sun.y), sun.y)) * depth) * 0.135 * DAY;
  const lum = bright * 1.05;
  out[0] = bright * 0.5 * 0.4 + lum * 1.05 * 0.6;
  out[1] = bright * 1.02 * 0.4 + lum * 0.6;
  out[2] = bright * 2.1 * 0.4 + lum * 0.92 * 0.6;
}

const ray = new Ray();
const hitAt = (ox, oy, oz, dx, dy, dz, far) => {
  ray.origin.set(ox, oy, oz);
  ray.direction.set(dx, dy, dz);
  return bvh.raycastFirst(ray, DoubleSide, 0, far);
};

if (isMainThread) await main();
else {
  prepareCharts();
  work();
}

// --- workers ---
function work() {
  const { shared, seed } = workerData;
  const lampLight = new Float32Array(shared.lamp);
  const sunLight = new Float32Array(shared.sun);
  const before = new Float32Array(shared.before);
  const after = new Float32Array(shared.after);
  const state = new Uint8Array(shared.state);
  const spots = new Float32Array(shared.spots);
  const owner = new Int32Array(shared.owner);
  const tone = new Float32Array(shared.tone);
  const lean = new Float32Array(shared.lean);
  const nextTone = new Float32Array(shared.nextTone);
  const nextLean = new Float32Array(shared.nextLean);
  const inside = new Float32Array(shared.inside);
  const pictures = new Float32Array(shared.mirrors);
  const cursor = new Int32Array(shared.cursor);

  let s = 0;
  const reseed = (n) => {
    s = Math.imul(n + 1 + seed * 0, 2654435761) >>> 0;
  };
  const random = () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };

  const out = [0, 0, 0];
  const bounce = [0, 0, 0];
  /** Light that comes back along a ray. True if it met the back of something. */
  function look(ox, oy, oz, dx, dy, dz, lampsToo) {
    const hit = hitAt(ox, oy, oz, dx, dy, dz, Infinity);
    if (!hit) {
      sky(dx, dy, dz, out);
      if (lampsToo) for (let k = 0; k < 3; k++) out[k] *= GLARE;
      return false;
    }
    const face = index[hit.faceIndex * 3] / 3;
    const row = rows[skinOf[face]];
    const n = hit.face.normal;
    if (n.x * dx + n.y * dy + n.z * dz > 0) {
      out[0] = out[1] = out[2] = 0;
      return true;
    }
    const c = chartOf[face];
    const p = hit.point;
    if (c >= 0) {
      const chart = charts[c];
      const [ax, ay, az] = chart.origin;
      const u = Math.min(chart.wide - 1, Math.max(0, Math.floor(((p.x - ax) * chart.u[0] + (p.y - ay) * chart.u[1] + (p.z - az) * chart.u[2]) * chart.sx)));
      const v = Math.min(chart.high - 1, Math.max(0, Math.floor(((p.x - ax) * chart.v[0] + (p.y - ay) * chart.v[1] + (p.z - az) * chart.v[2]) * chart.sy)));
      const t = ((chart.y + v) * LIGHT_WIDTH + chart.x + u) * 3;
      for (let k = 0; k < 3; k++) bounce[k] = lampLight[t + k] + sunLight[t + k] + before[t + k];
    } else {
      const gx = Math.floor((p.x + n.x * 0.3 - grid.min[0]) / grid.step);
      const gy = Math.floor((p.y + n.y * 0.3 - grid.min[1]) / grid.step);
      const gz = Math.floor((p.z + n.z * 0.3 - grid.min[2]) / grid.step);
      if (gx < 0 || gy < 0 || gz < 0 || gx >= nx || gy >= ny || gz >= nz) bounce[0] = bounce[1] = bounce[2] = 0.2;
      else {
        const g = (gx + nx * (gy + ny * gz)) * 3;
        const side = Math.max(0.12, 1 + 1.5 * (lean[g] * n.x + lean[g + 1] * n.y + lean[g + 2] * n.z));
        for (let k = 0; k < 3; k++) bounce[k] = tone[g + k] * side;
      }
    }
    const grey = lampsToo ? 0 : row[0][0] * 0.3 + row[0][1] * 0.6 + row[0][2] * 0.1;
    const keep = lampsToo ? 1 : 1 - PALE;
    for (let k = 0; k < 3; k++) out[k] = (row[0][k] * keep + grey * (1 - keep)) * bounce[k] + (lampsToo ? row[0][k] * row[3][1] : 0);
    return false;
  }

  const lampU = lamps.map(({ u, v }) => {
    const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
    const l = Math.hypot(...n);
    return n.map((c) => c / l);
  });
  /** Light straight from the lamps on a card at this point. Without a normal it is averaged over all sides. */
  function fromLamps(px, py, pz, nX, nY, nZ, tries, into, o, leaning) {
    for (let i = 0; i < lamps.length; i++) {
      const { middle: m, u, v, color } = lamps[i];
      const power = lamps[i].power * LAMP;
      const f = lampU[i];
      let dx = m[0] - px;
      let dy = m[1] - py;
      let dz = m[2] - pz;
      let d2 = dx * dx + dy * dy + dz * dz;
      if (power / d2 < 0.025) continue;
      if (-(dx * f[0] + dy * f[1] + dz * f[2]) <= 0) continue;
      const long = Math.max(Math.hypot(...u), Math.hypot(...v)) / Math.sqrt(d2);
      const count = long > 0.25 ? tries * 2 : tries;
      for (let k = 0; k < count; k++) {
        const a = (k + random()) / count - 0.5;
        const b = random() - 0.5;
        dx = m[0] + u[0] * a + v[0] * b - px;
        dy = m[1] + u[1] * a + v[1] * b - py;
        dz = m[2] + u[2] * a + v[2] * b - pz;
        d2 = dx * dx + dy * dy + dz * dz;
        const d = Math.sqrt(d2);
        dx /= d;
        dy /= d;
        dz /= d;
        const front = -(dx * f[0] + dy * f[1] + dz * f[2]);
        const facing = leaning ? 0.25 : dx * nX + dy * nY + dz * nZ;
        if (front <= 0 || facing <= 0) continue;
        const gain = (power * front * facing) / (Math.PI * Math.max(d2, 0.02) * count);
        if (gain * count < 0.003) continue;
        if (hitAt(px, py, pz, dx, dy, dz, d - 0.03)) continue;
        for (let c = 0; c < 3; c++) into[o + c] += gain * color[c];
        if (leaning) {
          leaning[0] += gain * dx;
          leaning[1] += gain * dy;
          leaning[2] += gain * dz;
          leaning[3] += gain;
        }
      }
    }
  }

  const jobs = {
    /** Lamps and sun on every texel. */
    direct(t) {
      const chart = charts[owner[t]];
      const n = chart.n;
      const [px, py, pz] = [spots[t * 3] + n[0] * 0.012, spots[t * 3 + 1] + n[1] * 0.012, spots[t * 3 + 2] + n[2] * 0.012];
      fromLamps(px, py, pz, n[0], n[1], n[2], draft ? 1 : 2, lampLight, t * 3);
      const facing = n[0] * sun.x + n[1] * sun.y + n[2] * sun.z;
      if (facing > 0) {
        let seen = 0;
        for (let k = 0; k < 4; k++) {
          const a = (random() - 0.5) / chart.density;
          const b = (random() - 0.5) / chart.density;
          const q = [0, 1, 2].map((c) => chart.u[c] * a + chart.v[c] * b);
          if (!hitAt(px + q[0], py + q[1], pz + q[2], sun.x, sun.y, sun.z, 200)) seen += 0.25;
        }
        // Clear glass keeps about a tenth.
        for (let c = 0; c < 3; c++) sunLight[t * 3 + c] = SUN[c] * facing * seen * 0.88;
      }
    },
    /** Light from everything else around a texel. */
    gather(t, rays) {
      const { n, u, v } = charts[owner[t]];
      const [px, py, pz] = [spots[t * 3] + n[0] * 0.012, spots[t * 3 + 1] + n[1] * 0.012, spots[t * 3 + 2] + n[2] * 0.012];
      let r = 0;
      let g = 0;
      let b = 0;
      let backs = 0;
      const side = Math.round(Math.sqrt(rays));
      for (let i = 0; i < side; i++)
        for (let j = 0; j < side; j++) {
          const e = (i + random()) / side;
          const w = 2 * Math.PI * ((j + random()) / side);
          const flat = Math.sqrt(e);
          const up = Math.sqrt(1 - e);
          const [cu, cv] = [Math.cos(w) * flat, Math.sin(w) * flat];
          if (look(px, py, pz, u[0] * cu + v[0] * cv + n[0] * up, u[1] * cu + v[1] * cv + n[1] * up, u[2] * cu + v[2] * cv + n[2] * up, false)) backs++;
          r += out[0];
          g += out[1];
          b += out[2];
        }
      const count = side * side;
      if (backs > count * 0.3) state[t] = 2;
      after[t * 3] = r / count;
      after[t * 3 + 1] = g / count;
      after[t * 3 + 2] = b / count;
    },
    /** One cell of the grid that lights people and furniture. */
    cell(c, rays) {
      const x = c % nx;
      const y = Math.floor(c / nx) % ny;
      const z = Math.floor(c / (nx * ny));
      const p = [grid.min[0] + (x + 0.5) * grid.step, grid.min[1] + (y + 0.5) * grid.step, grid.min[2] + (z + 0.5) * grid.step];
      // Rooms have a floor below and a ceiling above, seen from the front.
      for (const s of [-1, 1]) {
        const hit = hitAt(p[0], p[1], p[2], 0, s, 0, 30);
        if (!hit || hit.face.normal.y * s > 0) {
          inside[c] = 0;
          return;
        }
      }
      const sum = [0, 0, 0];
      const way = [0, 0, 0, 0];
      let backs = 0;
      for (let i = 0; i < rays; i++) {
        const h = 1 - (2 * (i + random())) / rays;
        const w = i * 2.39996323;
        const flat = Math.sqrt(1 - h * h);
        const [dx, dy, dz] = [Math.cos(w) * flat, h, Math.sin(w) * flat];
        if (look(p[0], p[1], p[2], dx, dy, dz, false)) backs++;
        else if (out[0] === 0 && out[1] === 0) backs += 0.5;
        for (let k = 0; k < 3; k++) sum[k] += out[k] / rays;
        const l = (out[0] * 0.3 + out[1] * 0.6 + out[2] * 0.1) / rays;
        way[0] += l * dx;
        way[1] += l * dy;
        way[2] += l * dz;
        way[3] += l;
      }
      const lampSum = [0, 0, 0];
      fromLamps(p[0], p[1], p[2], 0, 0, 0, 1, lampSum, 0, way);
      const ok = backs < rays * 0.22;
      inside[c] = ok ? 1 : 0;
      for (let k = 0; k < 3; k++) {
        nextTone[c * 3 + k] = ok ? sum[k] + lampSum[k] : 0;
        // How much brighter a side facing this way is: two thirds of the light's mean direction.
        nextLean[c * 3 + k] = ok && way[3] > 1e-6 ? Math.max(-0.66, Math.min(0.66, (way[k] / way[3]) * 1.3)) : 0;
      }
    },
    /** One pixel of a section's mirror picture. */
    mirror(m) {
      const tile = Math.floor(m / (MIRROR * MIRROR));
      const px = m % MIRROR;
      const py = Math.floor(m / MIRROR) % MIRROR;
      const [ex, ey, ez] = sections[tile].eye;
      const total = [0, 0, 0];
      const edge = 1.5;
      const tries = draft ? 2 : 12;
      for (let i = 0; i < tries; i++) {
        // Spread over a few pixels, as a waxed floor blurs what it mirrors.
        const a = Math.sqrt(random()) * 1.6;
        const w = random() * 2 * Math.PI;
        const ox = ((px + 0.5 + Math.cos(w) * a - edge) / (MIRROR - 2 * edge)) * 2 - 1;
        const oz = ((py + 0.5 + Math.sin(w) * a - edge) / (MIRROR - 2 * edge)) * 2 - 1;
        let dx = ox;
        let dz = oz;
        const dy = 1 - Math.abs(ox) - Math.abs(oz);
        if (dy < 0) {
          dx = (1 - Math.abs(oz)) * (ox >= 0 ? 1 : -1);
          dz = (1 - Math.abs(ox)) * (oz >= 0 ? 1 : -1);
        }
        const l = Math.hypot(dx, dy, dz) || 1;
        look(ex, ey, ez, dx / l, dy / l, dz / l, true);
        for (let k = 0; k < 3; k++) total[k] += Math.min(out[k], 4) / tries;
      }
      for (let k = 0; k < 3; k++) pictures[m * 3 + k] = total[k];
    },
  };

  parentPort.on("message", ({ job, count, chunk, rays, list }) => {
    const items = list && new Int32Array(list);
    for (;;) {
      const from = Atomics.add(cursor, 0, chunk);
      if (from >= count) break;
      for (let i = from; i < Math.min(count, from + chunk); i++) {
        const item = items ? items[i] : i;
        reseed(item * 7 + rays);
        jobs[job](item, rays);
      }
    }
    parentPort.postMessage("done");
  });
}

// --- the main thread ---
async function main() {
  const start = performance.now();
  const say = (text) => console.log(((performance.now() - start) / 1000).toFixed(1).padStart(6) + " s  " + text);
  const floats = (n) => new SharedArrayBuffer(n * 4);
  const shared = {
    lamp: floats(texels * 3), sun: floats(texels * 3), before: floats(texels * 3), after: floats(texels * 3), spots: floats(texels * 3), owner: floats(texels),
    state: new SharedArrayBuffer(texels), tone: floats(cells * 3), lean: floats(cells * 3), nextTone: floats(cells * 3), nextLean: floats(cells * 3), inside: floats(cells),
    mirrors: floats(sections.length * MIRROR * MIRROR * 3), cursor: floats(1),
  };
  const state = new Uint8Array(shared.state);
  const spots = new Float32Array(shared.spots);
  const owner = new Int32Array(shared.owner);
  prepareCharts();
  // Which texels lie on their surface, and where. Edge texels move to the nearest covered corner.
  const list = [];
  charts.forEach((chart, c) => {
    const { uv } = chart.section.lit;
    const faces = [];
    for (let i = chart.first; i < chart.first + chart.count; i += 3) faces.push([0, 1, 2].map((k) => [uv[(i + k) * 2] * LIGHT_WIDTH - chart.x, uv[(i + k) * 2 + 1] * height - chart.y]));
    const covered = (x, y) =>
      faces.some(([a, b, d]) => {
        const e = (p, q) => (q[0] - p[0]) * (y - p[1]) - (q[1] - p[1]) * (x - p[0]);
        const [r, s, t] = [e(a, b), e(b, d), e(d, a)];
        return (r >= -1e-6 && s >= -1e-6 && t >= -1e-6) || (r <= 1e-6 && s <= 1e-6 && t <= 1e-6);
      });
    for (let y = 0; y < chart.high; y++)
      for (let x = 0; x < chart.wide; x++) {
        const spot = [[0.5, 0.5], [0.12, 0.12], [0.88, 0.12], [0.12, 0.88], [0.88, 0.88]].find(([p, q]) => covered(x + p, y + q));
        if (!spot) continue;
        const t = (chart.y + y) * LIGHT_WIDTH + chart.x + x;
        state[t] = 1;
        owner[t] = c;
        for (let k = 0; k < 3; k++) spots[t * 3 + k] = chart.origin[k] + (chart.u[k] * (x + spot[0])) / chart.sx + (chart.v[k] * (y + spot[1])) / chart.sy;
        list.push(t);
      }
  });
  const items = new Int32Array(new SharedArrayBuffer(list.length * 4));
  items.set(list);
  say(`${corners / 3} faces, ${charts.length} surfaces, ${list.length} texels, ${cells} cells, ${lamps.length} lamps`);
  // Leave a third of the machine free.
  const crew = Array.from({ length: Math.max(1, Math.floor(availableParallelism() * 0.66)) }, (_, seed) => new Worker(new URL(import.meta.url), { workerData: { name, draft, shared, seed }, execArgv: ["--experimental-strip-types", "--no-warnings"] }));
  const cursor = new Int32Array(shared.cursor);
  const run = (message) => {
    cursor[0] = 0;
    return Promise.all(crew.map((worker) => new Promise((resolve, reject) => {
      worker.once("message", resolve);
      worker.once("error", reject);
      worker.postMessage(message);
    })));
  };
  const all = (job, rays) => run({ job, count: list.length, chunk: 512, rays, list: items.buffer });
  const copy = (from, to) => new Float32Array(shared[to]).set(new Float32Array(shared[from]));
  await all("direct", 1);
  say("lamps and sun");
  for (const rays of draft ? [9, 16] : [16, 36, 64, 196]) {
    await run({ job: "cell", count: cells, chunk: 256, rays: draft ? 32 : rays > 100 ? 192 : 64 });
    copy("nextTone", "tone");
    copy("nextLean", "lean");
    await all("gather", rays);
    smooth(new Float32Array(shared.after), 1);
    copy("after", "before");
    say("bounce, " + rays + " rays");
  }
  await run({ job: "mirror", count: sections.length * MIRROR * MIRROR, chunk: 512, rays: 3 });
  // A waxed floor blurs what it mirrors.
  for (let tile = 0; tile < sections.length; tile++) blurMirror(new Float32Array(shared.mirrors, tile * MIRROR * MIRROR * 12, MIRROR * MIRROR * 3));
  say("mirrors");
  for (const worker of crew) worker.terminate();

  smooth(new Float32Array(shared.lamp), draft ? 1 : 0.7);
  calm();
  write();
  say("written");

  /** A soft blur, along one side and then the other. */
  function blurMirror(picture) {
    const weights = [-3, -2, -1, 0, 1, 2, 3].map((d) => Math.exp((-d * d) / 4.5));
    const sum = weights.reduce((a, b) => a + b);
    for (const [dx, dy] of [[1, 0], [0, 1]]) {
      const old = picture.slice();
      const at = (v) => Math.max(0, Math.min(MIRROR - 1, v));
      for (let y = 0; y < MIRROR; y++)
        for (let x = 0; x < MIRROR; x++)
          for (let c = 0; c < 3; c++) picture[(y * MIRROR + x) * 3 + c] = weights.reduce((s, w, i) => s + w * old[(at(y + dy * (i - 3)) * MIRROR + at(x + dx * (i - 3))) * 3 + c], 0) / sum;
    }
  }

  /** Spread the tint of the light wider than its brightness. Grain in the tint shows as green and pink clouds on a plain wall. */
  function calm() {
    const lamp = new Float32Array(shared.lamp);
    const rest = new Float32Array(shared.before);
    const grey = (a, t) => a[t * 3] * 0.3 + a[t * 3 + 1] * 0.6 + a[t * 3 + 2] * 0.1;
    for (const t of list) for (let c = 0; c < 3; c++) (rest[t * 3 + c] += lamp[t * 3 + c]), (lamp[t * 3 + c] = 0);
    const wide = rest.slice();
    smooth(wide, 3);
    for (const t of list) {
      const gain = grey(rest, t) / Math.max(1e-6, grey(wide, t));
      for (let c = 0; c < 3; c++) rest[t * 3 + c] = wide[t * 3 + c] * gain;
    }
  }

  /** Blend each texel with its neighbours on the same surface. */
  function smooth(values, wide) {
    const reach = Math.ceil(wide * 2);
    const old = values.slice();
    for (const t of list) {
      const { x, y, wide: w, high: h } = charts[owner[t]];
      const tx = t % LIGHT_WIDTH;
      const ty = Math.floor(t / LIGHT_WIDTH);
      let total = 0;
      const sum = [0, 0, 0];
      for (let j = Math.max(y, ty - reach); j <= Math.min(y + h - 1, ty + reach); j++)
        for (let i = Math.max(x, tx - reach); i <= Math.min(x + w - 1, tx + reach); i++) {
          const o = j * LIGHT_WIDTH + i;
          if (state[o] !== 1) continue;
          const k = Math.exp(-((i - tx) ** 2 + (j - ty) ** 2) / (2 * wide * wide));
          total += k;
          for (let c = 0; c < 3; c++) sum[c] += old[o * 3 + c] * k;
        }
      if (total) for (let c = 0; c < 3; c++) values[t * 3 + c] = sum[c] / total;
    }
  }

  function write() {
    const lamp = new Float32Array(shared.lamp);
    const rest = new Float32Array(shared.before);
    const code = (v) => Math.max(0, Math.min(255, Math.round(255 * Math.sqrt(Math.max(0, v) / LIGHT_TOP))));
    const light = Buffer.alloc(texels * 3);
    const known = new Uint8Array(texels);
    const level = [];
    for (const t of list) {
      if (state[t] !== 1) continue;
      known[t] = 1;
      // Real ceilings are lit by lamps that stand a little below them. These lamps only shine down.
      const lift = charts[owner[t]].n[1] < -0.9 ? CEILING : 1;
      for (let c = 0; c < 3; c++) light[t * 3 + c] = code((lamp[t * 3 + c] + rest[t * 3 + c]) * lift * WHITE[c]);
      level.push(lamp[t * 3 + 1] + rest[t * 3 + 1]);
    }
    // Grow every surface outward, so that blending at its edge never reads black.
    for (let pass = 0; pass < 12; pass++) {
      const grown = [];
      for (let t = 0; t < texels; t++) {
        if (known[t]) continue;
        const x = t % LIGHT_WIDTH;
        const near = [x > 0 && t - 1, x < LIGHT_WIDTH - 1 && t + 1, t - LIGHT_WIDTH, t + LIGHT_WIDTH].filter((o) => o !== false && o >= 0 && o < texels && known[o]);
        if (near.length) grown.push([t, near]);
      }
      for (const [t, near] of grown) for (let c = 0; c < 3; c++) light[t * 3 + c] = near.reduce((s, o) => s + light[o * 3 + c], 0) / near.length;
      for (const [t] of grown) known[t] = 1;
    }
    level.sort((a, b) => a - b);
    say("light on a white card, 5% to 95%: " + [0.05, 0.25, 0.5, 0.75, 0.95].map((q) => level[Math.floor(level.length * q)].toFixed(3)).join(" "));

    const tone = new Float32Array(shared.tone);
    const lean = new Float32Array(shared.lean);
    const inside = new Float32Array(shared.inside);
    // Cells in walls take the light of their neighbours, but stay marked as outside.
    let filled = inside.slice();
    // Raised platforms can hide several rows of probes in a fully enclosed hall.
    const fillPasses = enclosed ? Math.ceil(4 / grid.step) : 3;
    for (let pass = 0; pass < fillPasses; pass++) {
      const next = filled.slice();
      for (let c = 0; c < cells; c++) {
        if (filled[c]) continue;
        const [x, y, z] = [c % nx, Math.floor(c / nx) % ny, Math.floor(c / (nx * ny))];
        const near = [];
        for (const [i, j, k] of [[-1, 0, 0], [1, 0, 0], [0, -1, 0], [0, 1, 0], [0, 0, -1], [0, 0, 1]]) {
          const [p, q, r] = [x + i, y + j, z + k];
          if (p < 0 || q < 0 || r < 0 || p >= nx || q >= ny || r >= nz) continue;
          const o = p + nx * (q + ny * r);
          if (filled[o]) near.push(o);
        }
        if (!near.length) continue;
        for (let k = 0; k < 3; k++) {
          tone[c * 3 + k] = near.reduce((s, o) => s + tone[o * 3 + k], 0) / near.length;
          lean[c * 3 + k] = near.reduce((s, o) => s + lean[o * 3 + k], 0) / near.length;
        }
        next[c] = 1;
      }
      filled = next;
    }
    const wide = nx * ny;
    const gridPicture = Buffer.alloc(wide * nz * 3 * 3);
    for (let c = 0; c < cells; c++) {
      const [x, y, z] = [c % nx, Math.floor(c / nx) % ny, Math.floor(c / (nx * ny))];
      // Reuse the interpolated light for probes hidden in furniture inside a closed room.
      const indoor = inside[c] || enclosed?.(...[x, y, z].map((v, i) => grid.min[i] + (v + 0.5) * grid.step));
      const o = (row) => ((row * nz + z) * wide + y * nx + x) * 3;
      for (let k = 0; k < 3; k++) {
        gridPicture[o(0) + k] = code(tone[c * 3 + k]);
        gridPicture[o(1) + k] = Math.round((lean[c * 3 + k] * 0.5 + 0.5) * 255);
        gridPicture[o(2) + k] = indoor ? 255 : 0;
      }
    }
    const mirrorRows = Math.ceil(sections.length / MIRRORS_WIDE);
    const pictures = new Float32Array(shared.mirrors);
    const mirrors = Buffer.alloc(MIRRORS_WIDE * mirrorRows * MIRROR * MIRROR * 3);
    for (let m = 0; m < pictures.length / 3; m++) {
      const tile = Math.floor(m / (MIRROR * MIRROR));
      const x = (tile % MIRRORS_WIDE) * MIRROR + (m % MIRROR);
      const y = Math.floor(tile / MIRRORS_WIDE) * MIRROR + (Math.floor(m / MIRROR) % MIRROR);
      for (let k = 0; k < 3; k++) mirrors[(y * MIRRORS_WIDE * MIRROR + x) * 3 + k] = code(pictures[m * 3 + k]);
    }
    // A test compares this with the rooms, so that nobody ships the light of older ones.
    writeFileSync(building.out + ".json", JSON.stringify({ rooms: bakeKey(builder), draft }) + "\n");
    const folder = mkdtempSync(join(tmpdir(), "bake-"));
    const sheets = [["light", LIGHT_WIDTH, height, light, 95], ["grid", wide, nz * 3, gridPicture, 0], ["mirrors", MIRRORS_WIDE * MIRROR, mirrorRows * MIRROR, mirrors, 86]];
    for (const [key, w, h, bytes, quality] of sheets) {
      const raw = join(folder, key);
      writeFileSync(raw, bytes);
      const save = quality ? `quality=${quality}, method=6` : "lossless=True, quality=100, method=6";
      const done = spawnSync("python3", ["-c", `from PIL import Image; Image.frombytes("RGB", (${w}, ${h}), open("${raw}", "rb").read()).save("${building.out}-${key}.webp", ${save})`], { stdio: "inherit" });
      if (done.status) throw new Error("Pillow could not write " + key);
    }
  }
}

function prepareCharts() {
  for (const chart of charts) {
    const { u, v } = chart;
    chart.n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
    const { position: p, uv } = chart.section.lit;
    // Texels per metre in both directions, from the first corners.
    let [sx, sy] = [chart.density, chart.density];
    let [far, tall] = [0, 0];
    for (let i = chart.first; i < chart.first + chart.count; i++) {
      const d = [0, 1, 2].map((k) => p[i * 3 + k] - chart.origin[k]);
      const s = d[0] * u[0] + d[1] * u[1] + d[2] * u[2];
      const t = d[0] * v[0] + d[1] * v[1] + d[2] * v[2];
      if (s > far) [far, sx] = [s, (uv[i * 2] * LIGHT_WIDTH - chart.x) / s];
      if (t > tall) [tall, sy] = [t, (uv[i * 2 + 1] * height - chart.y) / t];
    }
    chart.sx = sx;
    chart.sy = sy;
  }
}
