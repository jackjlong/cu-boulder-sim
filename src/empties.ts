import type { P3 } from "./interiors/collider.ts";
import type { Skin } from "./interiors/skins.ts";
import { dice } from "./people/dice.ts";

export type Litter = (kind: "can" | "bottle" | "cup", x: number, y: number, z: number, yaw: number, fallen?: boolean) => void;
export type Face = (skin: Skin, corners: P3[]) => void;
const silver = { color: 0xbfc2c1, metal: 0.64, rough: 0.31 };
const amber = { color: 0x713712, rough: 0.19 }, green = { color: 0x1f583c, rough: 0.18 };
const dark = { color: 0x241d16 }, ivory = { color: 0xf3e9d4 }, gold = { color: 0xe2a337, metal: 0.2 };
const labels = [{ color: 0xbf2536 }, { color: 0x165389 }, { color: 0x197d73 }];
const red = { color: 0xbe1828, rough: 0.44 }, inside = { color: 0xd5c9b5 };

// Work in millimetres. A toppled vessel turns about its middle, resting on
// the two widest rings. Use the same profile in sunlight and in the room bake.
export function empties(face: Face, seed: number): Litter {
  const roll = dice(seed);
  return (kind, x, y, z, yaw, fallen = false) => {
    const c = Math.cos(yaw), s = Math.sin(yaw);
    const crushed = kind === "can" && roll() < (fallen ? 0.63 : 0.28);
    const height = kind === "cup" ? 119 : kind === "bottle" ? 234 : crushed ? 72 : 124;
    const width = kind === "cup" ? 31 : kind === "bottle" ? 32 : 33;
    const tilt = fallen ? Math.acos(kind === "cup" ? 17 / 117 : 0) : 0;
    const down = Math.sin(tilt), up = Math.cos(tilt);
    const pt = (u: number, h: number, v: number): P3 => {
      const across = u * up + (h - height / 2) * down;
      return [x + (across * c + v * s) / 1000, y + ((width - u) * down + h * up) / 1000, z + (v * c - across * s) / 1000];
    };
    const n = 10;
    function ring(r: number, h: number, pinch = 0, offset = 0, depth = r) {
      return Array.from({ length: n }, (_, i) => {
        const a = i * 2 * Math.PI / n, dent = pinch * (i % 2);
        return pt((r - dent) * Math.cos(a), h + dent * Math.sin(3 * a) * 0.62, (depth - dent) * Math.sin(a) + offset);
      });
    }
    type Row = [height: number, radius: number, skin: Skin, dent?: number];
    function lathe(...profile: Row[]) {
      let prev = ring(0, 0), prevRadius = 0;
      for (const [h, r, color, pinch] of profile) {
        const next = ring(r, h, pinch);
        for (let i = 0; i < n; i++) {
          const j = (i + 1) % n;
          if (!r) face(color, [prev[i], next[i], prev[j]]);
          else if (!prevRadius) face(color, [prev[i], next[i], next[j]]);
          else face(color, [prev[i], next[i], next[j], prev[j]]);
        }
        prev = next;
        prevRadius = r;
      }
    }
    if (kind === "cup") {
      lathe([0, 31, red], [95, 44, red], [113, 45, red], [114, 48, ivory], [119, 48, ivory],
        [119, 43, ivory], [5, 29, inside], [5, 0, inside]);
    } else if (kind === "bottle") {
      const glass = roll() > 0.62 ? green : amber;
      lathe([0, 29, dark], [6, 32, glass], [34, 32, glass], [45, 32, gold], [87, 32, ivory],
        [98, 32, glass === amber ? labels[0] : labels[2]], [124, 32, glass], [143, 28, glass],
        [164, 14, glass], [185, 13, glass], [201, 13, gold], [220, 13, glass],
        [222, 15, glass], [234, 15, glass], [234, 10, gold], [217, 9, dark], [217, 0, dark]);
    } else {
      const label = labels[Math.floor(roll() * labels.length)], h = height;
      lathe([0, 28, silver], [7, 33, silver], [16, 33, label], [21, 33, ivory],
        [h * 0.49, 33, label, crushed ? 16 : 0], [h - 23, 33, ivory], [h - 13, 33, label],
        [h - 4, 27, silver], [h, 28, silver], [h, 24, silver], [h - 2, 23, silver], [h - 2, 0, silver]);
      // Punctured lid and folded tab.
      face(dark, ring(9, h - 1, 0, -11, 7).reverse());
      face(inside, ring(6, h + 0.3, 0, 5, 10).reverse());
      face(dark, ring(3, h + 0.6, 0, 8, 4).reverse());
    }
  };
}
