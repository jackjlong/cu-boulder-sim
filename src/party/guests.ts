import { BoxGeometry, BufferGeometry, Color, CylinderGeometry, Float32BufferAttribute, InstancedMesh, Matrix4, MeshBasicMaterial, MeshStandardMaterial, Quaternion, Sphere, Vector3 } from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { createCast } from "../people/cast.ts";
import { dice } from "../people/dice.ts";
import { gaitPose, strideAt } from "../people/gait.ts";
import { someone } from "../people/look.ts";
import { grip, handTurn, shape, stand, talk } from "../people/postures.ts";
import { blend, type Pose } from "../people/skeleton.ts";
import { wearing } from "../people/stock.ts";
import type { Elevation } from "../site.ts";
import type { Volumes } from "../visibility.ts";
import { partyMove } from "./moves.ts";
import { STEP, partOf, untilDrop } from "./music.ts";
import { booth, DECK, fire, floor, middle, PORCH, SIDE_DECK, table } from "./place.ts";

// Some ninety guests: most dance on the beat, close together before the DJ. Some talk round the fire, on the porch, on the decks and
// by the table, and a few come and go.
// They step aside for players.

type Does = "dance" | "talk" | "walk" | "dj";
/** What a hand holds: a phone up in the air to film, or a cup. */
type Holds = "phone" | "cup" | undefined;
type Guest = {
  does: Does; holds: Holds; x: number; z: number; yaw: number; up?: number; build: 0 | 1; tall: number; style: number; late: number;
  /** How far they have stepped aside. */
  ox: number; oz: number;
  move: number; before: number; since: number; y: number; stale: number;
  /** For those who come and go: metres along the way, metres a second, seconds still to wait at its end. */
  gone: number; pace: number; wait: number; phase: number; speed: number;
};
type Spot = { x: number; z: number };
const DANCERS = 62, FINE = 7, FAIR = 20, ROOM = 0.72;
/** Where hands hold things, in metres from the soles, for somebody of ordinary height. */
const PHONE = [0.1, 1.86, -0.34] as const, CUP = [-0.23, 1.16, -0.33] as const;
/** From the street through the gate, between the truss and the hedge, to the fire. */
const way: Spot[] = [[-684, -92.6], [-697.4, -92.9], [-698.1, -95.2], [-698.4, -98.9], [-704.2, -99.9], [-707.4, -98.9], [-712.6, -98.9], [-714.2, -102.6]].map(([x, z]) => ({ x, z }));
const lengths = way.slice(1).map((p, i) => Math.hypot(p.x - way[i].x, p.z - way[i].z)), LONG = lengths.reduce((a, b) => a + b);
function along(d: number) {
  let i = 0;
  while (i < lengths.length - 1 && d > lengths[i]) d -= lengths[i++];
  const a = way[i], b = way[i + 1], t = d / lengths[i];
  return { x: a.x + (b.x - a.x) * t, z: a.z + (b.z - a.z) * t, yaw: Math.atan2(a.x - b.x, a.z - b.z) };
}
const toward = (x: number, z: number, at: Spot) => Math.atan2(x - at.x, z - at.z);
const near = (a: number, b: number) => Math.atan2(Math.sin(a - b), Math.cos(a - b));

/** One hand on a deck, the other to an ear or up in the air, the head on the beat. */
function djPose(beat: number): Pose {
  const down = 0.5 + 0.5 * Math.cos(beat * 2 * Math.PI), bar = Math.floor(beat / 16) % 4, up = bar === 3 ? 1 : 0, side = Math.floor(beat / 8) % 2 ? 1 : -1;
  const pose = shape({
    hips: [0.03 * Math.sin(beat * Math.PI), 0.93, 0], straight: 0.97 - 0.03 * down, pelvis: [0.05, 0, 0], trunk: [0.12 + 0.05 * down, 0.12 * side * (1 - up), 0], head: [up ? -0.05 : 0.2 + 0.12 * down, 0.1 * side, 0],
    feet: [{ x: -0.15, z: 0.03, out: 0.2 }, { x: 0.15, z: 0, out: 0.2, pitch: -0.2 * (1 - down) }],
    hands: [{ swing: 0.5, bend: 1 }, up ? { swing: 2.6 + 0.2 * down, out: 0.25, bend: 0.5 - 0.3 * down, across: 0.1, curl: 0.3 } : { swing: 0.5, bend: 1 }],
  });
  grip(pose, "left", [-0.3 - 0.05 * Math.sin(beat * 0.8), 1.12, -0.42], [-0.8, -0.6, 0.3], handTurn("left", [0.1, -0.1, -1], [0, -1, 0]), 0.35);
  if (!up) grip(pose, "right", [0.14 + 0.05 * Math.sin(beat * 0.5), 1.13, -0.42], [0.8, -0.6, 0.3], handTurn("right", [-0.1, -0.1, -1], [0, -1, 0]), 0.5);
  return pose;
}

/** Where the dancers stand: shoulder to shoulder by the DJ and looser behind, with a free place in the middle for the player. */
export function dancePlaces() {
  const d = dice(4107), places: Spot[] = [], [west, east, north, south] = [floor[0] + 0.6, floor[1] + 0.35, floor[2] + 0.7, floor[3] - 1.3];
  for (let i = 0; i < 9000 && places.length < DANCERS; i++) {
    const back = d() ** 1.5, x = east - (east - west) * back, z = north + (south - north) * d(), gap = (0.66 + 0.36 * back) * (i < 5000 ? 1 : 0.85);
    // The crowd is round before the DJ, and its corners are thin.
    if (Math.abs(z - booth.z) > 2.6 + 3.2 * Math.sqrt(1 - (back - 0.3) ** 2)) continue;
    if (Math.hypot(x - middle.x, z - middle.z) < 0.95 || (Math.abs(x - table.x) < 0.95 && Math.abs(z - table.z) < 1.3) || places.some((p) => Math.hypot(p.x - x, p.z - z) < gap)) continue;
    places.push({ x, z });
  }
  return places;
}

export function createGuests(ground: Elevation, deck: number) {
  const guests: Guest[] = [], d = dice(912);
  const add = (does: Does, x: number, z: number, yaw: number, more: Partial<Guest> = {}) =>
    void guests.push({ does, holds: undefined, x, z, yaw, build: 0, tall: 1, style: guests.length % 7, late: (d() - 0.5) * 0.09, ox: 0, oz: 0, move: 0, before: 0, since: -9, y: 0, stale: 1, gone: 0, pace: 0, wait: 0, phase: d(), speed: 0, ...more });
  add("dj", booth.x + 0.12, booth.z, Math.PI / 2, { up: deck });
  dancePlaces().forEach(({ x, z }, i) => add("dance", x, z, toward(x, z, booth) + (d() - 0.5) * 0.7, { holds: i % 5 === 1 ? "phone" : i % 6 === 2 ? "cup" : undefined }));
  add("dance", table.x, table.z + 0.1, Math.PI / 2 - 0.5, { up: ground(table.x, table.z) + table.high });
  // Two friends of the DJ beside the deck, and people at the rails of the two decks.
  for (const v of [-1, 1]) add("dance", booth.x + 0.75, booth.z + v * 1.15, Math.PI / 2 + v * 0.2, { up: deck });
  const west = Math.PI / 2;
  for (const [x, z, yaw, holds] of [[-700.05, -108.7, west, "phone"], [-700.05, -107.8, west + 0.1, 0], [-699.95, -106.95, west + 0.5, "cup"], [-699, -106.85, 2.5, 0], [-697.7, -106.85, 2.8, 0], [-696.8, -106.9, 2.7, "phone"]] as const) add("dance", x, z, yaw, { up: DECK, holds: holds || undefined });
  for (const [x, z, yaw, holds] of [[-703.9, -115.1, 2.6, 0], [-703.1, -115.05, 2.9, "phone"], [-702, -115.1, 3.1, "cup"]] as const) add("dance", x, z, yaw, { up: SIDE_DECK, holds: holds || undefined });
  for (const a of [0.5, 1.25, 2.6, 3.5, 4.9]) { const x = fire.x + Math.cos(a) * 1.5, z = fire.z + Math.sin(a) * 1.5; add("talk", x, z, toward(x, z, fire) + (d() - 0.5) * 0.5); }
  // On the porch, by the table and on the lawn before the porch.
  for (const [x, z, ax, az] of [[-699.9, -107.9, -699.1, -107.5], [-699, -107.3, -699.9, -107.8], [-695.4, -107.6, -694.6, -107.2], [-694.5, -107.1, -695.4, -107.6]]) add("talk", x, z, toward(x, z, { x: ax, z: az }), { up: PORCH });
  for (const [x, z, ax, az] of [[-709.4, -99.1, -708.3, -99.3], [-708.3, -99.2, -709.4, -99], [-697, -102.6, -696.2, -101.7], [-696.1, -101.5, -697, -102.5], [-696.9, -101.2, -696.3, -102.2]]) add("talk", x, z, toward(x, z, { x: ax, z: az }));
  for (let i = 0; i < 3; i++) add("walk", 0, 0, 0, { gone: (LONG * (i + 0.35)) / 1.5 % LONG, pace: (i % 2 ? -1 : 1) * (1.15 + 0.12 * i) });

  guests.forEach((g, i) => { if (g.does === "talk" && i % 2) g.holds = "cup"; });

  const cast = createCast({ capacity: guests.length, builds: ["m", "f"], details: [0, 1, 2], shadowsTo: 1 });
  cast.group.name = "party-guests";
  const warm = [0xc5503b, 0xe6d3b0, 0x274b78, 0x2c7a66, 0xe9e6df, 0x7a4b8c, 0xd99a2b, 0x31343d];
  guests.forEach((g, i) => {
    const look = someone(5200 + i * 7, { bag: false });
    g.build = look.build === "m" ? 0 : 1; g.tall = look.tall;
    cast.dress(i, { ...look, wears: look.wears & ~(i % 3 ? wearing("beanie", "cap") : wearing("beanie")), top: i % 3 ? warm[(i * 5) % 8] : look.top, face: { ...look.face!, age: Math.min(0.14, look.face!.age), smile: Math.max(0.45, look.face!.smile) } });
  });

  // ---- Phones and cups ----
  const painted = (g: BufferGeometry, hex: number, gain = 1) => { const c = new Color(hex).multiplyScalar(gain), flat = g.index ? g.toNonIndexed() : g; flat.deleteAttribute("uv"); return flat.setAttribute("color", new Float32BufferAttribute(Array.from({ length: flat.attributes.position.count }, () => [c.r, c.g, c.b]).flat(), 3)); };
  const has = (what: Holds) => guests.flatMap((g, i) => (g.holds === what ? [i] : [])), filming = has("phone"), cupped = has("cup");
  const phones = new InstancedMesh(painted(new BoxGeometry(0.076, 0.156, 0.009), 0x101114), new MeshStandardMaterial({ vertexColors: true, roughness: 0.4 }), filming.length);
  // The screen shows the stage: dark, with the lights in the middle.
  const picture = mergeGeometries([painted(new BoxGeometry(0.068, 0.144, 0.001).translate(0, 0, 0.0052), 0x4a63b8, 0.75), painted(new BoxGeometry(0.068, 0.045, 0.001).translate(0, 0.004, 0.0058), 0xff86c8, 1.5), painted(new BoxGeometry(0.03, 0.02, 0.001).translate(0, 0.004, 0.0064), 0xffffff, 1.6), painted(new BoxGeometry(0.007, 0.007, 0.001).translate(-0.024, 0.062, -0.0052), 0xffffff, 5)]);
  const screens = new InstancedMesh(picture, new MeshBasicMaterial({ vertexColors: true }), filming.length);
  const cups = new InstancedMesh(mergeGeometries([painted(new CylinderGeometry(0.047, 0.032, 0.118, 14, 1), 0xb3141c), painted(new CylinderGeometry(0.043, 0.043, 0.003, 14).translate(0, 0.0585, 0), 0xeceae4)]), new MeshStandardMaterial({ vertexColors: true, roughness: 0.45 }), cupped.length);
  for (const mesh of [phones, screens, cups]) { mesh.frustumCulled = false; cast.group.add(mesh); }
  const m = new Matrix4(), q = new Quaternion(), tilt = new Quaternion(), at = new Vector3(), one = new Vector3(1, 1, 1), up = new Vector3(0, 1, 0), across = new Vector3(1, 0, 0);
  /** Puts a thing at a place given in the figure's own metres. */
  const hand = (mesh: InstancedMesh, n: number, g: Guest, x: number, z: number, [a, b, c]: readonly number[], lift: number, lean: number) => {
    at.set(a, b + lift, c).multiplyScalar(g.tall).applyAxisAngle(up, g.yaw).add(new Vector3(x, g.y, z));
    mesh.setMatrixAt(n, m.compose(at, q.setFromAxisAngle(up, g.yaw).multiply(tilt.setFromAxisAngle(across, lean)), one));
  };
  /** The arm that holds the thing, on top of whatever the rest of the body does. */
  function holding(g: Guest, pose: Pose, beat: number) {
    const bob = 0.02 * Math.cos(beat * 2 * Math.PI);
    if (g.holds === "phone") grip(pose, "right", [PHONE[0] + 0.01, PHONE[1] - 0.06 + bob * 0.5, PHONE[2] + 0.02], [0.8, -0.7, 0.1], handTurn("right", [-0.1, 1, -0.1], [-0.3, 0.1, -1]), 0.8);
    else if (g.holds === "cup") grip(pose, "left", [CUP[0] - 0.045, CUP[1] + bob, CUP[2] + 0.06], [-0.8, -1, 0.3], handTurn("left", [0.35, 0.15, -1], [1, 0, 0.35]), 0.85);
    return pose;
  }

  const ball = new Sphere(new Vector3(), 1.3);
  let first = true, frame = 0;
  /** The dance of guest `i`, the same on every computer. */
  function wanted(g: Guest, i: number, beat: number, big: boolean) {
    if (g.up && g.up > 12) return big ? 2 : [0, 0, 1, 5][(Math.floor(beat / 32) + i) % 4];
    if (g.holds) return big ? 0 : (Math.floor(beat / 16) + i) % 2;
    if (big) return i % 3 ? 6 : 2;
    const bar = beat / 4, part = partOf(((Math.floor(bar) % STEP) + STEP) % STEP), left = untilDrop(bar), pick = Math.floor(beat / 16 + i * 0.37) * 7 + i * 5;
    if (part === "build" && left <= 2) return i % 4 ? 2 : 3;
    if (part === "break") return i % 3 === 0 ? 5 : i % 3 === 1 ? 0 : 1;
    if (part === "drop") return left > 0 && untilDrop(bar - 4) <= 4 ? (i % 4 ? 6 : 2) : [3, 1, 4, 0, 2, 6, 1, 3][pick % 8];
    return [0, 1, 0, 4, 1, 3][pick % 6];
  }
  return {
    group: cast.group,
    guests,
    /** `beat` counts beats of the music. `players` are those who need room. */
    update(dt: number, beat: number, time: number, big: boolean, players: readonly Spot[], eye: Spot) {
      frame++;
      guests.forEach((g, i) => {
        if (g.does === "walk") {
          if (g.wait > 0) { g.wait -= dt; g.speed *= Math.exp(-dt * 6); }
          else {
            g.speed += (Math.abs(g.pace) - g.speed) * (1 - Math.exp(-dt * 4));
            g.gone += Math.sign(g.pace) * g.speed * dt;
            if (g.gone > LONG || g.gone < 0) { g.gone = Math.max(0, Math.min(LONG, g.gone)); g.wait = 4 + 5 * ((i * 0.37) % 1); g.pace = -g.pace; }
          }
          const p = along(g.gone), yaw = g.wait > 0 ? g.yaw : p.yaw + (g.pace < 0 ? Math.PI : 0);
          g.x = p.x; g.z = p.z; g.yaw += near(yaw, g.yaw) * (first ? 1 : 1 - Math.exp(-dt * 6));
          g.phase = (g.phase + (g.speed * dt) / (strideAt(Math.max(0.3, g.speed)) * g.tall)) % 1;
        }
        // Step aside, and drift back when there is room again.
        const back = Math.exp(-dt * 0.9);
        g.ox *= back; g.oz *= back;
        if (!g.up) for (const p of players) {
          const dx = g.x + g.ox - p.x, dz = g.z + g.oz - p.z, away = Math.hypot(dx, dz);
          if (away >= ROOM) continue;
          const push = (ROOM - away) * (1 - Math.exp(-dt * 14)), k = away > 0.01 ? push / away : 0;
          g.ox += k ? dx * k : push; g.oz += dz * k;
        }
        const x = g.x + g.ox, z = g.z + g.oz, far = Math.hypot(x - eye.x, z - eye.z);
        g.y = g.up ?? ground(x, z);
        cast.stand(i, x, g.y, z, g.yaw);
        g.stale += dt;
        if (!first && far > 24 && (frame + i) % 2) return;
        g.stale = 0;
        let pose: Pose;
        if (g.does === "dj") { pose = big ? partyMove(beat, 1, 2) : djPose(beat); cast.mind(i, 0, -0.5); }
        else if (g.does === "dance") {
          const move = wanted(g, i, beat, big), now = beat + g.late;
          if (move !== g.move) { g.before = g.move; g.move = move; g.since = now; }
          pose = partyMove(now, g.style, move);
          const part = (now - g.since) / 0.7;
          if (part < 1 && part >= 0) pose = blend(partyMove(now, g.style, g.before), pose, part * part * (3 - 2 * part));
          cast.mind(i, 0.4 * Math.sin(time * 0.7 + i), 0);
        } else if (g.does === "talk") {
          const t = time + i * 2.7, says = Math.sin(time * 0.55 + i * 2.1) > 0.2;
          pose = says ? talk(t, { hip: i % 2 ? 1 : -1, lively: 0.9 }) : stand(t, { hip: i % 2 ? 1 : -1, look: 0.25 * Math.sin(time * 0.3 + i) });
          const s = Math.sin(time * 0.55 + i * 2.1), turn = Math.max(0, Math.min(1, (s - 0.05) / 0.3));
          if (turn > 0 && turn < 1) pose = blend(stand(t, { hip: i % 2 ? 1 : -1 }), talk(t, { hip: i % 2 ? 1 : -1, lively: 0.9 }), turn);
          cast.mind(i, 0.5 * Math.sin(time * 0.4 + i), 0, says ? 1 : 0);
        } else { const go = Math.min(1, g.speed / 0.6); pose = blend(stand(time + i), gaitPose(g.phase, Math.max(0.6, g.speed)), go); }
        cast.pose(i, holding(g, pose, beat), first);
        const n = g.holds === "phone" ? filming.indexOf(i) : g.holds === "cup" ? cupped.indexOf(i) : -1, bob = 0.02 * Math.cos(beat * 2 * Math.PI);
        if (g.holds === "phone") for (const mesh of [phones, screens]) hand(mesh, n, g, x, z, PHONE, 0.05 + bob * 0.5, 0.1);
        else if (g.holds === "cup") hand(cups, n, g, x, z, CUP, 0.02 + bob, 0);
      });
      for (const mesh of [phones, screens, cups]) mesh.instanceMatrix.needsUpdate = true;
      first = false;
    },
    /** After nobody was near, so that no one slides in from an old pose. */
    rest() { first = true; },
    cull(view: Volumes, eye: Spot) {
      const seen = [[[], [], []], [[], [], []]] as number[][][], unseen = [[[], [], []], [[], [], []]] as number[][][];
      guests.forEach((g, i) => {
        ball.center.set(g.x + g.ox, g.y + 1, g.z + g.oz);
        const away = Math.hypot(ball.center.x - eye.x, ball.center.z - eye.z), level = away < FINE ? 0 : away < FAIR ? 1 : 2;
        if (view.sphere(ball)) seen[g.build][level].push(i);
        else if (level < 2 && view.castsIntoView(ball)) unseen[g.build][level].push(i);
      });
      cast.show(seen, unseen);
    },
  };
}
