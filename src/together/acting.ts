import type { Dap, Dance } from "./moving.ts";
import { createDancer, DANCES, dapTurn } from "./moving.ts";
import { hints } from "../screens/hintArea.ts";
import { moves } from "../social/challenge.ts";
import { shift } from "../people/postures.ts";
import type { createStudent } from "../student.ts";
import type { Walker } from "../walk.ts";
import type { Other } from "./crowd.ts";
import { phrases, type Doing, type ToServer } from "./wire.ts";

// What the player does toward others: say something, dance and dap up. The keys work only while somebody else is here.

/** Metres between two people whose hands can meet, and the most that one may stand above the other. */
const NEAR = 0.45,
  REACH = 1.9,
  RISE = 0.6;
/** Metres a second that still count as standing. */
const STILL = 0.3;
/** Seconds that the phrases wait for an answer, and between two that are said. */
const OPEN = 8,
  PAUSE = 0.6;
/** The keys are shown when somebody is this close, for so many seconds in all. */
const MEET = 12,
  TEACH = 24;
const digits = ["Digit1", "Digit2", "Digit3", "Digit4", "Digit5", "Digit6", "Digit7", "Digit8"];

type Company = Pick<Other, "id" | "on" | "x" | "y" | "z" | "away" | "mode" | "speed" | "doing">;

/** The closest person who stands within reach and has their hands free. */
export function partnerOf<T extends Company>(people: Iterable<T>, you: { x: number; y: number; z: number }) {
  let closest = REACH,
    partner: T | undefined;
  for (const p of people) {
    const away = Math.hypot(p.x - you.x, p.z - you.z);
    if (!p.on || p.mode !== "foot" || Math.abs(p.speed) > STILL || p.doing !== "nothing" || Math.abs(p.y - you.y) > RISE || away < NEAR || away >= closest) continue;
    closest = away;
    partner = p;
  }
  return partner;
}

export type ActingOptions = {
  walker: Pick<Walker, "position" | "speed" | "airborne" | "ride" | "inside" | "yaw">;
  student: Pick<ReturnType<typeof createStudent>, "hold" | "holds" | "free" | "greet" | "facing">;
  tell(message: ToServer): boolean;
  /** The line to type on. It does not open when the player turned the chat off, and then only the phrases show. */
  chat: { open(): boolean; close(): void };
  /** Show the player's own words over their head. */
  say(phrase: number): void;
  /** The other people, and seconds of a clock that everybody shares. */
  people(): Iterable<Company>;
  beat(): number;
};

export function createActing({ walker, student, tell, chat, say, people, beat }: ActingOptions) {
  let company = false,
    open = 0,
    quiet = 0,
    lessons = TEACH;
  let dance: { move: Dance; yaw: number; pose: () => ReturnType<typeof shift> } | undefined;
  let partner: Company | undefined;

  const standing = () => walker.speed < STILL && !walker.airborne && !walker.ride;

  function stop() {
    if (dance && student.holds(dance.pose)) student.hold(null, 0.25);
    dance = undefined;
  }
  /** Start a dance, change it, or end it with its own key. */
  function choose(move: Dance) {
    if (dance?.move === move) return stop(), true;
    if (dance) return (dance.move = move), true;
    if (!student.free || !standing() || walker.inside) return false;
    const yaw = student.facing,
      dancer = createDancer(0);
    // The camera can go round the dancer, who keeps facing the same way.
    dance = { move, yaw, pose: () => shift(dancer(beat(), dance?.move ?? move), yaw - walker.yaw) };
    student.hold(dance.pose, 0.3);
    return true;
  }
  function speak(phrase: number) {
    open = 0;
    chat.close();
    if (quiet > 0 || !tell({ type: "say", phrase })) return;
    quiet = PAUSE;
    say(phrase);
  }
  function ask() {
    open = chat.open() ? Infinity : OPEN;
    lessons = 0;
  }
  function bump() {
    if (!partner || !student.free || !standing()) return false;
    return tell({ type: "act", act: "dap", to: partner.id });
  }

  function show() {
    const choice = { keys: phrases.map((does, i) => ({ key: String(i + 1), does, run: () => speak(i) })) };
    hints.put("phrases", "choice", open > 0 ? choice : undefined);
    hints.put("dap", "action", partner ? { keys: [{ key: "F", does: "Dap up", run: bump }] } : undefined);
    const dancing = moves.map((does, i) => ({ key: String(i + 1), does: dance?.move === i ? "Stop" : does, run: () => choose(i as Dance) }));
    const talk = { key: "Enter", does: "Say something", run: ask };
    hints.put("dance", "ride", dance ? { keys: dancing } : undefined);
    hints.put("meeting", "news", meeting ? { keys: walker.inside ? [talk, { key: "Q", does: "Wave" }] : [talk, { key: "Q", does: "Wave" }, { key: "1 2 3", does: "Dance" }] } : undefined);
  }
  let meeting = false;

  return {
    /** Whether a key was for this. */
    key(code: string) {
      if (!company || document.body.classList.contains("kicking")) return false;
      const digit = digits.indexOf(code);
      if (open > 0) {
        if (digit >= 0) return speak(digit), true;
        if (code === "Enter" || code === "Escape") return (open = 0), true;
      } else if (code === "Enter") return ask(), true;
      // The strip of rides has digits too, and it is open only when asked for.
      if (digit >= 0 && digit < DANCES.length) return !hints.uses(String(digit + 1), "dance") && choose(digit as Dance);
      return code === "KeyF" && !!partner && !hints.uses("F", "dap") && bump();
    },
    /** Whether the phrases show. The line hides them as soon as it has other words on it. */
    offer(on: boolean) {
      open = on ? Infinity : 0;
    },
    speak,
    /** Both sides of a dap hear of it from the server, and play it together. */
    dap(other: () => Dap["other"]) {
      student.greet((base, seconds, facing) => dapTurn(base, seconds, { ...walker.position, yaw: facing }, other()), 1.65);
    },
    get doing(): Doing {
      return dance ? DANCES[dance.move] : "nothing";
    },
    /** The way a dancer faces. */
    get facing() {
      return dance?.yaw;
    },
    update(dt: number, others: boolean) {
      company = others;
      open = Math.max(0, others ? open - dt : 0);
      quiet = Math.max(0, quiet - dt);
      if (dance && (!others || !standing() || walker.inside || !student.holds(dance.pose))) stop();
      partner = others && !dance && student.free && standing() && !hints.uses("F", "dap") ? partnerOf(people(), walker.position) : undefined;
      meeting = false;
      if (others && lessons > 0) for (const p of people()) meeting ||= p.on && p.away < MEET;
      if (meeting) lessons -= dt;
      show();
    },
  };
}
export type Acting = ReturnType<typeof createActing>;
