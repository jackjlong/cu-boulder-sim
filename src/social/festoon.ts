import {
  BoxGeometry, BufferGeometry, Color, CylinderGeometry, DoubleSide, Float32BufferAttribute,
  Group, Mesh, MeshBasicMaterial, MeshStandardMaterial, SphereGeometry,
} from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { addLight } from "../surfaces/index.ts";

// Batch the little fittings and fabric into one draw, with a separate draw for warm bulbs.
export function festoon(x: number, z: number, grade: (x: number, z: number) => number) {
  const group = new Group();
  group.name = "Quad festoon";
  const parts: BufferGeometry[] = [], bulbs: BufferGeometry[] = [];
  const brass = 0xdca751, ink = 0x25232a, wood = 0x965433;
  function add(geometry: BufferGeometry, color: number, east: number, y: number, south: number) {
    const g = geometry.index ? geometry.toNonIndexed() : geometry;
    g.deleteAttribute("uv");
    const tint = new Color(color), rgb = new Float32Array(g.attributes.position.count * 3);
    for (let i = 0; i < rgb.length; i += 3) tint.toArray(rgb, i);
    g.setAttribute("color", new Float32BufferAttribute(rgb, 3));
    parts.push(g.translate(east, y, south));
  }

  const span = 3.45;
  const height = (s: number) => grade(x, z) + 2.84 + 0.57 * (s / span) ** 2;
  for (const s of [-span, span]) {
    const ground = grade(x, z + s), h = height(s) - ground;
    add(new CylinderGeometry(0.035, 0.047, h), wood, 0, ground + h / 2, s);
    add(new SphereGeometry(0.064), brass, 0, height(s), s);
    add(new CylinderGeometry(0.13, 0.21, 0.18), ink, 0, ground + 0.08, s);
    // Walnut cabinets with recessed charcoal drivers and brass surrounds.
    const side = s * 0.83, base = grade(x - 0.32, z + side);
    add(new BoxGeometry(0.42, 0.81, 0.5), wood, -0.32, base + 0.405, side);
    add(new BoxGeometry(0.025, 0.75, 0.44), ink, -0.54, base + 0.405, side);
    for (const [y, r] of [[0.27, 0.177], [0.61, 0.092]]) {
      for (const [depth, radius, color] of [[0, r, brass], [0.012, r - 0.012, 0x393841], [0.024, r * 0.42, ink]]) {
        add(new CylinderGeometry(radius, radius, 0.016, 24).rotateZ(Math.PI / 2), color, -0.56 - depth, base + y, side);
      }
    }
  }

  const step = span / 12;
  for (let i = -12; i < 12; i++) {
    const s = i * step, y = height(s), rise = height(s + step) - y;
    add(new BoxGeometry(0.016, 0.016, Math.hypot(step, rise) + 0.002).rotateX(-Math.atan2(rise, step)),
      ink, 0, y + rise / 2, s + step / 2);
    if (i % 2) {
      add(new CylinderGeometry(0.022, 0.026, 0.09), ink, 0, y - 0.045, s);
      bulbs.push(new SphereGeometry(0.061, 12, 8).translate(0, y - 0.13, s));
    } else if (i !== -12) {
      const flag = new BufferGeometry();
      flag.setAttribute("position", new Float32BufferAttribute([
        0, height(s - 0.115), s - 0.115, 0, height(s + 0.115), s + 0.115,
        0.055, y - 0.32, s + 0.035,
      ], 3));
      flag.computeVertexNormals();
      add(flag, [brass, 0xf4e4ba, 0x297c79, 0xcf5341][(i + 12) / 2 % 4], 0, 0, 0);
    }
  }
  const fixtures = new Mesh(mergeGeometries(parts), new MeshStandardMaterial({ vertexColors: true, side: DoubleSide }));
  fixtures.castShadow = fixtures.receiveShadow = true;
  group.add(fixtures, new Mesh(mergeGeometries(bulbs), new MeshBasicMaterial({ color: new Color(0xffde94).multiplyScalar(3) })));
  group.position.set(x, 0, z);
  for (const s of [-1.8, 1.8]) addLight({ at: [x, height(s) - 0.15, z + s], color: 0xffc36a, strength: 2.4, reach: 10 });
  return group;
}
