import { BufferGeometry, Color, ConeGeometry, DataTexture, DoubleSide, Float32BufferAttribute, Group, InstancedBufferAttribute, InstancedBufferGeometry, InstancedMesh, LinearFilter, LinearMipmapLinearFilter, Matrix4, Mesh, MeshStandardMaterial, OneFactor, PlaneGeometry, Quaternion, RedFormat, RepeatWrapping, Vector3 } from "three";
import { CustomBlending, MeshBasicNodeMaterial, type Node } from "three/webgpu";
import { attribute, cameraPosition, cameraProjectionMatrix, cameraViewMatrix, float, mix, mx_noise_float, normalWorld, positionGeometry, positionLocal, positionWorld, smoothstep, texture, uniform, varying, vec2, vec3, vec4 } from "three/tsl";
import { dice } from "../people/dice.ts";
import { addLight, night, type LocalLight } from "../surfaces/index.ts";
import { partOf, STEP } from "./music.ts";
import { booth, middle } from "./place.ts";
import type { Yard } from "./yard.ts";

// The lights of the party, all on the beat of the music: six moving heads with beams in the haze, washes over the floor, warm
// strings above, and the fire. On a big drop everything goes white and paper falls.

/** Soft clouds that repeat, 256 pixels wide, worked out once. A look at this costs far less than noise in every pixel. */
function clouds256() {
  const n = 256, d = dice(77), out = new Float32Array(n * n), data = new Uint8Array(n * n);
  for (const [cells, share] of [[4, 0.5], [8, 0.27], [16, 0.14], [32, 0.09]]) {
    const net = Float32Array.from({ length: cells * cells }, d), at = (x: number, y: number) => net[(y % cells) * cells + (x % cells)], ease = (t: number) => t * t * (3 - 2 * t);
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
      const u = (i / n) * cells, v = (j / n) * cells, x = Math.floor(u), y = Math.floor(v), a = ease(u - x), b = ease(v - y);
      out[j * n + i] += share * ((at(x, y) * (1 - a) + at(x + 1, y) * a) * (1 - b) + (at(x, y + 1) * (1 - a) + at(x + 1, y + 1) * a) * b);
    }
  }
  out.forEach((v, i) => { data[i] = 255 * Math.max(0, Math.min(1, (v - 0.22) / 0.56)); });
  const map = new DataTexture(data, n, n, RedFormat);
  map.wrapS = map.wrapT = RepeatWrapping; map.minFilter = LinearMipmapLinearFilter; map.magFilter = LinearFilter; map.generateMipmaps = true; map.needsUpdate = true;
  return map;
}

const palettes = [[0xff1f8f, 0x2f55ff, 0xff9a1f], [0xff2d6a, 0xffa01f, 0x8a3cff], [0x2a6bff, 0xff2fa8, 0x19c8ff]];
const LONG = 13, PAPER = 700;
type F = Node<"float">;

export function createPartyLights(yard: Yard) {
  const group = new Group();
  group.name = "party-lights";
  const lamps: LocalLight[] = [], keep = (light: LocalLight) => (lamps.push(light), light);
  const mid = [middle.x, yard.heads[0].y - 1, middle.z] as const;
  const spots = yard.heads.map((h) => keep(addLight({ at: [h.x, h.y, h.z], aim: [-1, -0.6, 0], color: 0xffffff, strength: 0, reach: 17, spread: 13, shine: 0.75 })));
  const washes = [-1, 1].map((s) => keep(addLight({ at: [mid[0] + 1.5, mid[1] + 0.6, mid[2] + s * 3], color: 0xffffff, strength: 1, reach: 11 })));
  const table = keep(addLight({ at: [booth.x - 0.1, yard.deck + 1.5, booth.z], color: 0x8fb6ff, strength: 1.2, reach: 3.5 }));
  // The strings, the porch, and the two decks.
  const warm = [[-711.5, mid[1] + 0.8, -101], [-711.5, mid[1] + 0.8, -107.5], [-706, mid[1] + 1.1, -104], [-697, 12.6, -107.4], [-698.6, 15.9, -107.9], [-702.5, 15.6, -116.5], [-692.07, 16.8, -107.4]].map(([x, y, z]) => keep(addLight({ at: [x, y, z], color: 0xffb566, strength: 5, reach: 8 })));
  const { x: fx, y: fy, z: fz } = yard.fireAt, blaze = keep(addLight({ at: [fx, fy + 0.7, fz], color: 0xff8a35, strength: 11, reach: 9, shine: 1.1 }));

  const sky = clouds256(), cloud = (u: unknown, v: unknown) => texture(sky, vec2(u as F, v as F)).r as unknown as F;
  const additive = () => new MeshBasicNodeMaterial({ transparent: true, depthWrite: false, fog: false, side: DoubleSide, blending: CustomBlending, blendSrc: OneFactor, blendDst: OneFactor });
  // ---- The shine of the bulbs ----
  // One draw for all of them. As lights of their own they would crowd out those that fall on people.
  const halo = additive(), halos = new InstancedBufferGeometry();
  halos.setAttribute("position", new Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)).setIndex([0, 1, 2, 0, 2, 3]);
  halos.setAttribute("bulb", new InstancedBufferAttribute(new Float32Array(yard.bulbs.flatMap(({ x, y, z }) => [x, y, z])), 3));
  halos.instanceCount = yard.bulbs.length;
  {
    const bulb = attribute("bulb", "vec3") as unknown as Node<"vec3">, toEye = cameraPosition.sub(bulb), far = toEye.length().max(0.01);
    const middle = cameraViewMatrix.mul(vec4(bulb.add(toEye.div(far).mul(0.12)), 1));
    halo.vertexNode = cameraProjectionMatrix.mul(vec4(middle.xy.add(positionGeometry.xy.mul(far.mul(0.0016).add(0.17))), middle.zw));
    const out = varying(positionGeometry.xy).length();
    halo.colorNode = vec4(vec3(1, 0.5, 0.15).mul(smoothstep(1, 0, out).pow(3).mul(0.3).add(smoothstep(0.24, 0.1, out).mul(1.2))).mul(night), 0);
  }
  const shine = new Mesh(halos, halo);
  shine.name = "party-halos"; shine.frustumCulled = false; shine.renderOrder = 20;

  // ---- Beams ----
  const beamGlow = additive(), haze = uniform(1), now = uniform(0);
  {
    const along = positionLocal.y.negate() as unknown as F, look = cameraPosition.sub(positionWorld).normalize();
    // Brightest through the middle of the cone, fading along it, with slow smoke.
    const middleOf = normalWorld.dot(look).abs().pow(2.2) as F, smoke = cloud(positionWorld.x.add(positionWorld.z).mul(0.11).add(now.mul(0.02)), positionWorld.y.mul(0.17).sub(positionWorld.z.mul(0.05)).sub(now.mul(0.011))).mul(1.1).add(0.2) as F;
    beamGlow.colorNode = vec4(vec3(middleOf.mul(smoke).mul(smoothstep(1, 0.05, along)).mul(float(0.05).add(smoothstep(0.3, 0, along).mul(0.12))).mul(smoothstep(yard.fireAt.y, yard.fireAt.y + 1.7, positionWorld.y)).mul(haze)), 0);
  }
  const cone = new ConeGeometry(Math.tan((9 * Math.PI) / 180), 1, 28, 1, true).translate(0, -0.5, 0);
  const beams = new InstancedMesh(cone, beamGlow, spots.length);
  beams.frustumCulled = false; beams.renderOrder = 21;
  for (let i = 0; i < spots.length; i++) beams.setColorAt(i, new Color(0));

  // ---- Smoke over the floor, in the colours of the lights ----
  const fog = additive(), puffs = 11;
  {
    const across = positionLocal.x as unknown as F, high = positionLocal.y as unknown as F, wide = positionWorld.x.sub(positionWorld.z);
    const body = cloud(wide.mul(0.07).add(now.mul(0.017)), positionWorld.y.mul(0.13).sub(now.mul(0.01))).mul(cloud(wide.mul(0.19).sub(now.mul(0.023)), positionWorld.y.mul(0.31))).mul(3.4).sub(0.25).max(0) as F;
    const soft = smoothstep(0.5, 0.05, across.abs()).mul(smoothstep(0, 0.22, high)).mul(smoothstep(1, 0.25, high)) as F;
    // Nothing where the eye is inside it.
    fog.colorNode = vec4(vec3(body.mul(soft).mul(smoothstep(0.6, 3, cameraPosition.distance(positionWorld))).mul(0.085)), 0);
  }
  const smoke = new InstancedMesh(new PlaneGeometry(1, 1).translate(0, 0.5, 0), fog, puffs);
  smoke.name = "party-smoke"; beams.name = "party-beams";
  smoke.frustumCulled = false; smoke.renderOrder = 20;
  const clouds = Array.from({ length: puffs }, (_, i) => { smoke.setColorAt(i, new Color(0)); const a = (i * 0.618) % 1; return new Vector3(-705.8 - 8 * a, fy - 0.25, -109 + 10.6 * ((i * 0.381 + 0.1) % 1)); });

  // ---- Windows: the rooms are lit and full, two of them in the colours of the party ----
  const glow = additive(), panes: [x: number, y: number, z: number, w: number, h: number, west: boolean, tone: number][] = [
    [-700.41, 11.15, -111.6, 1.75, 1.35, true, 0], [-700.41, 11.15, -114.4, 1.75, 1.35, true, 1], [-700.41, 14.15, -111.6, 1.75, 1.35, true, 2], [-700.41, 14.15, -117.5, 1.75, 1.35, true, 0],
    [-698.0, 13.64, -108.84, 1.5, 1.85, false, 0], [-698.0, 16.34, -108.84, 1.6, 1.35, false, 1], [-686.15, 13.64, -108.84, 1.5, 1.85, false, 0], [-694.62, 14.15, -109.69, 1.75, 1.35, false, 0], [-692.07, 14.15, -109.69, 1.75, 1.35, false, 2], [-689.52, 14.15, -109.69, 1.75, 1.35, false, 0],
  ];
  glow.colorNode = vec4(vec3(smoothstep(-0.7, 0.6, positionLocal.y).mul(0.5).add(0.3)), 0);
  const rooms = panes.map(([x, y, z, w, h, faceWest, tone]) => {
    const pane = new InstancedMesh(new PlaneGeometry(1, 1), glow, 1), g = pane; g.position.set(x, y + h / 2, z); g.scale.set(w, h, 1); if (faceWest) g.rotation.y = -Math.PI / 2;
    g.setMatrixAt(0, new Matrix4()); g.setColorAt(0, new Color(0xffa64d)); return { mesh: g, tone };
  });

  // ---- Fire ----
  const flame = additive(), blast = uniform(1);
  {
    const up = positionLocal.y as unknown as F, t = now.mul(1.7), wave = mx_noise_float(vec3(positionWorld.x.mul(5), positionWorld.y.mul(2.6).sub(t.mul(1.9)), positionWorld.z.mul(5).add(t.mul(0.4)))) as F;
    const edge = smoothstep(0, 0.55, normalWorld.dot(cameraPosition.sub(positionWorld).normalize()).abs()) as F;
    const body = edge.mul(smoothstep(1.05, 0.1, up.add(wave.mul(0.42)))).mul(smoothstep(0, 0.1, up)) as F;
    flame.colorNode = vec4(mix(vec3(1.5, 0.26, 0.03), vec3(2.2, 1.15, 0.32), smoothstep(0.35, 0.95, body)).mul(body).mul(0.85).mul(blast), 0);
    flame.positionNode = positionLocal.add(vec3(mx_noise_float(vec3(positionLocal.y.mul(2.4).sub(t.mul(1.5)), t, 0)).mul(0.17).mul(up), 0, mx_noise_float(vec3(positionLocal.y.mul(2.4).sub(t.mul(1.4)), 9, t)).mul(0.17).mul(up)));
  }
  const tongues = [[0, 0, 0.3, 1], [0.13, 0.07, 0.19, 0.72], [-0.12, 0.1, 0.18, 0.66], [0.02, -0.14, 0.17, 0.6]].map(([x, z, r, h]) => {
    const g = new ConeGeometry(r, 1, 16, 12, true).translate(0, 0.5, 0), p = g.attributes.position;
    // Round below and drawn out to a point above.
    for (let i = 0; i < p.count; i++) { const y = p.getY(i), k = (Math.sin(Math.min(1, y * 1.5 + 0.22) * Math.PI * 0.62) * (1 - y ** 2.2)) / Math.max(0.05, 1 - y); p.setXYZ(i, p.getX(i) * k, y, p.getZ(i) * k); }
    g.computeVertexNormals();
    const mesh = new Mesh(g, flame); mesh.position.set(fx + x, fy + 0.06, fz + z); mesh.scale.y = h; mesh.renderOrder = 22; return mesh;
  });
  const sparks = new BufferGeometry().setAttribute("position", new Float32BufferAttribute([-0.011, -0.011, 0, 0.011, -0.011, 0, 0, 0.014, 0], 3));
  const ember = new InstancedMesh(sparks, (() => { const m = additive(); m.colorNode = vec4(vec3(3, 0.9, 0.16), 0); return m; })(), 26);
  ember.frustumCulled = false;

  // ---- The strip on the table, and paper ----
  const strip = additive(), stripTone = uniform(new Color(1, 0, 0.4));
  strip.colorNode = vec4(stripTone as never, 0);
  const lines = [0.12, 0.5, 0.88].map((up) => { const m = new Mesh(new PlaneGeometry(1.86, 0.028).rotateY(-Math.PI / 2), strip); m.position.set(booth.x - 0.62 - 0.325, yard.deck + up, booth.z); return m; });
  const paper = new InstancedMesh(new PlaneGeometry(0.045, 0.028), new MeshStandardMaterial({ side: DoubleSide, roughness: 0.55, emissive: 0x222222 }), PAPER);
  paper.frustumCulled = false; paper.visible = false;
  const bits = Array.from({ length: PAPER }, (_, i) => { paper.setColorAt(i, new Color([0xcfb87c, 0xf4efe2, 0xffffff, 0xe0b040, 0xff5a8a][i % 5])); return { p: new Vector3(), v: new Vector3(), spin: 2 + (i % 7), start: 0 }; });
  group.add(shine, beams, smoke, ...rooms.map(({ mesh }) => mesh), ...tongues, ember, ...lines, paper);

  const m = new Matrix4(), q = new Quaternion(), scale = new Vector3(), downward = new Vector3(0, -1, 0), way = new Vector3(), tone = new Color(), spot = new Vector3(), axis = new Vector3();
  const white = new Color(1, 1, 1);
  let fell = Infinity;
  return {
    group,
    /** Paper out of both speakers. */
    burst() {
      fell = 0; paper.visible = true;
      bits.forEach((b, i) => { const s = i % 2 ? 1 : -1, r = (k: number) => ((Math.sin(i * k) * 43758.5) % 1); b.p.set(booth.x - 0.8, yard.deck + 1.9, booth.z + s * 2.35); b.v.set(-3 - 6 * Math.abs(r(12.9)), 6 + 5 * Math.abs(r(78.2)), -s * 1.4 + 2.6 * r(37.7)); b.start = Math.abs(r(5.1)) * 0.35; });
    },
    /** `beat` counts beats of the music, `big` is 1 just after a drop that the crowd has earned. */
    update(dt: number, beat: number, big: number, calm: boolean, eye: { x: number; z: number }, gain: number) {
      now.value += dt;
      const bar = beat / 4, own = Math.floor(bar / STEP) % 3, part = partOf(((bar % STEP) + STEP) % STEP), into = beat - Math.floor(beat), colours = palettes[(own + 3) % 3];
      const kick = part === "break" ? 0.35 : Math.exp(-into * 4.2), drop = part === "drop", build = part === "build", rising = build ? ((bar % 4) + 0) / 4 : 0;
      const power = drop ? 1 : build ? 0.35 + 0.5 * rising : part === "break" ? 0.4 : 0.62, turn = Math.floor(beat / (drop ? 4 : 8));
      // White for two beats when the drop lands, and then all the colour at once.
      const struck = Math.max(0, Math.min(1, (big - 0.78) / 0.14));
      spots.forEach((light, i) => {
        const h = yard.heads[i], side = i - 2.5, slow = (beat * Math.PI) / (drop ? 4 : 8);
        // Together they fan, cross and sweep over the heads of the crowd.
        const across = side * 0.17 + 0.5 * Math.sin(slow + (turn % 2 ? i * 0.55 : side > 0 ? Math.PI : 0)), dip = 0.42 + 0.2 * Math.sin(slow * 0.5 + i * 0.7) - 0.34 * rising;
        way.set(-1, -dip, across).normalize();
        const flash = calm ? 0.75 : drop ? 0.35 + 0.85 * (((Math.floor(beat * 2) + i) % 2 ? 0.45 : 1) * Math.exp(-(beat * 2 - Math.floor(beat * 2)) * 1.4)) : 0.55 + 0.45 * kick;
        tone.set(colours[(i + turn) % 3]).lerp(white, Math.max(0.1, struck));
        light.move(h.x, h.y, h.z, [way.x, way.y, way.z]);
        light.set(tone.getHex(), 105 * gain * power * flash * (1 + 1.2 * big));
        beams.setMatrixAt(i, m.compose(h, q.setFromUnitVectors(downward, way), scale.set(LONG, LONG, LONG)));
        beams.setColorAt(i, tone.multiplyScalar(power * flash * (1.5 + 2 * big)));
      });
      beams.instanceMatrix.needsUpdate = true; beams.instanceColor!.needsUpdate = true;
      washes.forEach((light, i) => light.set(tone.set(colours[(turn + i) % 3]).lerp(white, struck).getHex(), (calm ? 5 : 2 + 9 * kick) * gain * power * (1 + 1.6 * big)));
      clouds.forEach((at, i) => {
        const sway = 0.5 * Math.sin(now.value * 0.21 + i * 1.7);
        smoke.setMatrixAt(i, m.compose(spot.copy(at).setX(at.x + sway), q.setFromAxisAngle(axis.set(0, 1, 0), Math.atan2(eye.x - at.x, eye.z - at.z)), scale.set(5.4, 2.5 + 0.6 * Math.sin(i), 1)));
        smoke.setColorAt(i, tone.set(colours[(turn + i) % 3]).lerp(white, struck * 0.7).multiplyScalar(gain * power * (0.55 + 0.75 * kick) * (1 + 1.5 * big)));
      });
      smoke.instanceMatrix.needsUpdate = smoke.instanceColor!.needsUpdate = true;
      for (const { mesh, tone: kind } of rooms) { mesh.setColorAt(0, tone.set(kind ? colours[(turn + kind) % 3] : 0xffa04a).multiplyScalar(gain * (kind ? 0.35 + 0.9 * kick * power : 0.75))); mesh.instanceColor!.needsUpdate = true; }
      warm.forEach((light, i) => light.set(0xffb566, (i > 3 ? 2.2 : 5) * gain));
      table.set(0x9dbfff, 1.6 * gain);
      (stripTone.value as Color).set(colours[turn % 3]).multiplyScalar((calm ? 1 : 0.5 + 1.6 * kick) * power * 1.6);
      const flicker = 0.8 + 0.13 * Math.sin(now.value * 11.3) + 0.1 * Math.sin(now.value * 17.9 + 1) + 0.08 * Math.sin(now.value * 5.1);
      blaze.set(0xff8a35, 12 * gain * flicker); blast.value = 0.8 + 0.3 * flicker;
      for (let i = 0; i < 26; i++) {
        const life = (now.value * (0.32 + (i % 5) * 0.05) + i * 0.381) % 1, a = i * 2.4 + life * 2;
        spot.set(fx + Math.cos(a) * (0.08 + life * 0.35), fy + 0.4 + life * 2.4, fz + Math.sin(a * 1.3) * (0.08 + life * 0.35));
        ember.setMatrixAt(i, m.compose(spot, q.setFromAxisAngle(axis.set(0, 1, 0), a), scale.setScalar(1.1 * (1 - life))));
      }
      ember.instanceMatrix.needsUpdate = true;
      if (paper.visible) {
        fell += dt;
        bits.forEach((b, i) => {
          if (fell > b.start) {
            // Paper loses its push at once and then drifts down.
            const drag = Math.exp(-dt * 1.9); b.v.multiplyScalar(drag); b.v.y -= dt * (b.v.y > -0.5 ? 3.6 : 0); b.v.x += Math.sin(fell * 3 + i) * dt * 0.7; b.v.z += Math.cos(fell * 2.6 + i * 2) * dt * 0.7;
            if (b.p.y > fy + 0.02) b.p.addScaledVector(b.v, dt);
          }
          paper.setMatrixAt(i, m.compose(b.p, q.setFromAxisAngle(axis.set(Math.sin(i), Math.cos(i * 1.7), Math.sin(i * 3.1)).normalize(), b.p.y > fy + 0.03 ? fell * b.spin : i), scale.setScalar(fell > b.start ? 1 : 0)));
        });
        paper.instanceMatrix.needsUpdate = true;
        if (fell > 22) paper.visible = false;
      }
    },
    lamps,
    remove() { for (const lamp of lamps) lamp.remove(); },
  };
}
