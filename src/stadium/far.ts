import { southBoard } from "./boards.ts";
import { eastClub } from "./club.ts";
import { rampMesh, turfMesh } from "./field.ts";
import type { Kit } from "./kit.ts";
import {
  aisleWidth, chords, clear, club, crossWalk, eastEnd, lower, lowerAisles, lowerR, lowerSections, lowerY, portal, portals, shift,
  shoulder, southWalk, fieldWall, spotAt, suites, upper, upperAisles, upperNorth, upperR, upperRows, upperSections, upperWest, upperY, upWest,
  westEnd, westPaving, type Along, type P2, type P3,
} from "./plan.ts";
import { plaza } from "./plaza.ts";
import { rim } from "./rim.ts";
import { championsFan, cheek, cut, northStand, sweep } from "./stands.ts";
import { aprons, streetWall } from "./street.ts";
import { masts, westPavingMesh, westSuites } from "./suites.ts";

type Elevation = (x: number, z: number) => number;

/** The whole bowl for a viewer more than 140 m away. The rows become slopes, in the colour the planks and steps mix to. */
export function farBowl(kit: Kit, ground: Elevation) {
  turfMesh(kit);
  rampMesh(kit);
  lowerSlopes(kit);
  upperSlopes(kit);
  northStand(kit);
  championsFan(kit);
  streetWall(kit);
  aprons(kit, ground);
  plaza(kit, ground);
  southBoard(kit);
  eastClub(kit);
  westSuites(kit);
  westPavingMesh(kit);
  masts(kit);
}

/** Every `step` rows make one slope, with the last point on the last row. */
const slope = (from: number, to: number, step: number, R: (i: number) => number, Y: (i: number) => number) => {
  const out: [number, number][] = [];
  for (let i = from; i < to; i += step) out.push([R(i), Y(i)]);
  out.push([R(to), Y(to - 1) + 0.1]);
  return out;
};

function lowerSlopes(kit: Kit) {
  const { first, rows } = lower;
  for (const { from, to, gold } of lowerSections)
    for (const [a, b] of [[from, Math.min(to, -90)], [Math.max(from, -90), Math.min(to, 90)], [Math.max(from, 90), to]]) {
      if (b - a < 0.01) continue;
      const bend = Math.abs(a + b) < 180;
      const profile = slope(bend ? 0 : first, rows, 11, lowerR, lowerY);
      if (bend) profile.unshift([profile[0][0], southWalk.y]);
      const seats = clear(a, b, 50, lowerAisles, aisleWidth / 2);
      for (const [p, q] of seats) sweep(kit, gold ? "fargold" : "farsilver", chords(p, q, 6.7, 17), profile, cut);
      for (const u of lowerAisles) {
        const [p, q] = [Math.max(a, shift(u, -aisleWidth / 2, 50)), Math.min(b, shift(u, aisleWidth / 2, 50))];
        if (q - p > 1e-3) sweep(kit, "step", [p, q], profile, cut);
      }
    }
  const { s, top, back } = fieldWall;
  for (const [a, b] of [[westEnd + 18, -90], [90, eastEnd]]) sweep(kit, "wallpaint", chords(a, b, 6, 20), [[s, -20.7], [s, top], [back, top]], (_u, r) => r);
  const south = chords(-southWalk.half, southWalk.half, 6.7);
  sweep(kit, "wallpaint", south, [[southWalk.wall, -20.7], [southWalk.wall, southWalk.y]]);
  sweep(kit, "concrete", south, [[southWalk.wall, southWalk.y], [lower.start, southWalk.y]]);
  const { r0, r1, y } = crossWalk;
  sweep(kit, "goldwall", chords(-90, eastEnd, 6.7, 20), [[r0, y - 0.2], [r0, y + 0.86]]);
  sweep(kit, "concrete", chords(-100.4, eastEnd, 6.7, 20), [[r0, y], [r1, y]]);
  const past = lowerR(rows);
  sweep(kit, "concrete", chords(westEnd, upWest(suites.north), 6, 20), [[past, lowerY(rows - 1)], [past, westPaving], [past + 0.66, westPaving]]);
  const end = slope(first, rows, 11, lowerR, lowerY).map(([r, h]): [number, number] => [r, h + 0.3]);
  cheek(kit, "concrete", westEnd, end, -21, -1, cut);
  cheek(kit, "concrete", eastEnd, [...end, [r0, y + 0.3]], -21, 1, cut);
}

function upperSlopes(kit: Kit) {
  const cutRow = portal.rows;
  for (const { from, to, gold } of upperSections)
    for (const [a, b] of from < shoulder && to > shoulder ? [[from, shoulder], [shoulder, to]] : [[from, to]]) {
      const rows = upperRows((a + b) / 2);
      const low = slope(0, cutRow, cutRow, upperR, upperY).map(([r, y], i): [number, number] => [r, i ? upperY(cutRow) : y]);
      const high = slope(cutRow, rows, 28, upperR, upperY);
      const mat = gold ? "farcream" : "farwhite";
      const aisles = upperAisles.map((u) => [Math.max(a, shift(u, -aisleWidth / 2, 72)), Math.min(b, shift(u, aisleWidth / 2, 72))]).filter(([p, q]) => q - p > 1e-3);
      for (const [p, q] of clear(a, b, 72, upperAisles, aisleWidth / 2)) sweep(kit, mat, chords(p, q, 6.7, 17), high);
      for (const pair of aisles) sweep(kit, "step", pair, high);
      for (const [p, q] of clear(a, b, 64, portals, portal.half)) sweep(kit, mat, chords(p, q, 6.7, 17), low);
      for (const u of portals) {
        const [p, q] = [Math.max(a, shift(u, -portal.half, 64)), Math.min(b, shift(u, portal.half, 64))];
        if (q - p > 1e-3) sweep(kit, "dark", [p, q], low);
      }
    }
  for (const [p, q] of clear(upperWest, upperNorth, upper.start, portals, portal.half))
    sweep(kit, "goldwall", chords(p, q, 6.7, 20), [[upper.start, crossWalk.y], [upper.start, upper.foot + 0.12]]);
  // Paving behind the last row of the south end, and the bare ends.
  const last = upperR(upper.south);
  const deck = upperY(upper.south - 1) + 0.3;
  const us = chords(upperWest, shoulder, 6.7);
  for (let i = 1; i < us.length; i++) {
    const p = (u: Along, r: number): P3 => {
      const [x, z]: P2 = spotAt(u, r);
      return [x, deck, z];
    };
    kit.quad("concrete", p(us[i - 1], rim(0) - 0.45), p(us[i], rim(0) - 0.45), p(us[i], last), p(us[i - 1], last));
  }
  const lip = (n: number, up: number) => slope(0, n, 40, upperR, upperY).map(([r, y]): [number, number] => [r, y + up]);
  const west: [number, number][] = [...lip(upper.south, 0.85), [rim(0), deck + 1.15]];
  cheek(kit, "sandstone", upperWest, west, -8.6, -1);
  cheek(kit, "concrete", upperWest, west, crossWalk.y, 1);
  const north: [number, number][] = [...lip(upper.east, 1), [club.wall, upperY(31) + 1]];
  cheek(kit, "sandstone", upperNorth, north, -13, 1);
  cheek(kit, "concrete", upperNorth, north, crossWalk.y, -1);
  // The taller east rows show their side above the south end.
  cheek(kit, "concrete", shoulder, lip(upper.east, 0), crossWalk.y, -1);
  // Club chairs, dark from afar.
  const east = chords(shoulder, upperNorth, 6.7, 17);
  sweep(kit, "concrete", east, [[upperR(upper.east), upperY(31)], [club.wall, upperY(31)]]);
  sweep(kit, "precast", east, [[club.wall, upperY(31)], [club.wall, club.top], [club.start, club.top]]);
  sweep(kit, "chair", east, [[club.start, club.foot], [club.start + club.rows * club.tread, club.foot + club.rows * club.rise]]);
}
