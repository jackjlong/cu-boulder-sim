import { cameraPosition, dot, float, floor, fract, mix, positionWorld, smoothstep, texture, vec2 } from "three/tsl";
import type { Texture } from "three/webgpu";
import { SHARP, cellHash, near, slope, sunDirection, tilted, wallFrame, type F, type V2, type V3 } from "../surfaces/frame.ts";
import { shared, tint } from "../surfaces/material.ts";
import { apart, colourOf, either, own1, own3, stripe } from "./courses.ts";
import { splash } from "../surfaces/weather.ts";

/**
 * Courses that overlap, each with its lower edge standing out over the one below: clapboard, wall shingles and roof
 * shingles. One shader draws them all. The lean of the face, the underside of the edge and the line of shade it throws
 * come from the thickness of the edge and the height of the sun, so they are right at any hour and any distance.
 */
export const lappedNodes = (grain: Texture) =>
  shared("lapped", 0, () => {
    const high = own1("high"), butt = own1("butt"), gap = own1("gap"), ragged = own1("ragged");
    const f = wallFrame();
    const course = f.uv.y.div(high), row = floor(course).toVar() as F, v = fract(course).mul(high).toVar() as F;
    // Pieces go in pairs of uneven width, and every course starts somewhere else.
    const pair = cellHash(vec2(row, 7) as V2).mul(0.6).add(0.7).mul(own1("long").mul(2)).toVar();
    const two = f.uv.x.div(pair).add(cellHash(vec2(row, 13) as V2).mul(8)), at = floor(two).toVar(), inTwo = fract(two).toVar();
    const split = cellHash(vec2(at, row) as V2, 3).mul(0.36).add(0.32).toVar();
    const right = inTwo.greaterThan(split);
    const id = vec2(at.mul(2).add(right.select(float(1), float(0))), row).toVar() as V2;
    const wide = right.select(float(1).sub(split), split).mul(pair), u = right.select(inTwo.sub(split), inTwo).mul(pair);
    const along = f.dx.x.abs().max(f.dy.x.abs()).toVar() as F, upward = f.dx.y.abs().max(f.dy.y.abs()).toVar() as F;
    const wideX = along.max(0.001).toVar() as F, wideY = upward.max(0.001).toVar() as F;

    // From below one sees the underside of each edge.
    const eye = cameraPosition.sub(positionWorld).toVar();
    const under = butt.mul(dot(eye, f.b).negate().max(0)).div(dot(eye, f.n).max(eye.length().mul(0.2))).min(high.mul(0.2)).add(1e-5).toVar() as F;
    const edge = cellHash(id, 37).mul(ragged);
    // The sun reaches in under the edge, less so the higher it stands.
    const shade = butt.mul(dot(sunDirection, f.b).max(0)).div(dot(sunDirection, f.n).max(0.08)).min(high.mul(0.7)).add(1e-5);
    const hidden = under.add(shade).toVar() as F;
    const dark = stripe(v.add(hidden) as F, high, hidden.add(edge) as F, wideY);
    const below = stripe(v.add(under) as F, high, under.add(edge) as F, wideY);
    // Slots between the pieces. Far away they settle on their share of the wall.
    const side = u.min(wide.sub(u));
    const slot = mix(gap.div(own1("long")), smoothstep(gap.add(wideX).mul(0.5), gap.sub(wideX).mul(0.5), side), apart(own1("long").mul(0.8) as F, along)) as F;

    const own = mix(own3("average"), colourOf(id), apart(high.mul(0.95) as F, upward).mul(apart(own1("long").mul(0.8) as F, along)));
    // Wood grain runs along a board and down a shingle, and roofing has round grit.
    const size = vec2(own1("grainWide"), own1("grainHigh")), close = near(f, 0.006);
    const by = vec2(cellHash(id, 31), cellHash(id, 32));
    const g = texture(grain, f.uv.div(size).add(by)).grad(f.dx.div(size).mul(SHARP), f.dy.div(size).mul(SHARP)).toVar();
    const patches = texture(grain, f.uv.div(vec2(5.3, 3.7))).b.toVar() as F, drift = patches.sub(0.5).mul(own1("drift"));
    // The paint wears off the edge first, and shade gathers under it.
    const worn = smoothstep(0.014, 0.003, v.sub(edge)).mul(near(f, 0.012)).mul(own1("worn"));
    const corner = mix(float(0.01).div(high), smoothstep(0.022, 0, high.sub(v)), near(f, 0.02));
    const tone = g.b.sub(0.5).mul(mix(own1("grain").mul(0.35), own1("grain"), close)).add(drift).add(worn).add(1);
    const colour = mix(own.mul(tone), own3("joint"), slot).mul(below.mul(0.55).oneMinus()) as V3;
    const across = vec2(size.y.div(size.x).min(1), size.x.div(size.y).min(1));
    const lean = vec2(cellHash(id, 33).sub(0.5).mul(own1("warp")).mul(near(f, 0.03)), butt.div(high));
    return {
      colorNode: colour.mul(splash(f, patches)).mul(tint()),
      roughnessNode: own1("sheen"),
      normalNode: tilted(f, slope(g, close.mul(own1("relief"))).mul(across).add(lean) as V2),
      aoNode: corner.mul(0.4).oneMinus(),
      bumpShadeNode: either(dark, slot).mul(0.95).oneMinus() as F,
    };
  });
