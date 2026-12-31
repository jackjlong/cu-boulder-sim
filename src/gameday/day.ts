// Whether it is an ordinary day or game day, and how long game day has gone on. No drawing here.

export type Day = "ordinary" | "game";

export function createDay() {
  let now: Day = "ordinary", seconds = 0;
  const heard = new Set<(day: Day) => void>();
  return {
    get now() { return now; },
    set(day: Day) {
      if (day === now) return;
      now = day;
      seconds = 0;
      for (const tell of heard) tell(day);
    },
    on(tell: (day: Day) => void) { heard.add(tell); return () => void heard.delete(tell); },
    tick(dt: number) { if (now === "game") seconds += dt; },
    /** Seconds since game day began. */
    get seconds() { return seconds; },
  };
}
export type DayState = ReturnType<typeof createDay>;
