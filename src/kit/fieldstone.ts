import { dot, float, floor, hash, mix, smoothstep, texture, vec2 } from "three/tsl";
import type { Texture } from "three/webgpu";
import { SHARP, cellHash, near, slope, sunDirection, tilted, wallFrame, type F, type V2, type V3 } from "../surfaces/frame.ts";
import { shared, tint } from "../surfaces/material.ts";
import { apart, colourOf, own1, own3 } from "./courses.ts";
import { splash } from "../surfaces/weather.ts";

/** How far a stone may sit from the middle of its place, as a share of the place. */
const STRAY = 0.7;

/**
 * Round fieldstones laid in mortar without courses. Every stone has a place on a loose grid and takes the ground nearest
 * to it, which gives shapes of three to seven sides and no two alike. `high` and `long` are the size of the usual stone.
 */
export const fieldstoneNodes = (grain: Texture) =>
  shared("fieldstone", 0, () => {
    const gap = own1("gap"), rough = own1("rough"), size = vec2(own1("long"), own1("high")).toVar() as V2;
    const f = wallFrame();
    // Outlines wander a little, so that no side is a ruled line.
    const wander = texture(grain, f.uv.div(vec2(2.3, 1.9))).level(float(3)).xy.sub(0.5).mul(0.22);
    const at = f.uv.add(wander).div(size).toVar() as V2, home = floor(at).toVar() as V2;
    // Both passes below have to find a stone in the same spot. The seeds stay under 2^24, where a float still holds every whole
    // number. Those of cellHash are larger, and rounding could give one stone two places.
    const stand = (cell: V2) => {
      const seed = cell.y.add(64).mul(8192).add(cell.x.add(4096));
      return vec2(hash(seed), hash(seed.add(4194304))).sub(0.5).mul(STRAY).add(0.5) as V2;
    };

    // The stone this point belongs to, and the way to its middle in metres.
    let own = vec2(0) as V2, toOwn = vec2(0) as V2, least = float(1e3) as F;
    for (let y = -1; y <= 1; y++)
      for (let x = -1; x <= 1; x++) {
        const cell = home.add(vec2(x, y)).toVar() as V2, way = cell.add(stand(cell)).sub(at).mul(size).toVar() as V2, far = dot(way, way).toVar();
        const closer = far.lessThan(least).toVar();
        own = closer.select(cell, own).toVar() as V2;
        toOwn = closer.select(way, toOwn).toVar() as V2;
        least = closer.select(far, least).toVar() as F;
      }
    // The way to its edges. Near a corner two edges count together, which rounds it.
    let side = float(1e3) as F, pull = vec2(0) as V2, sum = float(0) as F, nearest = vec2(0, 1) as V2;
    for (let y = -2; y <= 2; y++)
      for (let x = -2; x <= 2; x++) {
        if ((!x && !y) || Math.abs(x * y) === 4) continue;
        const cell = own.add(vec2(x, y)) as V2, way = cell.add(stand(cell)).sub(at).mul(size).toVar();
        const apartBy = way.sub(toOwn).toVar(), out = apartBy.div(apartBy.length().max(1e-4)).toVar();
        const d = dot(way.add(toOwn).mul(0.5), out).toVar(), weight = d.mul(-70).exp().toVar();
        const closer = d.lessThan(side);
        nearest = closer.select(out, nearest).toVar() as V2;
        side = side.min(d).toVar() as F;
        pull = pull.add(out.mul(weight)).toVar() as V2;
        sum = sum.add(weight).toVar() as F;
      }
    const inside = sum.max(1e-9).log().div(-70).toVar() as F; // metres from the middle of the joint, with round corners
    const id = own;
    const pixel = f.pixel.max(0.002).toVar() as F, clear = apart(size.y.mul(0.8) as F, f.pixel).toVar() as F;
    const half = gap.mul(cellHash(id, 53).mul(0.5).add(0.75)).mul(0.5).toVar();
    const wide = smoothstep(half.add(pixel.mul(0.6)).add(0.002), half.sub(pixel.mul(0.6)).sub(0.002), inside);
    // Seen from afar the joints settle on their share of the wall.
    const joint = mix(gap.div(size.x).add(gap.div(size.y)).mul(0.85), wide, clear).toVar() as F;

    // The face is a low dome that drops steeply at the edge. Each stone sits a little askew.
    const lumpy = vec2(0.65, 0.51), by = vec2(cellHash(id, 31), cellHash(id, 32)).mul(8);
    const lumps = texture(grain, f.uv.add(by).div(lumpy)).grad(f.dx.div(lumpy).mul(SHARP), f.dy.div(lumpy).mul(SHARP)).toVar();
    const fine = texture(grain, f.uv.div(0.37)).toVar(), close = near(f, 0.006);
    const drop = mix(float(0.016), float(0.042), cellHash(id, 54));
    const roll = smoothstep(half.add(drop), half, inside).mul(1.15).add(inside.div(0.16).min(1).oneMinus().mul(0.16));
    const dome = pull.div(sum.max(1e-9)).mul(roll).mul(wide.oneMinus()).mul(near(f, 0.05));
    const askew = vec2(cellHash(id, 33).sub(0.5), cellHash(id, 34).sub(0.5)).mul(0.22).mul(near(f, 0.09));
    const slopes = dome.add(askew.mul(wide.oneMinus())).add(slope(lumps, near(f, 0.03).mul(rough).mul(0.75) as F)).add(slope(fine, close.mul(0.55)));

    // Sun: the stone on that side of the joint shades the mortar behind its edge.
    const flat = vec2(dot(sunDirection, f.t), dot(sunDirection, f.b)), toward = dot(nearest, flat).toVar();
    const reach = float(0.016).mul(toward.abs()).div(dot(sunDirection, f.n).max(0.1));
    const from = toward.greaterThan(0).select(half.add(side), half.sub(side));
    const shaded = smoothstep(reach.add(pixel), reach.sub(pixel), from).mul(wide).mul(clear);

    const patches = texture(grain, f.uv.div(vec2(5.3, 4.1))).b.toVar() as F, drift = patches.sub(0.5).mul(0.35);
    const spots = lumps.b.sub(0.5).mul(1.1).mul(near(f, 0.04)).add(1);
    const stone = mix(own3("average"), colourOf(id), clear).mul(spots);
    const mortar = own3("joint").mul(fine.b.sub(0.5).mul(close).mul(1.2).add(1));
    return {
      colorNode: mix(stone, mortar, joint).mul(drift.add(1)).mul(splash(f, patches)).mul(mix(float(1), fine.b.mul(2), close.mul(0.5))).mul(tint()) as V3,
      roughnessNode: float(0.92),
      normalNode: tilted(f, slopes as V2),
      aoNode: mix(joint.mul(0.3).oneMinus(), mix(float(0.62), float(1), smoothstep(half.mul(0.5), half.add(0.022), inside)), near(f, 0.04)) as F,
      bumpShadeNode: shaded.mul(0.9).oneMinus() as F,
    };
  });
