import { Color, Group, InstancedMesh, Matrix4, MeshStandardMaterial, Quaternion, Sphere, Vector3 } from "three/webgpu";
import { bool } from "three/tsl";
import { BoxGeometry } from "three";
import greensRaw from "../data/processed/boulder/main-campus/grounds/greens.geojson?raw";
import { SPAWN, type CampusWorld } from "./campus.ts";
import { createRiddenBicycles } from "./people/bicycle.ts";
import { createCast, createClips } from "./people/cast.ts";
import { wearing } from "./people/figure.ts";
import { duration, gesture, gestureWeight, respondent } from "./people/gesture.ts";
import { attend, bearing, chance, ease, EYES, lookAside, lookUp, speaker, speaking, strollLook, strollSpeaker, TURN, HANDS_DOWN, unaware, type Scene } from "./people/notice.ts";
import { gaitPose, strideAt } from "./people/gait.ts";
import { dice } from "./people/dice.ts";
import { someone } from "./people/look.ts";
import { createPaths, createWalkers, later } from "./people/paths.ts";
import { chapterScene } from "./people/sigmaNu.ts";
import { benches, createSpots, type Spot } from "./people/spots.ts";
import { cycle, lawn, phone, sit, stand, talk, walkHolding } from "./people/postures.ts";
import type { GeoCollection, GreenProps } from "./worlds/boulder/main-campus/grounds/types.ts";
import type { Volumes } from "./visibility.ts";
import { clearOfPeople } from "./worlds/boulder/main-campus/landscape/clearView.ts";

const BUILDS = ["m", "f"] as const;
/** Metres from the eye at which people get simpler, and past which they are not drawn. */
const FINE = 13, FAIR = 32, FAR = 124;
/** The same for the finest shape in a small picture, where it covers few dots. */
const FINE_SMALL = 7;
/** Speeds the walking loops were worked out at. Steps are timed by ground covered, so feet hold still at any speed between. */
const PACES = [1.15, 1.35, 1.6];
const MOST = 240;

const FRAMES = 40;
const loop = (seconds: number, pose: (t: number) => ReturnType<typeof stand>, frames = FRAMES) => ({ frames, pose: (part: number) => pose(part * seconds) });
/** The same loop with the head turned to the left and to the right. */
const both = (name: string, pose: (part: number) => ReturnType<typeof stand>) => ({ [`${name}L`]: { frames: FRAMES, pose: (part: number) => lookAside(pose(part), -1) }, [`${name}R`]: { frames: FRAMES, pose: (part: number) => lookAside(pose(part), 1) } });
/** The loops to play when someone who walks like this turns their head, left and right. A phone is looked up from instead. */
const ASIDE: Record<string, readonly [string, string]> = { ...Object.fromEntries([...PACES.map((_, i) => `walk${i}`), "strap"].map((name) => [name, [`${name}L`, `${name}R`] as const])), phone: ["phoneUp", "phoneUp"] };
const clips = () =>
  createClips({
    ...Object.assign({}, ...PACES.map((v, i) => both(`walk${i}`, (part) => gaitPose(part, v))), both("strap", (part) => walkHolding(part, 1.3, "strap"))),
    phoneUp: { frames: FRAMES, pose: (part) => lookUp(walkHolding(part, 1.2, "phone"), gaitPose(part, 1.2)) },
    ...Object.fromEntries(PACES.map((v, i) => [`walk${i}`, { frames: FRAMES, pose: (part: number) => gaitPose(part, v) }])),
    ...Object.fromEntries(PACES.map((v, i) => [`hello${i}`, { frames: FRAMES, pose: (part: number) => gesture(gaitPose(part, v), "wave", part * 2) }])),
    phone: { frames: FRAMES, pose: (part) => walkHolding(part, 1.2, "phone") },
    strap: { frames: FRAMES, pose: (part) => walkHolding(part, 1.3, "strap") },
    run: { frames: FRAMES, pose: (part) => gaitPose(part, 2.95) },
    ride: { frames: 32, pose: (part) => cycle(part) },
    stand0: loop(16, (t) => stand(t, { hip: 1 })), stand1: loop(16, (t) => stand(t, { hip: -1 })), check: loop(16, (t) => phone(t)),
    talk0: loop(8, (t) => talk(t, { hip: 1 })), talk1: loop(8, (t) => talk(t, { hip: -1, lively: 0.45 })),
    sit0: loop(16, (t) => sit(t, { height: 0.47 })), sit1: loop(16, (t) => sit(t, { height: 0.47, doing: "phone", legs: "ahead" })), sit2: loop(16, (t) => sit(t, { height: 0.47, doing: "read" })), sit3: loop(8, (t) => sit(t, { height: 0.47, doing: "talk", legs: "crossed" })),
    lawn0: loop(16, (t) => lawn(t)), lawn1: loop(16, (t) => lawn(t, { doing: "read" })), lawn2: loop(16, (t) => lawn(t, { doing: "lounge" })),
  });
const SECONDS: Record<string, number> = { sit3: 8 };

/**
 * About 150 students around the player: walking the mapped walks, talking, sitting on benches and lawns, cycling. They are
 * scenery and do not stop the player, but they step aside. Who they are and where they go is made up.
 */
export function createPeople(world: CampusWorld) {
  const paths = createPaths(world);
  const greens = (JSON.parse(greensRaw) as GeoCollection<GreenProps>).features.filter((f) => (f.properties as { kind?: string }).kind !== "garden").map((f) => (f.geometry.coordinates as number[][][])[0]);
  const spots = createSpots(paths, greens, benches);
  const walkers = createWalkers(paths);
  const riders = walkers.people.filter((w) => w.kind === "ride");
  const mask = clearOfPeople, shadowMask = bool(true);
  const cast = createCast({ capacity: MOST, builds: [...BUILDS], details: [0, 1, 2], clips: clips(), mask, shadowMask, shadowsTo: 1 });
  const bicycles = createRiddenBicycles(riders.length, { mask, shadowMask });
  const group = new Group();
  group.name = "campus-pedestrians";
  group.add(cast.group, bicycles.group);
  world.scene.add(group);
  const chapter = chapterScene(group, world.elevationAt);

  // Bags set down beside people on the lawn.
  const bags = new InstancedMesh(new BoxGeometry(0.3, 0.42, 0.18, 2, 2, 2), Object.assign(new MeshStandardMaterial({ roughness: 0.9 }), { maskNode: mask, maskShadowNode: shadowMask }), 40);
  {
    // Soft corners, like a stuffed bag.
    const p = bags.geometry.getAttribute("position"), v = new Vector3();
    for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const k = 1 - 0.3 * Math.pow(Math.hypot(v.x / 0.15, v.y / 0.21, v.z / 0.09) / 1.73, 3); p.setXYZ(i, v.x * k, v.y * k, v.z * k); }
    bags.geometry.computeVertexNormals();
  }
  bags.castShadow = bags.receiveShadow = true;
  bags.frustumCulled = false;
  bags.count = 0;
  const bagTint = new Color();
  for (let i = 0; i < 40; i++) bags.setColorAt(i, bagTint.setHex([0x2a2d33, 0x33404f, 0x5b3a34, 0x4e5a45][i % 4]));
  group.add(bags);

  type Person = { build: 0 | 1; tall: number; clip: string; x: number; y: number; z: number; phase: number; slopeX: number; slopeZ: number; trips: number; on: boolean; rolled: number; idle: number; away: number; yaw: number; notice: ReturnType<typeof unaware> };
  const blank = (): Person => ({ build: 0, tall: 1, clip: "", x: 0, y: 0, z: 0, phase: 0, slopeX: 0, slopeZ: 0, trips: -1, on: false, rolled: 0, idle: 0, away: 1e9, yaw: 0, notice: unaware() });
  const people = Array.from({ length: MOST }, blank);
  const ball = new Sphere(new Vector3(), 1.25);
  let time = 0, tick = 0;
  let reply: { person: Person; trip: number; start: number } | undefined;
  function greet(you: { x: number; y: number; z: number }, facing: number) {
    if (chapter.greet(you, facing, time)) return;
    const person = respondent(people, you, facing, paths.blocked);
    if (person) reply = { person, trip: person.trips, start: time + 0.45 };
  }
  /** The player, whom the camera follows closely. */
  const eye = { x: 0, z: 0 };

  function dress(i: number, seed: number, options: Parameters<typeof someone>[1]) {
    const look = someone(seed, options);
    if (/^(phone|check|sit1)$/.test(people[i].clip)) look.wears |= wearing("phone");
    cast.dress(i, look);
    people[i].build = look.build === "m" ? 0 : 1;
    people[i].tall = look.tall;
  }
  const slopes = (p: Person, x: number, z: number, yaw: number) => {
    const c = Math.cos(yaw), s = Math.sin(yaw), r = 0.28, top = (v: number) => Math.max(-0.3, Math.min(0.3, v));
    p.slopeX = top((world.elevationAt(x + c * r, z - s * r) - world.elevationAt(x - c * r, z + s * r)) / (2 * r));
    p.slopeZ = top((world.elevationAt(x + s * r, z + c * r) - world.elevationAt(x - s * r, z - c * r)) / (2 * r));
  };

  // Walkers have the first places in the cast, people who stay put the rest.
  const first = walkers.people.length, seated = new Map<string, number>(), free = Array.from({ length: MOST - first }, (_, i) => MOST - 1 - i);
  /** People who stand and talk together: their places in the cast, a number for the group and which hip each one leans on. */
  type Circle = { all: number[]; group: number; hips: (0 | 1)[] };
  const circles = new Map<number, { circle: Circle; who: number }>();
  const you = { x: 0, z: 0 }, scene: Scene = { time: 0, dt: 0, x: 0, z: 0, yaw: 0, own: 0, you, met: null, bend: 0, friend: 0, ahead: false, phone: false };
  let here: Spot[] = [], lastSpots = { x: 1e9, z: 1e9 };
  function settle(x: number, z: number) {
    if (Math.hypot(x - lastSpots.x, z - lastSpots.z) < 6) return;
    lastSpots = { x, z };
    here = spots.near(x, z, 104, MOST - first);
    const wanted = new Set(here.map((s) => s.id));
    for (const [id, i] of seated) if (!wanted.has(id)) { seated.delete(id); free.push(i); people[i].on = false; }
    let packs = 0;
    const at = new Matrix4(), turn = new Quaternion(), up = new Vector3(0, 1, 0), one = new Vector3(1, 1, 1);
    for (const s of here) {
      let i = seated.get(s.id);
      if (i === undefined) {
        i = free.pop()!;
        seated.set(s.id, i);
        const p = Object.assign(people[i], blank(), { on: true, clip: s.clip, x: s.x, z: s.z, yaw: s.yaw, y: world.elevationAt(s.x, s.z) + s.up, phase: (s.seed % 97) / 97 });
        dress(i, s.seed, { bag: s.bag });
        if (!s.up) slopes(p, s.x, s.z, s.yaw);
        if (s.clip.startsWith("lawn")) { p.y += 0.01; }
        cast.stand(i, p.x, p.y, p.z, s.yaw, p.slopeX, p.slopeZ);
      }
      if (s.pack && packs < 40) {
        const x = s.x + Math.cos(s.yaw) * 0.52, z = s.z - Math.sin(s.yaw) * 0.52;
        bags.setMatrixAt(packs++, at.compose(new Vector3(x, world.elevationAt(x, z) + 0.17, z), turn.setFromAxisAngle(up, s.yaw + 0.5), one));
      }
    }
    // Those of one group share the front of their ids. Someone alone, or on a phone, takes no turn to speak.
    const groups = new Map<string, Spot[]>();
    for (const s of here) if (/^(talk|stand)/.test(s.clip)) { const id = s.id.slice(0, s.id.indexOf(".")), list = groups.get(id); if (list) list.push(s); else groups.set(id, [s]); }
    circles.clear();
    for (const list of groups.values()) {
      const circle: Circle = { all: list.map((s) => seated.get(s.id)!), group: Math.floor(Math.abs(list[0].x) * 7 + Math.abs(list[0].z) * 131), hips: list.map((s) => (s.clip.endsWith("0") ? 0 : 1)) };
      circle.all.forEach((i, who) => circles.set(i, { circle, who }));
    }
    bags.count = packs;
    bags.visible = packs > 0;
    bags.instanceMatrix.needsUpdate = true;
  }

  /** One of a group that stands and talks. One speaks at a time, with their hands, and the others stand and look at them. */
  function converse(i: number, p: Person, { all, group, hips }: Circle, who: number, dt: number) {
    // Each is a little early or late, so answers overlap or leave a gap.
    const t = time + chance(group, 3) * 64 + (chance(group, who + 11) - 0.5) * 1.6, hip = hips[who], talks = speaking(t, who, group, all.length);
    const n = Math.floor((t - HANDS_DOWN) / TURN), now = speaker(n, group, all.length);
    // Listeners watch whoever speaks. The speaker's eyes go from one to the next.
    const at = now === who ? (who + 1 + (Math.floor(t / 2.3) % (all.length - 1))) % all.length : now, to = at < 0 ? null : people[all[at]];
    const close = Math.hypot(you.x - p.x, you.z - p.z) < 2.5, front = close ? bearing(p.x, p.z, p.yaw, you) : 9;
    // Someone who comes right up to them gets a look first, and then the talk goes on.
    if (!close) p.notice.seen = false;
    else if (!p.notice.seen && Math.abs(front) < 1.2) { p.notice.seen = true; p.notice.until = time + 1.4; }
    const goal = time < p.notice.until ? front : to ? bearing(p.x, p.z, p.yaw, to) : 0.3 * Math.sin(t * 0.23);
    p.notice.gaze += (Math.max(-1, Math.min(1, goal / EYES)) - p.notice.gaze) * (1 - Math.exp(-dt * 8));
    cast.mind(i, p.notice.gaze, 0, talks);
    if (talks === 0) cast.play(i, `stand${hip}`, t / 16);
    else if (talks === 1) cast.play(i, `talk${hip}`, t / 8);
    else cast.cross(i, `stand${hip}`, t / 16, `talk${hip}`, t / 8, talks);
  }

  function update(dt: number, x: number, z: number) {
    time += dt;
    tick++;
    if (reply && time >= reply.start + duration) reply = undefined;
    eye.x = you.x = x; eye.z = you.z = z;
    scene.time = time; scene.dt = dt;
    settle(x, z);
    walkers.step(Math.min(dt, 0.1), { x, z }, here);
    for (const [i, w] of walkers.people.entries()) {
      const p = people[i];
      p.on = w.on;
      if (!p.on) continue;
      const fresh = p.trips !== w.trips;
      if (fresh) {
        const d = dice(i * 131 + w.trips * 7919);
        p.trips = w.trips;
        p.phase = d();
        p.notice = unaware();
        const habit = d();
        p.clip = w.kind === "ride" ? "ride" : w.kind === "run" ? "run" : w.busy ? "phone" : habit < 0.1 ? "strap" : `walk${w.pace < 1.25 ? 0 : w.pace < 1.48 ? 1 : 2}`;
        p.idle = 0;
        dress(i, i * 1009 + w.trips * 31 + 17, { bag: w.kind === "walk" || d() < 0.6, runner: w.kind === "run" });
      }
      // Feet follow the ground a few people at a time. Heights are asked for every frame.
      if (fresh || (tick + i) % 5 === 0) slopes(p, w.x, w.z, w.yaw);
      const y = world.elevationAt(w.x, w.z);
      // Friends take turns to speak and look at each other now and then. The one behind on a narrow stretch looks ahead.
      const pal = w.leader ?? w.friend, pair = w.leader ? w.leader.own : i, who = w.leader ? 1 : 0;
      p.yaw = w.yaw;
      scene.friend = 0;
      if (pal && pal.on && strollLook(time, pair, who)) {
        const side = bearing(w.x, w.z, w.yaw, pal);
        if (Math.abs(side) > 0.9 && Math.abs(side) < 2.2 && Math.hypot(pal.x - w.x, pal.z - w.z) < 1.3) scene.friend = side > 0 ? 1 : -1;
      }
      const n = p.notice, aside = ASIDE[p.clip];
      scene.x = w.x; scene.z = w.z; scene.yaw = w.yaw; scene.own = i * 131 + w.trips;
      scene.met = w.met; scene.bend = w.bend; scene.phone = p.clip === "phone";
      scene.ahead = !aside || w.speed < 0.6 || p.idle > 0.02 || reply?.person === p;
      attend(n, scene);
      const turned = ease(n.turned);
      cast.mind(i, n.gaze, scene.phone ? turned - 1 : 0, pal && strollSpeaker(time, pair) === who ? 0.9 : 0);
      p.y = fresh ? y : p.y + (y - p.y) * (1 - Math.exp(-dt * 14));
      p.x = w.x; p.z = w.z;
      p.rolled += w.moved;
      const v = w.kind === "run" ? 2.95 : p.clip === "phone" ? 1.2 : p.clip === "strap" ? 1.3 : PACES[Number(p.clip.at(-1))] ?? 1.3;
      p.phase = (p.phase + (w.kind === "ride" ? w.moved / 4.6 : w.moved / (strideAt(v) * p.tall))) % 1;
      if (w.kind === "ride") cast.stand(i, p.x, p.y, p.z, w.yaw);
      else cast.stand(i, p.x, p.y, p.z, w.yaw, p.slopeX, p.slopeZ);
      // Someone held up comes to a stand, and walks on from there.
      const halt = w.kind === "ride" || (n.turned && p.idle < 0.02) ? 0 : Math.max(0, Math.min(1, (0.42 - w.speed) / 0.3));
      p.idle += (halt - p.idle) * (1 - Math.exp(-dt * 7));
      if (p.idle > 0.98) cast.play(i, i % 2 ? "stand0" : "stand1", time / 16 + i * 0.37);
      else if (p.idle > 0.02) cast.cross(i, p.clip, p.phase, i % 2 ? "stand0" : "stand1", time / 16 + i * 0.37, p.idle);
      else if (reply?.person === p && reply.trip === p.trips && time >= reply.start)
        cast.cross(i, p.clip, p.phase, `hello${p.clip.at(-1)}`, p.phase, gestureWeight(time - reply.start));
      else if (turned && aside) {
        const to = aside[n.side < 0 ? 0 : 1];
        if (turned < 1) cast.cross(i, p.clip, p.phase, to, p.phase, turned);
        else cast.play(i, to, p.phase);
      } else cast.play(i, p.clip, p.phase);
    }
    for (const s of here) {
      const i = seated.get(s.id)!, p = people[i], place = circles.get(i);
      if (place) { converse(i, p, place.circle, place.who, dt); continue; }
      cast.play(i, p.clip, p.phase + time / (SECONDS[p.clip] ?? 16));
      const own = i * 0.73, chat = p.clip === "sit3";
      // Those with a phone or a book look down at it.
      if (chat) cast.mind(i, Math.sin(time * 0.31 + own) * 0.7, 0, Math.sin(time * 0.42 + own * 2) > 0 ? 1 : 0);
      else if (/^(check|sit1|sit2|lawn1)$/.test(p.clip)) cast.mind(i, 0, -1);
      else cast.mind(i, Math.sin(time * 0.23 + own) * 0.8, 0);
    }
  }

  const empty = () => BUILDS.map(() => [[], [], []] as number[][]);
  let fine = FINE;
  /** Choose who is drawn, and how finely, for one view. */
  function cull(view: Volumes, covered?: (p: Person) => boolean) {
    chapter.cull(view, eye.x, eye.z, time);
    const seen = empty(), unseen = empty(), rolling: number[] = [];
    for (const [i, p] of people.entries()) {
      if (!p.on || covered?.(p)) continue;
      ball.center.set(p.x, p.y + 0.9, p.z);
      const away = Math.hypot(p.x - eye.x, p.z - eye.z);
      if (away > FAR) continue;
      // A little slack, so nobody flickers between two shapes.
      const level = away < fine ? 0 : away < FAIR ? 1 : 2;
      const visible = view.sphere(ball), casts = level < 2 && !visible && view.castsIntoView(ball);
      if (visible) seen[p.build][level].push(i);
      else if (casts) unseen[p.build][level].push(i);
      if (i < first && walkers.people[i].kind === "ride" && (visible || casts)) rolling.push(i);
    }
    cast.show(seen, unseen);
    bicycles.show(rolling.length, (n) => { const p = people[rolling[n]], w = walkers.people[rolling[n]]; return { x: p.x, y: p.y, z: p.z, yaw: w.yaw, slope: -p.slopeZ, rolled: p.rolled, phase: p.phase }; });
  }

  update(0, SPAWN.x, SPAWN.z);
  // For checks and pictures: everyone now near the player.
  if (new URLSearchParams(location.search).has("inspect"))
    Object.assign(window, { campusPeople: () => people.flatMap((p, i) => (p.on ? [{ x: p.x, y: p.y, z: p.z, clip: p.clip, kind: i < first ? walkers.people[i].kind : "still" }] : [])) });
  return {
    update,
    greet,
    cull,
    /** For a small picture on a slow computer. */
    lighten(on: boolean) {
      fine = on ? FINE_SMALL : FINE;
    },
    /** Where the people now near the player stand, for buses and riders to keep clear of. Fills and returns `into`.
     * With `soon`, also where those who walk will be that many seconds later. */
    places(into: { x: number; z: number }[], soon = 0) {
      into.length = 0;
      for (const p of people) if (p.on) into.push(p);
      if (soon) for (const w of walkers.people) if (w.on && w.speed > 0.3) into.push(later(w, soon));
      return into;
    },
  };
}
