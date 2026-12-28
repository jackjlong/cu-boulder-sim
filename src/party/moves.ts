import { shape, shift, type Hand } from "../people/postures.ts";
import type { Pose } from "../people/skeleton.ts";
import { danceMove } from "../social/moves.ts";

// Eight ways to dance, all on the beat. `beat` counts beats of the music, so the weight comes down exactly when the kick does.

export const moves = ["Bounce", "Step", "Hands up", "Fist pump", "Shuffle", "Wave", "Jump", "Spin"] as const;
const { PI, sin, cos, max, abs } = Math;
/** 1 on the beat, 0 between beats. */
const hit = (beat: number) => 0.5 + 0.5 * cos(beat * 2 * PI);

export function partyMove(beat: number, style: number, move: number): Pose {
  // The dances of the Quad social sway once in two beats and dip once in each.
  if (move < 3) return danceMove(beat / 1.8, style, move);
  const down = hit(beat - 0.06), sway = sin(beat * PI), lazy = 0.05 * sin(style * 2.1);
  if (move === 3) {
    // One arm pumps at the sky, and changes over a beat after every eight.
    const eights = (beat + style) / 8, t = Math.min(1, (eights - Math.floor(eights)) * 8), side = (Math.floor(eights) % 2 ? -1 : 1) * (2 * t * t * (3 - 2 * t) - 1), up = 1 - down;
    const hand = (s: number): Hand => {
      const k = (1 + s * side) / 2, mix = (rest: number, pump: number) => rest + (pump - rest) * k;
      return { swing: mix(0.35 - 0.2 * down, 2.35 + 0.42 * up), out: mix(0.3, 0.22), bend: mix(1.15 + 0.15 * down, 1.15 - 0.95 * up), across: mix(0.5, 0.1), curl: mix(1, 1.45) };
    };
    return shape({
      hips: [0.05 * sway, 0.91, 0.01], straight: 0.955 - 0.05 * down, pelvis: [0, 0.08 * side, 0.03 * sway], trunk: [0.07 + 0.07 * down, 0.16 * side, 0.05 * side],
      head: [-0.1 + 0.16 * down, 0, 0.03 * sway], shrug: 0.12 * up,
      feet: [{ x: -0.2, z: -0.07, out: 0.2 }, { x: 0.2, z: 0.06, out: 0.2, pitch: -0.25 * up }], hands: [hand(-1), hand(1)],
    });
  }
  if (move === 4) {
    // One foot slides back while the other knee comes up, then they change.
    const foot = (s: number) => {
      const t = (((beat + (s > 0 ? 1 : 0)) % 2) + 2) % 2, lift = t < 1 ? sin(t * PI) : 0;
      return { x: s * 0.11, y: 0.2 * lift ** 1.4, z: t < 1 ? 0.2 - 0.42 * t : -0.22 + 0.42 * (t - 1), pitch: -0.35 * lift, out: 0.06 };
    };
    const hand = (s: number): Hand => ({ swing: 0.45 + 0.6 * s * sway, out: 0.2, bend: 1.35 + 0.2 * down, across: 0.3, curl: 1.1 });
    return shape({ hips: [0, 0.9, 0.02], straight: 0.94 - 0.03 * down, pelvis: [0.04, 0.1 * sway, 0], trunk: [0.13 + 0.05 * down, -0.2 * sway, 0], head: [-0.04 + 0.05 * down, 0.1 * sway, 0], feet: [foot(-1), foot(1)], hands: [hand(-1), hand(1)] });
  }
  if (move === 5) {
    // Both arms over the head, slowly from side to side, one side a bar half.
    const slow = sin((beat * PI) / 2 + lazy), hand = (s: number): Hand => ({ swing: 2.82, out: 0.34 + 0.42 * s * slow, bend: 0.28 + 0.12 * down, across: 0.05, curl: 0.12 });
    return shape({ hips: [0.11 * slow, 0.92, 0.01], straight: 0.965 - 0.035 * down, pelvis: [0, 0, 0.07 * slow], trunk: [0.01, 0.06 * slow, 0.15 * slow], head: [-0.13, 0, 0.1 * slow], shrug: 0.2, feet: [{ x: -0.2, z: 0, out: 0.2, pitch: -0.3 * max(0, slow) }, { x: 0.2, z: 0, out: 0.2, pitch: -0.3 * max(0, -slow) }], hands: [hand(-1), hand(1)] });
  }
  if (move === 6) {
    // Feet leave the ground after the beat and land on the next.
    const t = beat - Math.floor(beat), air = t > 0.2 ? sin(((t - 0.2) / 0.8) * PI) : 0, hop = 0.17 * air, land = t < 0.2 ? sin((t / 0.2) * PI) : 0;
    const hand = (s: number): Hand => ({ swing: 2.65 + 0.2 * air, out: 0.32 + 0.08 * s * sway, bend: 0.75 - 0.5 * air, across: 0.06, curl: 0.2 });
    return shape({ hips: [0, 0.9 + hop, 0.02], straight: 0.985 - 0.1 * land, trunk: [0.03 + 0.08 * land, 0, 0.03 * sway], head: [-0.12 + 0.12 * land, 0, 0], shrug: 0.22, feet: [{ x: -0.14, z: 0.01, y: hop, out: 0.15, pitch: -0.55 * air }, { x: 0.14, z: -0.02, y: hop, out: 0.15, pitch: -0.55 * air }], hands: [hand(-1), hand(1)] });
  }
  // Once round in four beats, stepping under it, and then four beats at home.
  const part = (((beat % 8) + 8) % 8) / 4, turn = part < 1 ? part * part * (3 - 2 * part) : 1, step = (s: number) => max(0, s * sway) * 0.1;
  const open = part < 1 ? sin(part * PI) : 0, hand = (s: number): Hand => ({ swing: 0.5 + 0.3 * s * sway, out: 0.35 + 0.75 * open, bend: 1.1 - 0.7 * open, across: 0.3 * (1 - open), curl: 0.4 });
  return shift(shape({ hips: [0.05 * sway, 0.91, 0.01], straight: 0.95 - 0.045 * down, pelvis: [0, 0, 0.03 * sway], trunk: [0.05, 0, -0.04 * sway], head: [0.02 - 0.03 * abs(sway), 0, 0], feet: [{ x: -0.13, z: 0.02, y: step(-1), pitch: -2 * step(-1), out: 0.2 }, { x: 0.13, z: -0.02, y: step(1), pitch: -2 * step(1), out: 0.2 }], hands: [hand(-1), hand(1)] }), turn * PI * 2);
}
