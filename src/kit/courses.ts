import { float, floor, fract, smoothstep } from "three/tsl";
import { Vector3 } from "three/webgpu";
import { cellHash, type F, type V2, type V3 } from "../surfaces/frame.ts";
import { carried1, carried3 } from "../surfaces/material.ts";
import type { Blocks } from "./finish.ts";

// What the shaders of brick, stone, boards and shingles share: the colours a piece can take, and joints that shrink with distance.

/** Colours a mix may have. A shader reads them all, so that every mix can use the same one. */
const MOST = 8;
export type Numbers = Record<string, number | Vector3>;

export const own1 = (name: string) => carried1("blocks." + name);
export const own3 = (name: string) => carried3("blocks." + name);

/** What a wall's shader reads of its blocks. It travels with the material, so halls can bring their own without a new shader. */
export function mixNumbers(o: Blocks): Numbers {
  if (o.mix.length > MOST) throw new Error(`A finish takes at most ${MOST} colours, not ${o.mix.length}`);
  const total = o.mix.reduce((sum, { share }) => sum + share, 0);
  const average = new Vector3();
  const out: Numbers = { high: o.high, long: o.long, gap: o.gap, rough: o.rough, vary: o.vary, joint: new Vector3(...o.joint), average };
  let sum = 0;
  for (let i = 0; i < MOST; i++) {
    const m = o.mix[i];
    // A colour starts where the ones before it end. Those not used start past the last.
    out["from" + i] = m ? sum / total : 2;
    out["color" + i] = new Vector3(...(m?.color ?? [0, 0, 0]));
    if (!m) continue;
    average.addScaledVector(out["color" + i] as Vector3, m.share / total);
    sum += m.share;
  }
  return out;
}

/** The colour of one piece. */
export const colourOf = (cell: V2) => {
  const pick = cellHash(cell, 21), value = cellHash(cell, 22).sub(0.5).mul(own1("vary").mul(2)).add(1);
  let colour = own3("color0");
  for (let i = 1; i < MOST; i++) colour = pick.greaterThan(own1("from" + i)).select(own3("color" + i), colour) as unknown as V3;
  return colour.mul(value) as V3;
};

/** 1 where pieces of this size can be told apart, 0 where a pixel holds more than one. */
export const apart = (size: F, pixel: F) => smoothstep(size, size.mul(0.3), pixel) as F;

/**
 * Share of a pixel `wide` that a stripe of width `band` covers, where the stripe starts at 0 and returns every `every`
 * metres. It is exact at any distance, so a wall keeps its brightness as its joints shrink below a pixel.
 */
export const stripe = (at: F, every: F, band: F, wide: F) => {
  const upTo = (x: F) => floor(x.div(every)).mul(band).add(fract(x.div(every)).mul(every).min(band));
  return upTo(at.add(wide.mul(0.5)) as F).sub(upTo(at.sub(wide.mul(0.5)) as F)).div(wide) as F;
};
/** Covered by one or by the other. */
export const either = (a: F, b: F) => float(1).sub(float(1).sub(a).mul(float(1).sub(b))) as F;
