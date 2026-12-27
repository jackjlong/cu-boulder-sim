// Compare the campus frame and footprints with outside survey data. Offline, no packages.
//   node --experimental-strip-types scripts/scale/verify.mjs
//   ... --population city.json   also compare every like-shaped building in a saved city query
// Nothing is fitted: every difference is the game minus the reference, as found.
// Sources, limits and results: docs/research/scale-audit.md
import { readFileSync } from "node:fs";
import * as grounds from "../../src/worlds/boulder/main-campus/grounds/coordinates.ts";
import * as landscape from "../../src/worlds/boulder/main-campus/landscape/coordinates.ts";

const read = (path) => JSON.parse(readFileSync(new URL(path, import.meta.url), "utf8"));
const data = "../../data/processed/boulder/";
const controls = read("controls.json");

// Metres. Where each comes from is under "Limits" in the audit.
const LIMIT = { origins: 0.01, reference: 0.01, projection: 1, position: 3, distance: 3 };

// ---- Geodesy on GRS80 -------------------------------------------------------
const A = 6378137, F = 1 / 298.257222101, E = Math.sqrt(F * (2 - F)), rad = Math.PI / 180;

/** Colorado North, EPSG:2876, US survey feet to degrees. Lambert conic with two parallels. */
const lambert = (() => {
  const foot = 1200 / 3937;
  const m = (p) => Math.cos(p) / Math.sqrt(1 - (E * Math.sin(p)) ** 2);
  const t = (p) => Math.tan(Math.PI / 4 - p / 2) / ((1 - E * Math.sin(p)) / (1 + E * Math.sin(p))) ** (E / 2);
  const [p1, p2, p0] = [(39 + 43 / 60) * rad, (40 + 47 / 60) * rad, (39 + 20 / 60) * rad];
  const n = Math.log(m(p1) / m(p2)) / Math.log(t(p1) / t(p2));
  const g = m(p1) / (n * t(p1) ** n), r0 = A * g * t(p0) ** n;
  return ([east, north]) => {
    const x = east * foot - 914401.8289, y = r0 - (north * foot - 304800.6096);
    const k = (Math.hypot(x, y) / (A * g)) ** (1 / n);
    let p = Math.PI / 2 - 2 * Math.atan(k);
    for (let i = 0; i < 8; i++) p = Math.PI / 2 - 2 * Math.atan(k * ((1 - E * Math.sin(p)) / (1 + E * Math.sin(p))) ** (E / 2));
    return { lat: p / rad, lon: Math.atan2(x, y) / n / rad - 105.5 };
  };
})();

/** Vincenty's inverse: length of the geodesic between two places on the ellipsoid. */
function geodesic(a, b) {
  const minor = A * (1 - F), L = (b.lon - a.lon) * rad;
  const u1 = Math.atan((1 - F) * Math.tan(a.lat * rad)), u2 = Math.atan((1 - F) * Math.tan(b.lat * rad));
  const [s1, c1, s2, c2] = [Math.sin(u1), Math.cos(u1), Math.sin(u2), Math.cos(u2)];
  let lam = L;
  for (let i = 0; i < 100; i++) {
    const sl = Math.sin(lam), cl = Math.cos(lam);
    const ss = Math.hypot(c2 * sl, c1 * s2 - s1 * c2 * cl);
    if (!ss) return 0;
    const cs = s1 * s2 + c1 * c2 * cl, sigma = Math.atan2(ss, cs), sa = (c1 * c2 * sl) / ss, ca = 1 - sa * sa;
    const mid = ca ? cs - (2 * s1 * s2) / ca : 0, C = (F / 16) * ca * (4 + F * (4 - 3 * ca));
    const next = L + (1 - C) * F * sa * (sigma + C * ss * (mid + C * cs * (2 * mid * mid - 1)));
    if (Math.abs(next - lam) > 1e-13) { lam = next; continue; }
    const q = (ca * (A * A - minor * minor)) / (minor * minor);
    const P = 1 + (q / 16384) * (4096 + q * (q * (320 - 175 * q) - 768)), Q = (q / 1024) * (256 + q * (q * (74 - 47 * q) - 128));
    const d = Q * ss * (mid + (Q / 4) * (cs * (2 * mid * mid - 1) - (Q / 6) * mid * (4 * ss * ss - 3) * (4 * mid * mid - 3)));
    return minor * P * (sigma - d);
  }
  throw new Error("Vincenty did not settle");
}

// ---- Shapes -----------------------------------------------------------------
function shape(ring) {
  const [ox, oz] = ring[0];
  let a = 0, x = 0, z = 0;
  ring.forEach(([px, pz], i) => {
    const [qx, qz] = ring[(i + 1) % ring.length], k = (px - ox) * (qz - oz) - (qx - ox) * (pz - oz);
    a += k; x += (px + qx - 2 * ox) * k; z += (pz + qz - 2 * oz) * k;
  });
  const wide = (i) => Math.max(...ring.map((p) => p[i])) - Math.min(...ring.map((p) => p[i]));
  return { area: Math.abs(a / 2), x: ox + x / (3 * a), z: oz + z / (3 * a), ew: wide(0), ns: wide(1) };
}
const place = (q) => grounds.project(q.lat, q.lon);
const cityShape = (ring) => shape(ring.map((p) => place(lambert(p))).map((p) => [p.x, p.z]));
/** Back from game metres to degrees with the game's own constants, so distances can be taken on the ellipsoid. */
const degrees = ({ x, z }) => ({ lat: grounds.ORIGIN_LAT - z / grounds.METERS_PER_DEGREE_LAT, lon: grounds.ORIGIN_LON + x / grounds.METERS_PER_DEGREE_LON });
const apart = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const median = (v) => { const s = [...v].sort((a, b) => a - b), h = s.length >> 1; return s.length % 2 ? s[h] : (s[h - 1] + s[h]) / 2; };
const rms = (v) => Math.sqrt(v.reduce((s, n) => s + n * n, 0) / v.length);
const f = (n, d = 2) => (n < 0 ? "" : " ") + n.toFixed(d);
const pairs = (list) => list.flatMap((a, i) => list.slice(i + 1).map((b) => [a, b]));

let failed = 0;
function check(name, value, limit) {
  const ok = Number.isFinite(value) && value <= limit;
  if (!ok) failed++;
  console.log(`${ok ? "ok    " : "FAILED"} ${name}: ${value.toFixed(3)} m, limit ${limit} m`);
}

// ---- 1. One frame, written down in several places ---------------------------
console.log("1. Frame\n");
const { ORIGIN_LAT: lat0, ORIGIN_LON: lon0 } = grounds;
const corners = [[-580, -1160], [2790, -1160], [-580, 1810], [2790, 1810]].map(([x, z]) => ({ x, z }));
let worst = 0;
for (const c of corners) {
  const q = degrees(c), p = landscape.projectToLocal(q.lat, q.lon);
  worst = Math.max(worst, apart(c, p));
}
check("grounds and landscape projections at the map corners", worst, LIMIT.origins);
const scan = read(data + "main-campus/scan/sources.json").frame;
const ground = read(data + "main-campus/grounds/sources.json").projection;
const core = ["buildings", "neighbors"].map((n) => read(`${data}main-campus/core/${n}.json`));
const origins = [[landscape.ORIGIN.lat, landscape.ORIGIN.lon], [scan.origin_lat, scan.origin_lon], [ground.origin_lat, ground.origin_lon], ...core.map((c) => [c.origin.lat, c.origin.lon])];
check("furthest recorded origin", Math.max(...origins.map(([lat, lon]) => { const p = grounds.project(lat, lon); return Math.hypot(p.x, p.z); })), LIMIT.origins);

// ---- 2. The projection against NGS survey marks -----------------------------
console.log("\n2. Projection, NGS marks. Distance between marks: game minus ellipsoid, metres\n");
const marks = controls.ngs.marks.map((m) => ({ ...m, ...place(m) }));
for (const m of marks) console.log(`  ${m.pid} ${m.name.padEnd(17)} x ${f(m.x).padStart(9)}  z ${f(m.z).padStart(9)}`);
console.log();
// NGS gives each mark on the UTM grid too. That proves the ellipsoid lengths used as the reference.
const utmScale = (a, b) => { const k = (m) => 0.9996 * (1 + (m.utm13[0] - 5e5) ** 2 / (2 * (6372000 * 0.9996) ** 2)); return (k(a) + k(b)) / 2; };
let proof = 0, off = [];
for (const [a, b] of pairs(marks)) {
  const s = geodesic(a, b), d = apart(a, b), grid = Math.hypot(a.utm13[0] - b.utm13[0], a.utm13[1] - b.utm13[1]) / utmScale(a, b);
  proof = Math.max(proof, Math.abs(s - grid)); off.push(d - s);
  console.log(`  ${a.pid} to ${b.pid}  ellipsoid ${s.toFixed(2).padStart(8)}  game ${d.toFixed(2).padStart(8)}  ${f(d - s, 3)}  ${f(((d - s) / s) * 1e6, 0)} ppm`);
}
console.log();
check("our ellipsoid lengths against NGS grid coordinates", proof, LIMIT.reference);
check("largest projection error between marks", Math.max(...off.map(Math.abs)), LIMIT.projection);
const across = pairs(corners).map(([a, b]) => Math.abs(apart(a, b) - geodesic(degrees(a), degrees(b))));
check("largest projection error between map corners", Math.max(...across), LIMIT.projection);
const height = marks.reduce((s, m) => s + m.ellipsoidHeight, 0) / marks.length;
console.log(`  A tape on the ground at ${height.toFixed(0)} m reads ${((height / 6372000) * 1000).toFixed(3)} m more per kilometre than the ellipsoid. The game uses the ellipsoid.`);

// ---- 3. Footprints against City of Boulder roofprints -----------------------
console.log("\n3. Buildings, game minus city roofprint, metres. dx is east, dz is south\n");
const game = new Map();
const keep = (id, name, ring) => game.set(id, [...(game.get(id) ?? []), { id, name, ...shape(ring) }]);
for (const set of core) for (const b of set.buildings) keep(b.id, b.name, b.ring);
for (const b of read(data + "districts/sites.json")) keep((b.id < 0 ? "relation/" : "way/") + Math.abs(b.id), b.name, b.ring);

const rows = controls.city.buildings.map((c) => {
  const found = game.get(c.game);
  if (found?.length !== 1) throw new Error(`${c.game} should have one outline`);
  const g = found[0], r = cityShape(c.ring);
  return { name: c.name, g, r, dx: g.x - r.x, dz: g.z - r.z };
});
console.log("  building                        x      z      dx     dz  total   width E-W, city    N-S, city");
for (const { name, g, r, dx, dz } of rows)
  console.log(`  ${name.padEnd(26)} ${g.x.toFixed(0).padStart(6)} ${g.z.toFixed(0).padStart(6)}  ${f(dx)}  ${f(dz)}  ${f(Math.hypot(dx, dz))}   ${f(g.ew - r.ew)} of ${r.ew.toFixed(1).padStart(5)}   ${f(g.ns - r.ns)} of ${r.ns.toFixed(1).padStart(5)}`);
const total = rows.map((r) => Math.hypot(r.dx, r.dz));
const mean = [rows.reduce((s, r) => s + r.dx, 0) / rows.length, rows.reduce((s, r) => s + r.dz, 0) / rows.length];
console.log(`\n  mean dx ${f(mean[0])}, dz ${f(mean[1])}. RMS ${rms(total).toFixed(2)}. RMS about the mean ${rms(rows.map((r) => Math.hypot(r.dx - mean[0], r.dz - mean[1]))).toFixed(2)}`);
check("largest building position error", Math.max(...total), LIMIT.position);

console.log("\n4. Distance between building middles, game minus ellipsoid distance from city data\n");
const spans = pairs(rows).map(([a, b]) => {
  const s = geodesic(degrees(a.r), degrees(b.r)), d = apart(a.g, b.g);
  return { from: a.name, to: b.name, s, d, e: d - s };
}).sort((a, b) => b.s - a.s);
const show = [...spans.slice(0, 6), ...spans.filter((s) => s.s < 700).slice(0, 4)];
for (const s of show) console.log(`  ${(s.from + " to " + s.to).padEnd(54)} ${s.s.toFixed(1).padStart(7)}  game ${s.d.toFixed(1).padStart(7)}  ${f(s.e)}  ${f((s.e / s.s) * 100, 3)} %`);
console.log(`\n  ${spans.length} distances, ${spans.at(-1).s.toFixed(0)} to ${spans[0].s.toFixed(0)} m. RMS ${rms(spans.map((s) => s.e)).toFixed(2)}, median ${f(median(spans.map((s) => s.e)))}`);
// Length-weighted ratio, reported only. It is never applied to anything.
const ratio = spans.reduce((n, s) => n + s.d * s.s, 0) / spans.reduce((n, s) => n + s.s * s.s, 0);
console.log(`  overall scale ${ratio.toFixed(5)}`);
check("largest distance error", Math.max(...spans.map((s) => Math.abs(s.e))), LIMIT.distance);

// ---- 5. Optional: everything of like shape in a saved city query ------------
const at = process.argv.indexOf("--population");
if (at > 0) {
  const { features, spatialReference } = JSON.parse(readFileSync(process.argv[at + 1], "utf8"));
  if (spatialReference?.latestWkid !== 2876) throw new Error("Ask the city server for outSR=2876");
  const city = features.flatMap((c) => c.geometry.rings.map((r) => cityShape(r.slice(0, -1)))).filter((c) => c.area > 500);
  const like = [];
  let near = 0;
  for (const g of [...game.values()].flat()) {
    if (g.area < 700) continue;
    const r = city.reduce((a, b) => (apart(b, g) < apart(a, g) ? b : a));
    if (apart(r, g) > 25) continue;
    near++;
    // Size and form only. Position plays no part, or the result would flatter itself.
    if (Math.abs(g.area / r.area - 1) < 0.05 && Math.abs(g.ew - r.ew) < 1.5 && Math.abs(g.ns - r.ns) < 1.5) like.push({ dx: g.x - r.x, dz: g.z - r.z });
  }
  const t = like.map((p) => Math.hypot(p.dx, p.dz)).sort((a, b) => a - b);
  console.log(`\n5. ${like.length} of ${near} nearby outlines have the same size. Median dx ${f(median(like.map((p) => p.dx)))}, dz ${f(median(like.map((p) => p.dz)))}. Distance: median ${median(t).toFixed(2)}, 90% within ${t[Math.floor(t.length * 0.9)].toFixed(2)}, worst ${t.at(-1).toFixed(2)}`);
}
console.log(failed ? `\n${failed} checks failed` : "\nAll scale checks passed");
process.exitCode = failed ? 1 : 0;
