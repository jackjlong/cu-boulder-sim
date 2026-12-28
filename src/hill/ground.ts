import { Mesh } from "three";
import { abs, clamp, float, fwidth, length, max, mix, positionView, positionWorld, sin, smoothstep, vec2, vec3 } from "three/tsl";
import { hillGeometry, type Land } from "../ground/land.ts";
import { edgedTurf, metres, picture, silted, verge, type Colour, type F, type Point } from "../ground/paint.ts";
import { asphaltNodes, lawnNodes, mulchNodes, walkNodes } from "../surfaces/ground.ts";
import { SurfaceMaterial, turfSun, type Nodes } from "../surfaces/index.ts";
import { hillBox } from "./box.ts";

// The ground of University Hill, painted the way src/ground/paint.ts paints campus. scripts/ground/hill.ts bakes the
// picture: edges with two pixels a metre, and below them tone, gutters and shade with one.

const url = new URL("./tex/ground.png", import.meta.url).href;
const [wide, deep, gap] = [hillBox.x1 - hillBox.x0, hillBox.z1 - hillBox.z0, 8];
const sheet = { wide: wide * 2, high: deep * 3 + gap };

export function hillNodes(): Nodes {
  const [lawn, walk, asphalt, mulch] = [lawnNodes(), walkNodes(float(1.5), 0), asphaltNodes(), mulchNodes()];
  const p = positionWorld.xz as Point;
  const spread = fwidth(p);
  const pixel = max(spread.x, spread.y).toVar() as F;
  const read = picture(url, 0, 0, sheet.wide, sheet.high);
  // Kept half a pixel inside, so neither part of the picture bleeds into the other.
  const local = clamp(p.sub(vec2(hillBox.x0, hillBox.z0)), vec2(0.5), vec2(wide - 0.5, deep - 0.5)) as Point;
  const edge = metres(read(local.mul(2) as Point), 100).toVar() as Colour;
  const more = read(local.add(vec2(0, deep * 2 + gap)) as Point).toVar();

  const blend = smoothstep(0.35, 1.8, pixel).toVar() as F;
  const cover = (d: F) => mix(clamp(d.div(pixel.mul(1.3).max(0.012)).add(0.5), 0, 1), clamp(d.add(1.28).div(1.95), 0, 1), blend) as F;
  const creep = sin(p.x.mul(9.1).add(sin(p.y.mul(7.3)).mul(1.7))).add(sin(p.y.mul(11.7).add(sin(p.x.mul(6.1)).mul(1.9)))).mul(0.03);
  const street = cover(edge.x as F).toVar() as F,
    path = cover(edge.y as F).toVar() as F,
    bed = cover((edge.z as F).add(creep) as F).toVar() as F;
  const near = float(1).sub(smoothstep(0.25, 0.7, pixel));
  const kerbed = smoothstep(0.4, 0.6, more.y) as F;
  const gutter = smoothstep(0.44, 0.42, edge.x).mul(kerbed).mul(near).toVar() as F;
  const seam = smoothstep(0.02, 0.006, abs((edge.x as F).sub(0.43))).mul(kerbed).mul(smoothstep(0.03, 0.01, pixel)) as F;
  const stone = smoothstep(-0.18, -0.15, edge.x).mul(kerbed).mul(near).mul(float(1).sub(street)) as F;
  const side = max((edge.x as F).add(kerbed.mul(0.15)), edge.y).toVar() as F;
  const rough = verge(side, side, p, pixel).toVar();

  const tone = more.x as F;
  const black = (asphalt.colorNode as Colour).mul(mix(0.66, 1.08, clamp(tone.sub(0.12).div(0.14), 0, 1)));
  const grey = (walk.colorNode as Colour).mul(clamp(tone.mul(1.36), 0.8, 1.04));
  const road = mix(black, grey.mul(0.84), gutter).mul(float(1).sub(seam.mul(0.6)));
  const light = mix(vec3(0.46, 0.5, 0.58), vec3(1), mix(1, more.z, smoothstep(170, 250, length(positionView)))) as Colour;
  const loose = mix(edgedTurf(lawn.colorNode as Colour, rough), mulch.colorNode as Colour, bed);
  const paths = mix(mix(loose, silted(grey as Colour, rough), path), (walk.colorNode as Colour).mul(0.92), stone);
  const hard = mix(asphalt.normalNode as Colour, walk.normalNode as Colour, mix(float(1), gutter, street));
  const paved = max(path, street) as F;
  return {
    colorNode: mix(paths, road, street).mul(light),
    normalNode: mix(mix(lawn.normalNode as Colour, mulch.normalNode as Colour, bed), hard, paved).normalize(),
    roughnessNode: mix(float(0.95), float(0.88), paved),
    bumpShadeNode: mix(turfSun, 1, max(paved, bed)) as F,
    glareNode: mix(0.25, 1, paved) as F,
  };
}

export function hillSurface(land: Land) {
  const surface = new Mesh(hillGeometry(land), new SurfaceMaterial("ground", { name: "hill-ground" }, hillNodes()));
  surface.name = "hill-ground";
  surface.receiveShadow = true;
  return surface;
}
