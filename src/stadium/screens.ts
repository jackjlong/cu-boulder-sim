import { BufferGeometry, CanvasTexture, Float32BufferAttribute, Group, LinearFilter, Mesh, MeshStandardMaterial, SRGBColorSpace } from "three";
import { drawBuffalo } from "./art.ts";
import type { P3 } from "./plan.ts";

type Picture = (g: CanvasRenderingContext2D, w: number, h: number) => void;

/**
 * The boards show what is drawn on their canvas. To change one:
 *   const screen = screens().south;
 *   screen.draw((g, w, h) => { ... });   // w and h are pixels
 * `draw` with no picture goes back to the buffalo. A board that shows play can draw at 10 to 15 frames a second.
 */
export class Screen {
  readonly canvas = document.createElement("canvas");
  readonly map: CanvasTexture;
  readonly material: MeshStandardMaterial;
  readonly name: string;
  /** Metres. */
  readonly wide: number;
  readonly high: number;
  private readonly idle: Picture;
  constructor(name: string, wide: number, high: number, pixels: number, idle: Picture) {
    [this.name, this.wide, this.high, this.idle] = [name, wide, high, idle];
    this.canvas.width = pixels;
    this.canvas.height = Math.max(8, Math.round((pixels * high) / wide));
    this.map = new CanvasTexture(this.canvas);
    this.map.colorSpace = SRGBColorSpace;
    this.map.anisotropy = 8;
    this.map.minFilter = LinearFilter;
    this.map.generateMipmaps = false;
    // The lamps give the picture. The black mask in front of them takes little daylight.
    this.material = new MeshStandardMaterial({ name: "screen-" + name, color: 0x050505, roughness: 0.55, emissive: 0xffffff, emissiveMap: this.map, emissiveIntensity: 1.1 });
    // The campus look tones painted colours down. A lit picture is right as it is.
    this.material.userData.settled = true;
    this.draw();
  }
  draw(picture = this.idle) {
    const g = this.canvas.getContext("2d")!;
    g.save();
    g.fillStyle = "#050505";
    g.fillRect(0, 0, this.canvas.width, this.canvas.height);
    picture(g, this.canvas.width, this.canvas.height);
    g.restore();
    this.map.needsUpdate = true;
  }
}

export function type(g: CanvasRenderingContext2D, text: string, x: number, y: number, size: number, color: string, { width = 0, font = "italic 900 100px 'Arial Black', Arial, sans-serif", shadow = "" } = {}) {
  g.save();
  g.font = font;
  g.textAlign = "center";
  g.textBaseline = "alphabetic";
  const m = g.measureText(text);
  const high = m.actualBoundingBoxAscent || 72;
  const k = size / high;
  g.translate(x, y + size / 2);
  g.scale(width ? width / m.width : k, k);
  if (shadow) {
    g.fillStyle = shadow;
    g.fillText(text, 5, 5);
  }
  g.fillStyle = color;
  g.fillText(text, 0, 0);
  g.restore();
}

const gold = "#cfb87c";
const bigIdle = (g: CanvasRenderingContext2D, w: number, h: number) => {
  const shine = g.createRadialGradient(w / 2, h / 2, h * 0.1, w / 2, h / 2, w * 0.55);
  shine.addColorStop(0, "#2b2519");
  shine.addColorStop(1, "#070707");
  g.fillStyle = shine;
  g.fillRect(0, 0, w, h);
  // The picture has a middle and two side parts, as the real board is used.
  g.fillStyle = gold;
  for (const x of [w * 0.205, w * 0.795]) g.fillRect(x - 2, h * 0.06, 4, h * 0.88);
  g.save();
  g.translate(w / 2, h * 0.5);
  drawBuffalo(g, h * 1.02, { body: "#0c0c0d", mark: gold, horn: "#ffffff", edge: gold, edgeWidth: 0.9 });
  g.restore();
  for (const x of [w * 0.103, w * 0.897]) {
    type(g, "COLORADO", x, h * 0.4, h * 0.1, "#f3efe4", { width: w * 0.165 });
    type(g, "BUFFALOES", x, h * 0.58, h * 0.1, gold, { width: w * 0.165 });
  }
};
const northIdle = (g: CanvasRenderingContext2D, w: number, h: number) => {
  g.save();
  g.translate(w / 2, h * 0.45);
  drawBuffalo(g, h * 0.95, { body: "#0c0c0d", mark: gold, horn: "#ffffff", edge: gold, edgeWidth: 0.9 });
  g.restore();
  type(g, "GO BUFFS", w / 2, h * 0.9, h * 0.08, "#f3efe4");
};
const ribbonIdle = (g: CanvasRenderingContext2D, w: number, h: number) => {
  const step = h * 9.2;
  const n = Math.max(1, Math.round(w / step));
  for (let i = 0; i < n; i++) {
    const x = ((i + 0.5) * w) / n;
    g.save();
    g.translate(x - h * 3.1, h / 2);
    drawBuffalo(g, h * 1.05, { body: "#0c0c0d", mark: gold, horn: "#ffffff", edge: gold, edgeWidth: 1 });
    g.restore();
    type(g, i % 2 ? "FOLSOM FIELD" : "COLORADO", x + h * 0.6, h / 2, h * 0.5, i % 2 ? gold : "#f3efe4");
  }
};
const welcome = (g: CanvasRenderingContext2D, w: number, h: number) => {
  type(g, "WELCOME TO FOLSOM FIELD", w / 2, h / 2, h * 0.5, "#f3efe4");
  for (const x of [w * 0.075, w * 0.925]) {
    g.save();
    g.translate(x, h / 2);
    drawBuffalo(g, h * 0.95, { body: "#0c0c0d", mark: gold, horn: "#ffffff", edge: gold, edgeWidth: 1 });
    g.restore();
  }
};

let made: ReturnType<typeof make> | undefined;
const make = () => ({
  /** The big board over the south rim. */
  south: new Screen("south", 39.6, 11, 2048, bigIdle),
  /** The board on Dal Ward's roof, new in 2026. Its size is scaled from Dal Ward's gables, good to 0.3 m. */
  north: new Screen("north", 15.7, 11.5, 1280, northIdle),
  /** The strip above Dal Ward's middle windows. */
  welcome: new Screen("welcome", 26.2, 1.55, 2048, welcome),
  /** Ribbons on both sides of the south board, and along the east club. */
  ribbonWest: new Screen("ribbon-west", 88, 0.95, 4096, ribbonIdle),
  ribbonEast: new Screen("ribbon-east", 88, 0.95, 4096, ribbonIdle),
  ribbonClub: new Screen("ribbon-club", 92, 0.95, 4096, ribbonIdle),
});
export const screens = () => (made ??= make());

/** A screen bent along a line. The points run from left to right as the viewer sees it, at the foot of the picture. */
export function screenMesh(screen: Screen, foot: readonly P3[], high = screen.high, lean = 0) {
  const point: number[] = [];
  const uv: number[] = [];
  const along = [0];
  for (let i = 1; i < foot.length; i++) along.push(along[i - 1] + Math.hypot(foot[i][0] - foot[i - 1][0], foot[i][2] - foot[i - 1][2]));
  const total = along.at(-1)!;
  for (let i = 1; i < foot.length; i++) {
    const [a, b] = [foot[i - 1], foot[i]];
    const l = along[i] - along[i - 1];
    // Toward the viewer.
    const [nx, nz] = [-(b[2] - a[2]) / l, (b[0] - a[0]) / l];
    const top = ([x, y, z]: P3): P3 => [x + nx * lean, y + high, z + nz * lean];
    const [u0, u1] = [along[i - 1] / total, along[i] / total];
    point.push(...a, ...b, ...top(b), ...a, ...top(b), ...top(a));
    uv.push(u0, 0, u1, 0, u1, 1, u0, 0, u1, 1, u0, 1);
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new Float32BufferAttribute(point, 3));
  geometry.setAttribute("uv", new Float32BufferAttribute(uv, 2));
  geometry.computeVertexNormals();
  const mesh = new Mesh(geometry, screen.material);
  mesh.name = "screen-" + screen.name;
  return mesh;
}

/** Painted signs that never change share one picture. */
export class Signs {
  private readonly canvas = document.createElement("canvas");
  private readonly g: CanvasRenderingContext2D;
  private y = 0;
  private readonly point: number[] = [];
  private readonly uv: number[] = [];
  readonly map: CanvasTexture;
  private readonly name: string;
  private readonly size: number;
  constructor(name: string, size = 1024) {
    this.name = name;
    this.size = size;
    this.canvas.width = this.canvas.height = size;
    this.g = this.canvas.getContext("2d")!;
    this.map = new CanvasTexture(this.canvas);
    this.map.colorSpace = SRGBColorSpace;
    this.map.anisotropy = 8;
  }
  /** Draw a sign, and get back where it lies. Reuse the result to hang it in several places. */
  draw(wide: number, high: number, pixels: number, picture: (g: CanvasRenderingContext2D, w: number, h: number) => void) {
    const w = Math.min(pixels, this.size);
    const h = Math.round((w * high) / wide);
    if (this.y + h > this.size) throw new Error("No room left for signs on " + this.name);
    this.g.save();
    this.g.beginPath();
    this.g.rect(0, this.y, w, h);
    this.g.clip();
    this.g.translate(0, this.y);
    picture(this.g, w, h);
    this.g.restore();
    const box = { u1: w / this.size, v1: 1 - this.y / this.size, v0: 1 - (this.y + h) / this.size };
    this.y += h + 4;
    return box;
  }
  /** Corners run round from the lower left. */
  hang(box: { u1: number; v0: number; v1: number }, corners: readonly [P3, P3, P3, P3]) {
    const uv = [[0, box.v0], [box.u1, box.v0], [box.u1, box.v1], [0, box.v1]];
    for (const i of [0, 1, 2, 0, 2, 3]) {
      this.point.push(...corners[i]);
      this.uv.push(...uv[i]);
    }
  }
  /** A round sign that faces east, or west when `back` is set. It takes the middle of a square picture. */
  disc(box: { u1: number; v0: number; v1: number }, [x, y, z]: P3, r: number, back = false) {
    const n = 24, way = back ? 1 : -1;
    const rim = (i: number): [P3, [number, number]] => {
      const [c, s] = [Math.cos((2 * Math.PI * i) / n), Math.sin((2 * Math.PI * i) / n)];
      return [[x, y + r * s, z + way * r * c], [box.u1 * (0.5 + c / 2), (box.v0 + box.v1) / 2 + ((box.v1 - box.v0) / 2) * s]];
    };
    for (let i = 0; i < n; i++)
      for (const [p, uv] of [[[x, y, z] as P3, [box.u1 / 2, (box.v0 + box.v1) / 2] as [number, number]] as const, rim(i), rim(i + 1)]) {
        this.point.push(...p);
        this.uv.push(...uv);
      }
  }
  /** Bend a sign along a line at its foot, from left to right. */
  wrap(box: { u1: number; v0: number; v1: number }, foot: readonly P3[], high: number) {
    const along = [0];
    for (let i = 1; i < foot.length; i++) along.push(along[i - 1] + Math.hypot(foot[i][0] - foot[i - 1][0], foot[i][2] - foot[i - 1][2]));
    for (let i = 1; i < foot.length; i++) {
      const [a, b] = [foot[i - 1], foot[i]];
      const [u0, u1] = [(along[i - 1] / along.at(-1)!) * box.u1, (along[i] / along.at(-1)!) * box.u1];
      const at: P3[] = [a, b, [b[0], b[1] + high, b[2]], [a[0], a[1] + high, a[2]]];
      const uv = [[u0, box.v0], [u1, box.v0], [u1, box.v1], [u0, box.v1]];
      for (const k of [0, 1, 2, 0, 2, 3]) {
        this.point.push(...at[k]);
        this.uv.push(...uv[k]);
      }
    }
  }
  finish(group: Group, { clear = false } = {}) {
    const geometry = new BufferGeometry();
    geometry.setAttribute("position", new Float32BufferAttribute(this.point, 3));
    geometry.setAttribute("uv", new Float32BufferAttribute(this.uv, 2));
    geometry.computeVertexNormals();
    const mesh = new Mesh(geometry, new MeshStandardMaterial({ name: this.name, map: this.map, roughness: 0.6, metalness: 0.05, transparent: clear, alphaTest: clear ? 0.35 : 0 }));
    mesh.name = this.name;
    mesh.receiveShadow = true;
    group.add(mesh);
    return mesh;
  }
}
