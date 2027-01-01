import country from "./ground/country.json" with { type: "json" };
import { BufferAttribute, BufferGeometry, Box3, InstancedBufferAttribute, InstancedBufferGeometry, Mesh, MeshBasicNodeMaterial, Vector3, type Node, type Scene } from "three/webgpu";
import { attribute, clamp, color, dot, float, max, mix, mx_noise_float, normalGeometry, normalWorldGeometry, positionGeometry, positionWorld, abs, smoothstep, texture, vec2, vec3 } from "three/tsl";
import { landEnds } from "./ground/land.ts";
import { decode, type Baked, type Elevation } from "./ground/tin.ts";
import { vertexNormals } from "./normals.ts";
import { UNLIT, hazeRange, inHaze, skyLevel, sunDirection, sunColour, turfSun } from "./surfaces/index.ts";
import { surfaceMap } from "./surfaces/textures.ts";
import { buildingVisibility, type Volumes } from "./visibility.ts";

// The land round campus: the plains, the town, the Flatirons and the mountains to the Continental Divide. The shape is
// the public elevation survey, baked by scripts/ground/country.ts, which also tells rock, trees and grass apart.

type F = Node<"float">;
type V2 = Node<"vec2">;
type V3 = Node<"vec3">;

const { sheet, pines } = country;
const sheetUrl = new URL("./ground/tex/country.png", import.meta.url).href;

/** Everyone stands within a kilometre of here. Land past 9 km is drawn nearer and smaller, so it looks the same and
 * still lies in front of the camera's far plane. */
const middle = { x: 300, y: 5, z: 300 };
const NEAR = 9000,
  SQUEEZE = 0.19;
function squeeze(points: Float32Array) {
  for (let i = 0; i < points.length; i += 3) {
    const [x, y, z] = [points[i] - middle.x, points[i + 1] - middle.y, points[i + 2] - middle.z];
    const away = Math.hypot(x, z);
    if (away <= NEAR) continue;
    const k = (NEAR + (away - NEAR) * SQUEEZE) / away;
    points[i] = middle.x + x * k;
    points[i + 1] = middle.y + y * k;
    points[i + 2] = middle.z + z * k;
  }
}

const lumps = (p: V3) => mx_noise_float(p).mul(0.5).add(0.5) as F;

/** Sunlight and skylight on a slope, for land that the shadow maps never reach. Turf takes more of a low sun. */
const lit = (normal: V3, soft: number, turf: F = float(1)) => {
  const sun = clamp((dot(normal, sunDirection) as F).add(soft).div(1 + soft), 0, 1).mul(turf);
  return vec3(0.44, 0.5, 0.6).mul(skyLevel).mul(normal.y.mul(0.35).add(0.65)).add(sunColour.mul(vec3(1.06, 1.05, 1.02)).mul(sun)) as V3;
};

/** High ground stays crisp and dark behind the town in every photograph, so its haze is thinner. */
const air = () => {
  const far = positionWorld.xz.sub(vec2(middle.x, middle.z)).length();
  // The land past 9 km stands nearer than it is. Its haze is that of the true distance.
  const extra = max(far.sub(NEAR), 0).mul(1 / SQUEEZE - 1).div(hazeRange);
  const high = mix(float(1), 0.42, smoothstep(40, 260, positionWorld.y));
  return inHaze(clamp(high.add(extra.mul(0.12)), 0, 0.92) as F);
};

function landMaterial() {
  const material = new MeshBasicNodeMaterial({ fog: false });
  const at = positionWorld;
  const uv = vec2(at.x.sub(sheet.x0).div(sheet.w * sheet.step), float(1).sub(at.z.sub(sheet.z0).div(sheet.h * sheet.step))) as V2;
  const seen = texture(surfaceMap(sheetUrl), uv).rgb;
  const rim = max(abs(uv.x.sub(0.5)), abs(uv.y.sub(0.5)));
  const known = smoothstep(0.499, 0.49, rim);
  const clump = lumps(vec3(at.xz.mul(0.011), 2)).mul(0.55).add(lumps(vec3(at.xz.mul(0.045), 5)).mul(0.45)) as F;
  // GUESS outside the aerial: woods on the hills, streets with trees below them, and open plains farther out.
  const high = smoothstep(190, 320, at.y);
  const open = smoothstep(2200, 5200, at.xz.length()).mul(high.oneMinus());
  const woods = mix(mix(float(0.66), 0.22, open), 0.86, high);
  const guess = vec3(woods, mix(float(0.2), 0.03, max(open, high)), woods.oneMinus().mul(0.8));
  const kinds = mix(guess, seen, known).toVar();
  const crisp = clump.sub(0.5).mul(0.55);
  const town = smoothstep(115, 60, at.y);
  // Roofs between trees read as a town from campus, and as camouflage from the air over its western edge. The low land
  // there is a meadow with soft patches instead, and starts in the color of the lawn it meets.
  const meadow = town.mul(smoothstep(4500, 2600, at.xz.length())).mul(smoothstep(landEnds.x0 + 200, landEnds.x0, at.x)).toVar() as F;
  const beside = smoothstep(landEnds.z0 - 400, landEnds.z0, at.z).mul(smoothstep(landEnds.z1 + 400, landEnds.z1, at.z));
  const lawn = meadow.mul(smoothstep(landEnds.x0 - 400, landEnds.x0, at.x)).mul(beside).toVar() as F;
  const soft = meadow.mul(0.35);
  const wooded = smoothstep(float(0.38).sub(soft), soft.add(0.62), kinds.x.add(crisp)).mul(soft.oneMinus()).mul(lawn.oneMinus()).toVar() as F;
  const bare = smoothstep(0.36, 0.6, kinds.y.add(crisp.mul(0.5))).mul(meadow.oneMinus()).toVar() as F;

  const crown = lumps(vec3(at.xz.mul(0.13), at.y.mul(0.06)));
  const leaf = mix(color(0x3f4e38), color(0x52633f), town).mul(crown.mul(0.75).add(0.52));
  // Late in September the meadows are straw with green in the hollows.
  const grass = mix(color(0x837f5a), color(0x65734a), clump.mul(1.2).sub(0.1)).mul(lumps(vec3(at.xz.mul(0.09), 7)).mul(0.24).add(0.88));
  // Cracks and water stains run down the dip of the slabs.
  const along = at.x.mul(0.64).sub(at.y.mul(0.77));
  const stain = lumps(vec3(at.z.mul(0.075), along.mul(0.009), 3)).mul(0.6).add(lumps(vec3(at.z.mul(0.21), along.mul(0.03), 8)).mul(0.4));
  const rock = color(0xb59a90).mul(stain.mul(0.5).add(0.72));
  const roofs = mix(color(0x9a9088), color(0x8d6453), smoothstep(0.5, 0.62, lumps(vec3(at.xz.mul(0.06), 9))));
  const ground = mix(mix(grass, mix(rock, roofs, town), bare), color(0x55612d), lawn);
  const n = normalWorldGeometry as unknown as V3;
  material.colorNode = mix(ground.mul(lit(n, 0.12, mix(float(1), turfSun, lawn) as F)), leaf.mul(lit(n, 0.55)), wooded).mul(UNLIT);
  material.outputNode = air();
  return material;
}

type Net = Baked & { cell: number };
function landMesh(baked: Net, material: Mesh["material"]) {
  const { cell, x0, z0 } = baked;
  const tin = decode({ ...baked, x0: 0, z0: 0 });
  const points = new Float32Array(tin.heights.length * 3);
  for (let i = 0; i < tin.heights.length; i++) {
    points[i * 3] = x0 + tin.places[i * 2] * cell;
    points[i * 3 + 1] = tin.heights[i];
    points[i * 3 + 2] = z0 + tin.places[i * 2 + 1] * cell;
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new BufferAttribute(points, 3));
  geometry.setIndex(new BufferAttribute(tin.index, 1));
  vertexNormals(geometry);
  squeeze(points);
  const drawn = tin.read(tin.heights);
  return { mesh: new Mesh(geometry, material), cull: buildingVisibility(geometry, tin.ends, Infinity), heightAt: ((x, z) => drawn((x - x0) / cell, (z - z0) / cell)) as Elevation };
}

/** Places of the pines that show one by one on the near slopes, x, z and a number for each to vary by. */
export function pinePlaces() {
  const { x0, z0, step, w } = pines;
  const text = atob(pines.runs);
  const out: number[] = [];
  let at = 0,
    value = 0,
    scale = 1,
    on = false;
  for (let i = 0; i < text.length; i++) {
    const byte = text.charCodeAt(i);
    value += (byte & 127) * scale;
    scale *= 128;
    if (byte > 127) continue;
    if (on)
      for (let k = at; k < at + value; k++) {
        const a = Math.abs(Math.sin(k * 12.9898) * 43758.5453) % 1,
          b = (a * 97) % 1;
        out.push(x0 + ((k % w) + a) * step, z0 + (Math.floor(k / w) + b) * step, (a * 31) % 1);
      }
    at += value;
    on = !on;
    value = 0;
    scale = 1;
  }
  return out;
}

/** One cone for each pine, in squares that are skipped when they are out of sight. */
function pineMeshes(ground: Elevation) {
  const material = new MeshBasicNodeMaterial({ fog: false });
  const spot = attribute<"vec4">("spot", "vec4");
  const size = spot.w.floor();
  const tone = spot.w.fract();
  material.positionNode = positionGeometry.mul(vec3(size.mul(0.24), size, size.mul(0.24))).add(spot.xyz);
  const n = normalGeometry as unknown as V3;
  // Dark at the foot, where the crowns stand close.
  material.colorNode = mix(color(0x3d4c37), color(0x5a6a49), tone).mul(lit(n, 0.3)).mul(positionGeometry.y.mul(0.55).add(0.6)).mul(UNLIT);
  material.outputNode = air();

  // Five sides, open below.
  const position: number[] = [],
    normal: number[] = [];
  for (let i = 0; i < 5; i++) {
    const [a, b] = [i, i + 1].map((k) => (k / 5) * Math.PI * 2);
    position.push(Math.cos(b), 0, Math.sin(b), Math.cos(a), 0, Math.sin(a), 0, 1, 0);
    const m = (a + b) / 2;
    for (const t of [b, a, m]) normal.push(Math.cos(t) * 0.92, 0.39, Math.sin(t) * 0.92);
  }
  const SIDE = 640;
  const squares = new Map<string, number[]>();
  const places = pinePlaces();
  for (let i = 0; i < places.length; i += 3) {
    const [x, z, own] = [places[i], places[i + 1], places[i + 2]];
    const key = Math.floor(x / SIDE) + "," + Math.floor(z / SIDE);
    let list = squares.get(key);
    if (!list) squares.set(key, (list = []));
    list.push(x, ground(x, z) - 0.8, z, 7 + Math.floor(own * 7) + ((own * 53) % 1) * 0.98);
  }
  return [...squares.values()].map((list) => {
    const geometry = new InstancedBufferGeometry();
    geometry.setAttribute("position", new BufferAttribute(new Float32Array(position), 3));
    geometry.setAttribute("normal", new BufferAttribute(new Float32Array(normal), 3));
    geometry.setAttribute("spot", new InstancedBufferAttribute(new Float32Array(list), 4));
    geometry.instanceCount = list.length / 4;
    const box = new Box3();
    const point = new Vector3();
    for (let i = 0; i < list.length; i += 4) box.expandByPoint(point.set(list[i], list[i + 1], list[i + 2]));
    box.max.y += 15;
    const mesh = new Mesh(geometry, material);
    mesh.name = "pines";
    mesh.frustumCulled = false;
    mesh.renderOrder = 7;
    return { mesh, box };
  });
}

/** Adds the land round campus. Call the result with the view when the camera has moved. */
export function addFoothills(scene: Scene) {
  const material = landMaterial();
  const lands = [country.west, country.east, country.far].map((net) => landMesh(net, material));
  ["Front Range", "Plains", "Far peaks"].forEach((name, i) => {
    lands[i].mesh.name = name;
    lands[i].mesh.frustumCulled = false;
    lands[i].mesh.renderOrder = 7;
    scene.add(lands[i].mesh);
  });
  const trees = pineMeshes(lands[0].heightAt);
  for (const { mesh } of trees) scene.add(mesh);
  return (view: Volumes) => {
    for (const { mesh, cull } of lands) {
      cull(view);
      mesh.visible = mesh.geometry.drawRange.count > 0;
    }
    for (const { mesh, box } of trees) mesh.visible = view.box(box, Infinity);
  };
}
