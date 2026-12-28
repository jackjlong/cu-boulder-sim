import hill from "./hillPaving.json" with { type: "json" };
import city from "../../src/ground/boulder.json" with { type: "json" };
import { type Field, simplify, type Line } from "./field.ts";

// The City locates crossings and bike routes. Infer individual stripes and ramp
// widths, using the paint colours and kerb profile of the campus streets.
type Stripe = [kind: number, wide: number, ...at: number[]];
const cm = (v: number) => Math.round(v * 100);

function along(line: Line, step: number, visit: (x: number, z: number, dx: number, dz: number, distance: number) => void) {
  let distance = 0;
  for (let i = 1; i < line.length; i++) {
    const [[a, b], [c, d]] = [line[i - 1], line[i]];
    const length = Math.hypot(c - a, d - b), n = Math.ceil(length / step);
    if (!length) continue;
    for (let k = distance === 0 ? 0 : 1; k <= n; k++)
      visit(a + (c - a) * k / n, b + (d - b) * k / n, (c - a) / length, (d - b) / length, distance + length * k / n);
    distance += length;
  }
}

export function hillMarks(street: Field) {
  const stripes: Stripe[] = [];
  const stripe = (colour: number, width: number, line: Line) =>
    stripes.push([colour, cm(width), ...line.flatMap(([x, z]) => [cm(x), cm(z)])]);

  // Follow the surveyed edges directly. Driveways and alleys are already open.
  // Lower the stones where a crossing meets them, even at unpainted crossings.
  const crossings = [...hill.marked, ...hill.enhanced];
  const clear = street.like(3);
  for (const line of hill.ramps) clear.line(line, 1.45);
  for (const line of crossings) clear.line(line, 2);
  const kerbs = hill.curbs.map((edge) => {
    const line: Line = [], low: number[] = [];
    along(edge, 0.45, (x, z) => {
      const down = Number(clear.sample(x, z) < 0);
      const last = line.length - 1;
      if (last > 0 && low[last] === down && low[last - 1] === down) {
        const [[a, b], [c, d]] = [line[last - 1], line[last]];
        if (Math.abs((x - a) * (d - b) - (z - b) * (c - a)) < 1e-6) line.pop(), low.pop();
      }
      line.push([x, z]);
      low.push(down);
    });
    return { line, low };
  });

  // Broad white bars square to the crossing. Keep both ends inside the asphalt.
  for (const line of crossings) {
    const [[x, z], [a, b]] = [line[0], line.at(-1)!];
    const length = Math.hypot(a - x, b - z), count = Math.floor(length / 1.06);
    for (let i = 0; i < count; i++) {
      const t = (i + 0.5) / count;
      const ends = [-1.38, 1.38].map((offset) => [x + (a - x) * t - (b - z) * offset / length, z + (b - z) * t + (a - x) * offset / length]);
      if (ends.every(([u, v]) => street.sample(u, v) < -0.29)) stripe(0, 0.5, ends);
    }
  }

  // Break lane lines where streets meet. Skip alleys and changes of lane count.
  const joins = new Map<string, { point: number[]; arms: number; half: number }>();
  const streets = city.roads.filter((road) => road.class !== "Alley");
  for (const { line, width } of streets) for (const point of [line[0], line.at(-1)!]) {
    const key = point.join();
    const node = joins.get(key) ?? { point, arms: 0, half: 0 };
    node.arms++;
    node.half = Math.max(node.half, Math.min(9, width / 2));
    joins.set(key, node);
  }
  for (const { point, arms, half } of joins.values()) if (arms > 2) clear.line([point, point], half + 1);
  // The flared approaches at University and 9th and at Arapahoe and Broadway
  // put the middle of the junction well away from the mapped meeting point.
  clear.line([[-981, -201], [-976, -201]], 10.5);
  clear.line([[-669, -602], [-663, -602]], 11);

  // street.ts culls a stroke by its first point, so keep long lines in short sections.
  function lane(line: Line, offset: number, colour: number, dashed = false, bike = false) {
    let run: Line = [], next = 0;
    const finish = () => {
      if (run.length >= (dashed ? 3 : 7)) stripe(colour, bike ? 0.14 : 0.11, simplify(run, 0.02));
      run = [];
    };
    along(line, 0.5, (x, z, dx, dz, s) => {
      // A few bike routes run along the kerb itself. Put the stripe on the traffic side.
      const by = bike ? Math.max(offset, 1.7 + street.sample(x, z)) : offset;
      const u = x + dz * by, v = z - dx * by;
      if (clear.sample(u, v) < 0 || street.sample(u, v) > -0.45 || (dashed && s % 9 > 3)) return finish();
      if (run.length >= 48) {
        const last = run.at(-1)!;
        finish();
        run.push(last);
      }
      run.push([u, v]);
      if (bike && s >= next && run.length === 16 && street.sample(u - dz * 0.85, v + dx * 0.85) < -0.7) {
        stripes.push([3, 90, cm(u - dz * 0.85), cm(v + dx * 0.85), Math.round(Math.atan2(dz, dx) * 180 / Math.PI)]);
        next = s + 75;
      }
    });
    finish();
  }
  for (const { line, lanes, width, oneway, class: kind } of streets) {
    if (kind === "Residential") continue;
    const spacing = Math.min(3.4, width / lanes);
    if (!oneway) for (const s of [-0.11, 0.11]) lane(line, s, 1);
    if (oneway || lanes >= 4)
      for (let i = 1; i < lanes; i++) if (oneway || i * 2 !== lanes) lane(line, (i - lanes / 2) * spacing, 0, true);
  }
  for (const line of hill.bikes) lane(line, 0.88, 0, false, true);
  return { kerbs, stripes };
}
