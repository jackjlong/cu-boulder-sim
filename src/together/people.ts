import { placeName } from "../map.ts";
import { tidyName, NAME_LENGTH, type Mode } from "./wire.ts";

// The panel with the people who are here, the way to a friend, and the invitation.

/** Seconds between two looks at where everybody is. */
const LOOK = 1;

export type Row = { id: number; name: string; muted: boolean; away?: number; x?: number; z?: number; mode?: Mode };
export type PeopleOptions = {
  /** `room` is the code of an invited room. */
  state(): { on: boolean; here: boolean; room: string | null; link: string; rows: Row[] };
  name: { get(): string; set(name: string): void };
  goTo(id: number): void;
  mute(id: number, name: string, on: boolean): void;
  report(id: number, name: string): void;
  invite(): Promise<string>;
  everyone(): void;
};

/** A distance that does not flicker while somebody walks. */
export const roughly = (metres: number) => (metres < 8 ? "right here" : metres < 100 ? `${Math.round(metres / 5) * 5} m` : metres < 1000 ? `${Math.round(metres / 10) * 10} m` : `${(metres / 1000).toFixed(1)} km`);

export function createPeoplePanel(root: HTMLElement, button: HTMLElement, { state, name, goTo, mute, report, invite, everyone }: PeopleOptions) {
  const make = <K extends keyof HTMLElementTagNameMap>(tag: K, more: object = {}, ...inside: (Node | string)[]) => {
    const node = Object.assign(document.createElement(tag), more);
    node.append(...inside);
    return node;
  };
  const about = make("p"),
    said = make("p", { className: "said" }),
    asks = make("button", { type: "button", className: "gold" }),
    back = make("button", { type: "button", textContent: "Back to everyone" }),
    link = make("input", { type: "text", readOnly: true }),
    list = make("ul"),
    called = make("input", { type: "text", maxLength: NAME_LENGTH, placeholder: "Optional", autocomplete: "nickname", spellcheck: false });
  said.setAttribute("role", "status");
  link.setAttribute("aria-label", "Link to this room");
  link.onfocus = () => link.select();
  called.value = name.get();
  called.onchange = () => {
    called.value = tidyName(called.value);
    name.set(called.value);
  };
  root.append(about, make("div", { className: "asks" }, asks, back), link, said, list, make("label", {}, "Your name for friends", called, make("small", { textContent: "Only people in a room you were invited to see it. Everyone else sees a made-up name." })));
  asks.onclick = async () => {
    said.textContent = await invite();
    draw();
  };
  back.onclick = () => {
    everyone();
    said.textContent = "";
    draw();
  };

  const rows = new Map<number, { root: HTMLElement; where: HTMLElement; go: HTMLButtonElement; hush: HTMLButtonElement }>();
  function rowOf({ id, name }: Row) {
    let row = rows.get(id);
    if (row) return row;
    const where = make("small"),
      go = make("button", { type: "button", textContent: "Go to", onclick: () => goTo(id) }),
      hush = make("button", { type: "button", className: "plain" }),
      tell = make("button", { type: "button", className: "plain", textContent: "Report" });
    go.setAttribute("aria-label", "Go to " + name);
    tell.onclick = () => {
      report(id, name);
      tell.disabled = true;
      tell.textContent = "Reported";
      draw();
    };
    hush.onclick = () => {
      mute(id, name, hush.textContent === "Mute");
      draw();
    };
    const root = make("li", {}, make("div", {}, make("bdi", { textContent: name }), where), hush, tell, go);
    rows.set(id, (row = { root, where, go, hush }));
    return row;
  }

  function draw() {
    const { on, here, room, link: address, rows: people } = state();
    const others = people.length;
    button.hidden = !on;
    const count = here && others ? String(others + 1) : "";
    if (button.lastElementChild!.textContent !== count) button.lastElementChild!.textContent = count;
    button.setAttribute("aria-label", count ? `People here, ${count}` : "People here");
    if (root.hidden || !root.getClientRects().length) return;
    const crowd = others === 1 ? "one other person" : `${others} other people`;
    about.textContent = !here
      ? "Looking for the others. The game goes on without them."
      : room
        ? others ? `You are in your own room with ${crowd}.` : "This is your own room. Send the link, and your friends arrive beside you."
        : others ? `You share the campus with ${crowd}.` : "Nobody else is on campus right now. Invite a friend.";
    asks.textContent = room ? "Copy the link" : "Invite friends";
    back.hidden = link.hidden = !room;
    if (link.value !== address) link.value = address;
    for (const [id, row] of rows)
      if (!people.some((p) => p.id === id)) {
        row.root.remove();
        rows.delete(id);
      }
    for (const person of people) {
      const { root, where, go, hush } = rowOf(person),
        { away, x, z, mode, muted } = person;
      where.textContent = away === undefined ? "Arriving" : `${roughly(away)} · ${mode === "bus" ? "on the bus" : placeName(x!, z!)}`;
      go.disabled = away === undefined;
      hush.textContent = muted ? "Unmute" : "Mute";
      if (!root.isConnected) list.append(root);
    }
  }
  setInterval(draw, LOOK * 1000);
  return { draw };
}
