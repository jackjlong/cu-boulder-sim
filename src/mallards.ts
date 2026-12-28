import { Color, Float32BufferAttribute, Group, Mesh, MeshStandardMaterial, PlaneGeometry, SphereGeometry } from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { MeshBasicNodeMaterial } from "three/webgpu";
import { daylight } from "./surfaces/index.ts";
import { abs, color, cos, length, mix, positionLocal, smoothstep, vec2 } from "three/tsl";
import { breezeTime } from "./breeze.ts";
import { bridgeAngle, bridgePoint, waterLevel } from "./varsitySite.ts";

// Measurements in centimetres, bill pointing down +X. Batch each side of the neck joint separately.
function plumage(drake: boolean, material: MeshStandardMaterial) {
  const pieces: SphereGeometry[] = [];
  function oval(hex: number, x: number, y: number, z: number, rx: number, ry: number, rz: number, tilt = 0, n = 8) {
    const g = new SphereGeometry(1, n, n / 2).scale(rx, ry, rz).rotateZ(tilt).translate(x, y, z);
    const rgb = new Float32BufferAttribute(new Float32Array(g.attributes.position.count * 3), 3);
    const c = new Color(hex);
    for (let i = 0; i < rgb.count; i++) rgb.setXYZ(i, c.r, c.g, c.b);
    g.setAttribute("color", rgb);
    pieces.push(g);
  }
  function join() {
    const mesh = new Mesh(mergeGeometries(pieces.splice(0)).scale(0.01, 0.01, 0.01), material);
    mesh.receiveShadow = true;
    return mesh;
  }

  const dark = 0x211d1b, cream = 0xf5ead3;
  const flank = drake ? 0xbbb9ae : 0xb68652, breast = drake ? 0x783923 : 0x986536;
  oval(flank, -1, 3, 0, 21, 11, 10, 0.05, 20);
  oval(breast, 12, 6, 0, 10, 10, 9, 0.15, 16);
  oval(drake ? 0x202126 : 0x513825, -17, 4, 0, 9, 7, 8, -0.17, 12);
  oval(drake ? cream : 0xc19968, -22, 8, 0, 9, 1.6, 6, -0.31);
  oval(dark, -21, 10, 0, 8, 1.7, 4, -0.29);
  if (drake) oval(dark, -23, 12, 0, 3.8, 1, 1.8, -0.72);

  for (const side of [-1, 1]) {
    // Folded flight feathers and the white bars edging the blue speculum.
    oval(0x40372f, -9, 10, side * 5, 15, 3, 4, -0.02, 12);
    oval(cream, -10, 8.3, side * 8, 6.6, 2.35, 1.6, -0.15);
    oval(0x20202a, -10, 8.3, side * 8.3, 6.1, 1.95, 1.6, -0.15);
    oval(0x354c99, -10, 8.3, side * 8.6, 5.4, 1.5, 1.5, -0.15);
    oval(drake ? 0x82796b : 0x68492f, -3, 11, side * 5, 13, 3.7, 4.6, 0, 12);
    for (let i = 0; i < 6; i++) {
      const x = -12 + i * 3.3;
      oval(drake ? 0xaaa598 : 0xc19863, x, 12, side * 7, 5, 1.5, 2.4, 0.16);
      oval(drake ? 0x695f54 : 0x513827, x, 12.4, side * 7.2, 4.1, 1.3, 2.2, 0.16);
      if (!drake) {
        oval(0x67442d, x + 6, 5, side * 9.6, 2.2, 0.85, 0.6, 0.35);
        oval(0x533522, x + 8, 2, side * 9.3, 2.1, 0.7, 0.6, 0.35);
      }
    }
  }
  const body = join();

  // Pivot just inside the breast so the throat stays attached through the entire stroke.
  const green = 0x105242;
  oval(breast, 0, 2, 0, 6.2, 5, 5.8, 0, 12);
  oval(drake ? cream : 0xb98a55, 0, 5, 0, 5.6, 1.5, 5.4, -0.08, 12);
  oval(drake ? green : 0xb88b59, 0, 8, 0, 5.4, 4.6, 5.2, 0, 12);
  oval(drake ? green : 0xd2a773, 2, 12, 0, 7, 6.6, 6, 0.08, 20);
  oval(drake ? 0x103633 : 0x5d402a, 2, 15.3, 0, 6, 3.6, 5, 0.08, 12);
  oval(dark, 11.4, 9.8, 0, 5.2, 0.85, 2.8, -0.13, 12);
  oval(drake ? 0xefba34 : 0xcc7937, 11, 10.6, 0, 5.5, 1.4, 2.95, -0.17, 12);
  oval(dark, 16, 9.9, 0, 0.8, 0.48, 1.2);
  for (const side of [-1, 1]) {
    if (!drake) oval(0x513324, 0, 13.1, side * 5.36, 5.2, 0.95, 0.64, -0.08);
    oval(0x120f0c, 4, 13, side * 5.6, 0.93, 0.93, 0.62);
    oval(cream, 4.3, 13.3, side * 6.13, 0.21, 0.21, 0.12);
    oval(0x573822, 10, 11.6, side * 1.5, 0.68, 0.25, 0.31, -0.17);
  }
  const head = join();
  body.add(head);
  return body;
}

// A short train of diverging crests and a soft contact shadow on one waterline quad.
function wake() {
  const material = new MeshBasicNodeMaterial({ transparent: true, depthWrite: false });
  const x = positionLocal.x, z = positionLocal.z;
  const shadow = smoothstep(0.45, 1.15, length(vec2(x.mul(3.5), z.mul(7)))).oneMinus();
  const behind = x.negate().add(0.21);
  const edge = abs(z).sub(behind.mul(0.32)).sub(0.04);
  const envelope = smoothstep(0, 0.25, behind).mul(smoothstep(0.32, 1.32, behind).oneMinus());
  const ripple = cos(edge.mul(76).sub(breezeTime.mul(2.6)).add(x.mul(x).mul(5)));
  const crest = smoothstep(0.48, 1, ripple).mul(smoothstep(0, 0.16, abs(edge)).oneMinus());
  material.colorNode = mix(color(0xc5dfd7), color(0x142320), shadow).mul(daylight);
  material.opacityNode = shadow.mul(0.48).add(crest.mul(envelope).mul(0.29));
  return new Mesh(new PlaneGeometry(1.42, 1.2).rotateX(-Math.PI / 2).translate(-0.41, 0.008, 0), material);
}

export function mallards() {
  const group = new Group();
  group.name = "varsity-mallards";
  const center = bridgePoint(0, -8);
  group.position.set(center.x, waterLevel, center.z);
  group.rotation.y = -bridgeAngle;
  const material = new MeshStandardMaterial({ vertexColors: true, roughness: 0.72 });
  const drake = plumage(true, material), hen = plumage(false, material);
  const trail = wake();
  const flock = [drake, hen, drake.clone()].map((body, i) => {
    const bird = new Group();
    bird.add(body, trail.clone());
    group.add(bird);
    body.scale.setScalar([1, 0.91, 0.96][i]);
    const offset = [0, 0.75, -0.7][i];
    return { bird, body, head: body.children[0], u: 5.6 + offset, v: 3.05 + offset };
  });

  let last = -1;
  function animate() {
    const t = breezeTime.value;
    if (last === t) return;
    last = t;
    flock.forEach(({ bird, body, head, u, v }, i) => {
      const a = Math.PI / 2 + (i - 1) * 0.52 - t * 0.105;
      bird.position.set(u * Math.cos(a), 0, v * Math.sin(a));
      bird.rotation.y = Math.atan2(v * Math.cos(a), u * Math.sin(a));
      const stroke = Math.sin(t * 3.2 + i * 2.3);
      body.position.y = 0.005 * stroke;
      body.rotation.x = 0.035 * Math.sin(t * 2.2 + i);
      head.position.set(0.138 + stroke * 0.009, 0.103 + stroke * 0.008, 0);
      head.rotation.z = 0.075 * stroke;
      head.rotation.y = 0.32 * Math.sin(t * 0.82 + i * 4);
    });
  }
  animate();
  return { group, animate };
}
