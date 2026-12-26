// Whether it is an ordinary day or game day, and the clock of the day. No drawing here.

export type Day = "ordinary" | "game";
/** Seconds to kickoff when game day starts. */
export const WARMUP = 30 * 60;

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
    /** What the boards count down. Kickoff waits for the contest, so the clock holds at five minutes. */
    get clock() { return Math.max(5 * 60, WARMUP - seconds); },
  };
}
export type DayState = ReturnType<typeof createDay>;
export const clockText = (seconds: number) => `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, "0")}`;
