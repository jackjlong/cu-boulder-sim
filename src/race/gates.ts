import { AdditiveBlending, BufferAttribute, CanvasTexture, Color, CylinderGeometry, DoubleSide, Group, InstancedBufferAttribute, InstancedMesh, Matrix4, Mesh, MeshBasicNodeMaterial, MeshStandardNodeMaterial, PlaneGeometry, Quaternion, SRGBColorSpace, TorusGeometry, Vector3, type BufferGeometry, type Node } from "three/webgpu";
import { attribute, bool, normalView, positionViewDirection, smoothstep, uniform, uv, vec3 } from "three/tsl";
import { createShapes, type XYZ } from "../rides/shapes.ts";
import { clearView } from "../worlds/boulder/main-campus/landscape/clearView.ts";
import { ARCH, RING, type Course } from "./courses.ts";

// What a race puts on campus: blown-up arches over the paths and rings in the air, a banner at the start and the finish,
// and a beam over the next gate. Every kind of gate is one draw. Nothing is drawn while nobody races.

const MOST = 16;
/** Height of an arch at the middle of its tube, and how thick that is. */
const TOP = 4.9,
  TUBE = 0.36;
const paint = { next: 0xf2b632, later: 0xdedcd4 };

function archShape() {
  const s = createShapes();
  // A square arch with round corners, as those at real races. The legs go on into the ground on a slope.
  const line: XYZ[] = [];
  const corner = 1.5,
    x = ARCH + TUBE;
  line.push([-x, -2, 0], [-x, 0, 0], [-x, TOP - corner, 0]);
  for (let a = 15; a < 90; a += 15) line.push([-x + corner * (1 - Math.cos((a * Math.PI) / 180)), TOP - corner + corner * Math.sin((a * Math.PI) / 180), 0]);
  const half = [...line, [-1.6, TOP, 0] as const];
  s.pipe("shell", 0xffffff, [...half, ...half.map(([x, y, z]): XYZ => [-x, y, z]).reverse()], TUBE, 96, 14, 0);
  // Dark cuffs, where it is laced to its feet.
  for (const side of [-1, 1]) {
    s.bar("shell", 0x30302e, [side * x, 0.95, 0], [side * x, 1.25, 0], TUBE + 0.012, TUBE + 0.012, 18);
    s.bar("shell", 0x30302e, [side * x, 3, 0], [side * x, 3.12, 0], TUBE + 0.012, TUBE + 0.012, 18);
  }
  return s.build().get("shell")!;
}
function ringShape() {
  const g = new TorusGeometry(RING, 0.3, 14, 72).toNonIndexed();
  const colors = new Float32Array(g.attributes.position.count * 3).fill(1);
  const p = g.attributes.position;
  // Eight dark bands
  for (let i = 0; i < p.count; i += 3) {
    const a = Math.atan2(p.getY(i) + p.getY(i + 1) + p.getY(i + 2), p.getX(i) + p.getX(i + 1) + p.getX(i + 2));
    if (Math.abs(((a / (Math.PI / 4) + 8.5) % 1) - 0.5) < 0.09) colors.fill(0.03, i * 3, i * 3 + 9);
  }
  g.deleteAttribute("uv");
  g.setAttribute("color", new BufferAttribute(colors, 3));
  return g;
}

function banner(word: string) {
  const canvas = document.createElement("canvas");
  canvas.width = 1024;
  canvas.height = 160;
  const c = canvas.getContext("2d")!;
  c.fillStyle = "#16171a";
  c.fillRect(0, 0, 1024, 160);
  const side = 40;
  for (let x = 0; x < 26; x++)
    for (let y = 0; y < 4; y++) {
      if (x > 5 && x < 20) continue;
      c.fillStyle = (x + y) % 2 ? "#f4f2ea" : "#16171a";
      c.fillRect(x * side - 8, y * side, side, side);
    }
  c.fillStyle = "#ffd36b";
  c.font = "800 118px system-ui, sans-serif";
  c.textAlign = "center";
  c.textBaseline = "middle";
  c.fillText(word, 512, 86, 520);
  const map = new CanvasTexture(canvas);
  map.colorSpace = SRGBColorSpace;
  map.anisotropy = 8;
  return map;
}

export function createGates(height: (x: number, z: number) => number) {
  const group = new Group();
  group.name = "race";
  group.visible = false;

  function set(geometry: BufferGeometry, name: string) {
    const glow = new InstancedBufferAttribute(new Float32Array(MOST), 1);
    geometry.setAttribute("glow", glow);
    // Sun comes through the cloth a little, and the next gate is lit from inside.
    const material = new MeshStandardNodeMaterial({ name, vertexColors: true, roughness: 0.5 });
    material.emissiveNode = vec3(1, 0.62, 0.12).mul(attribute<"float">("glow", "float") as Node<"float">) as never;
    // Never between the camera and the rider, as with the trees.
    Object.assign(material, { maskNode: clearView, maskShadowNode: bool(true) });
    const mesh = new InstancedMesh(geometry, material, MOST);
    mesh.setColorAt(0, new Color(0xffffff));
    mesh.castShadow = mesh.receiveShadow = true;
    mesh.frustumCulled = false;
    group.add(mesh);
    return { mesh, glow };
  }
  const arches = set(archShape(), "race-arch"),
    rings = set(ringShape(), "race-ring");

  const words = { start: banner("START"), finish: banner("FINISH") };
  const boards = (["start", "finish"] as const).map((word) => {
    const cloth = new Group();
    // Two sheets, so that it reads the right way from both sides.
    for (const back of [0, 1]) {
      const sheet = new Mesh(new PlaneGeometry(ARCH * 2, (ARCH * 2 * 160) / 1024), new MeshStandardNodeMaterial({ map: words[word], roughness: 0.8 }));
      sheet.rotation.y = back * Math.PI;
      sheet.position.set(0, TOP - TUBE - 0.62, back ? -0.02 : 0.02);
      sheet.castShadow = !back;
      cloth.add(sheet);
    }
    group.add(cloth);
    return cloth;
  });

  // The beam: brightest down the middle, gone at the top.
  const strength = uniform(0);
  const light = new MeshBasicNodeMaterial({ name: "race-beam", transparent: true, depthWrite: false, blending: AdditiveBlending, side: DoubleSide });
  const edge = normalView.dot(positionViewDirection).abs();
  light.colorNode = vec3(1, 0.68, 0.2);
  light.opacityNode = edge.pow(2.2).mul(smoothstep(1, 0.1, uv().y)).mul(smoothstep(0, 0.03, uv().y)).mul(strength) as never;
  const beam = new Mesh(new CylinderGeometry(1.1, 0.8, 70, 24, 1, true).translate(0, 35, 0), light);
  beam.renderOrder = 6;
  beam.frustumCulled = false;
  group.add(beam);

  const at = new Matrix4(),
    place = new Vector3(),
    turn = new Quaternion(),
    up = new Vector3(0, 1, 0),
    one = new Vector3(1, 1, 1),
    tint = new Color();
  /** The ground at the lower foot of an arch, so that neither hangs in the air. */
  const floorAt = ({ x, z, yaw }: { x: number; z: number; yaw: number }) =>
    Math.min(...[-1, 0, 1].map((side) => height(x + Math.cos(yaw) * side * (ARCH + TUBE), z - Math.sin(yaw) * side * (ARCH + TUBE))));

  return {
    group,
    /** Show a course to somebody who has gone through `passed` gates. Before GO that is -1, and the start line is next. */
    show(course: Course | undefined, passed = -1) {
      group.visible = !!course;
      if (!course) return;
      const { gates } = course;
      const count = new Map([[arches, 0], [rings, 0]]);
      for (const board of boards) board.visible = false;
      for (let i = gates.length - 1; i >= Math.max(0, passed); i--) {
        const gate = gates[i],
          round = gates[gates.length - 1];
        // On a loop the finish takes the place of the start line after the first gate.
        if (i && passed < 1 && gate === round && gate.x === gates[0].x && gate.z === gates[0].z) continue;
        const kind = gate.y === undefined ? arches : rings,
          n = count.get(kind)!;
        count.set(kind, n + 1);
        const next = i === passed + 1;
        place.set(gate.x, gate.y ?? floorAt(gate), gate.z);
        kind.mesh.setMatrixAt(n, at.compose(place, turn.setFromAxisAngle(up, gate.yaw), one));
        kind.mesh.setColorAt(n, tint.setHex(next ? paint.next : paint.later));
        kind.glow.array[n] = next ? 0.35 : 0;
        const board = !i ? boards[0] : i === gates.length - 1 ? boards[1] : undefined;
        if (board) {
          board.visible = true;
          board.position.copy(place);
          board.quaternion.copy(turn);
        }
        if (next) beam.position.copy(place).y += gate.y === undefined ? TOP : RING;
      }
      for (const [{ mesh, glow }, n] of count) {
        mesh.count = n;
        mesh.visible = n > 0;
        mesh.instanceMatrix.needsUpdate = mesh.instanceColor!.needsUpdate = glow.needsUpdate = true;
      }
    },
    /** The beam fades for somebody close by, so that it is not in the way. */
    near(metres: number) {
      strength.value = 0.55 * Math.min(1, Math.max(0, (metres - 6) / 30));
    },
  };
}
export type Gates = ReturnType<typeof createGates>;
