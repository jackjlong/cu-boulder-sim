import type { HouseWalk } from "../../houseWalks.ts";
import type { Part, Pt, Vec } from "../../kit/index.ts";

/** Paving laid over the lawn along a front walk. It follows the ground, so the walker needs no step. */
export function frontWalk({ path, half }: HouseWalk, { finish = "concrete", rise = 0.03 }: { finish?: "concrete" | "buff"; rise?: number } = {}): Part {
  // Short sections, with the corners mitred.
  const line: Pt[] = [[path[0][0], path[0][1]]];
  for (let i = 1; i < path.length; i++) {
    const [ax, az] = path[i - 1], [bx, bz] = path[i], n = Math.ceil(Math.hypot(bx - ax, bz - az) / 0.5);
    for (let k = 1; k <= n; k++) line.push([ax + ((bx - ax) * k) / n, az + ((bz - az) * k) / n]);
  }
  const way = (i: number): Pt => {
    const [ax, az] = line[i], [bx, bz] = line[i + 1], long = Math.hypot(bx - ax, bz - az);
    return [(bx - ax) / long, (bz - az) / long];
  };
  const across = line.map((_, i): Pt => {
    const [ax, az] = way(Math.max(0, i - 1)), [bx, bz] = way(Math.min(line.length - 2, i));
    const long = 1 + ax * bx + az * bz;
    return [-(az + bz) / long, (ax + bx) / long];
  });
  return ({ sink, ground }) => {
    const at = (i: number, u: number, down = 0): Vec => {
      const x = line[i][0] + across[i][0] * u, z = line[i][1] + across[i][1] * u;
      return [x, ground(x, z) + rise - down, z];
    };
    for (let i = 1; i < line.length; i++) {
      const cuts = sink.far ? [-half, half] : [-half, -half / 2, 0, half / 2, half];
      for (let j = 1; j < cuts.length; j++)
        sink.face(finish, [at(i - 1, cuts[j - 1]), at(i, cuts[j - 1]), at(i, cuts[j]), at(i - 1, cuts[j])], [0, 1, 0]);
      if (sink.far) continue;
      for (const side of [-1, 1]) {
        const [ax, az] = across[i];
        sink.face(finish, [at(i - 1, side * half), at(i, side * half), at(i, side * half, 0.2), at(i - 1, side * half, 0.2)], [side * ax, 0, side * az]);
      }
    }
  };
}
