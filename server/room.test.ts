import assert from "node:assert/strict";
import { test } from "node:test";
import { ALIASES, BEAT, madeUpName, packMoment, ROOM, STYLE_LENGTH, unpackPlaces, VERSION, type FromServer, type Moment } from "../src/together/wire.ts";
import { createRoom, type Line } from "./room.ts";

const style = Array(STYLE_LENGTH).fill(1);
const spot: Moment = { x: 1, y: 2, z: 3, yaw: 0, speed: 0, pitch: 0, lean: 0, steer: 0, power: 0, jump: 0, mode: "foot", doing: "nothing" };

/** A room with a clock of its own, and players who note what they are told. */
function campus(open = true) {
  const clock = { time: 1e12 };
  const room = createRoom("abcdef", open, () => clock.time);
  function arrive(alias = 0, name = "", version = VERSION) {
    const said: FromServer[] = [],
      places: [number, Moment][][] = [];
    const player = { said, places, closed: 0, id: 0 };
    const line: Line = {
      send(data) {
        if (typeof data === "string") said.push(JSON.parse(data));
        else places.push(unpackPlaces(data)!.places);
      },
      close(code) {
        player.closed = code;
      },
    };
    room.enter(line);
    room.hear(line, JSON.stringify({ type: "hello", version, name, alias, style }));
    const [first] = said;
    if (first?.type === "welcome") player.id = first.id;
    return Object.assign(player, { line, tell: (message: unknown) => room.hear(line, JSON.stringify(message)), stand: (at: Partial<Moment>) => room.hear(line, packMoment({ ...spot, ...at })) });
  }
  const pass = (ms: number) => {
    for (let gone = 0; gone < ms; gone += BEAT) {
      clock.time += BEAT;
      room.beat();
    }
  };
  return { room, clock, arrive, pass };
}
const last = <T>(list: T[]) => list[list.length - 1];

test("newcomers learn who is here and where, and the others hear of them", () => {
  const { arrive, pass } = campus();
  const ada = arrive(1);
  ada.stand({ x: 50 });
  pass(BEAT);
  const bo = arrive(2);
  const welcome = bo.said[0];
  assert(welcome.type === "welcome" && welcome.room === "abcdef" && welcome.open);
  assert.deepEqual(welcome.people, [{ id: ada.id, name: madeUpName(1), style }]);
  assert.deepEqual(bo.places[0].map(([id, { x }]) => [id, x]), [[ada.id, 50]]);
  assert.deepEqual(last(ada.said), { type: "join", person: { id: bo.id, name: madeUpName(2), style } });
});

test("a beat tells only who moved, and nothing when nobody did", () => {
  const { arrive, pass } = campus();
  const [ada, bo] = [arrive(1), arrive(2)];
  ada.stand({ x: 5 });
  ada.stand({ x: 6 });
  bo.places.length = 0;
  pass(BEAT * 5);
  assert.deepEqual(bo.places.map((beat) => beat.map(([id, { x }]) => [id, x])), [[[ada.id, 6]]]);
});

test("open rooms make up names, invited ones take a typed name or make one up", () => {
  assert.equal((campus().arrive(5, "Rude Word").said[0].type), "welcome");
  const names = (open: boolean) => {
    const { arrive } = campus(open);
    arrive(5, "  Ada <b> ");
    arrive(6, "");
    const seen = arrive(7).said[0];
    return seen.type === "welcome" && seen.people.map(({ name }) => name);
  };
  assert.deepEqual(names(true), [madeUpName(5), madeUpName(6)]);
  assert.deepEqual(names(false), ["Ada b", madeUpName(6)]);
});

test("a full room and an old page are told why and let go", () => {
  const { room, arrive } = campus();
  const all = Array.from({ length: ROOM }, (_, i) => arrive(i));
  assert.equal(new Set(all.map(({ id }) => id)).size, ROOM);
  const late = arrive(ROOM);
  assert.deepEqual([late.said, late.closed], [[{ type: "closed", why: "full" }], 4001]);
  room.leave(all[3].line);
  assert.deepEqual(last(all[0].said), { type: "leave", id: all[3].id });
  assert.equal(arrive(ALIASES - 1).said[0].type, "welcome");
  assert.equal(room.people, ROOM);
  const old = campus().arrive(1, "", VERSION - 1);
  assert.deepEqual([old.said, old.closed], [[{ type: "closed", why: "old" }], 4000]);
});

test("a new outfit, a wave and a phrase reach the others and not the sender", () => {
  const { arrive } = campus();
  const [ada, bo] = [arrive(1), arrive(2)];
  const before = ada.said.length;
  const dressed = [...style.slice(1), 9];
  ada.tell({ type: "style", style: dressed });
  ada.tell({ type: "act", act: "wave" });
  ada.tell({ type: "say", phrase: 3 });
  assert.deepEqual(bo.said.slice(1), [{ type: "style", id: ada.id, style: dressed }, { type: "act", id: ada.id, act: "wave" }, { type: "say", id: ada.id, phrase: 3 }]);
  assert.equal(ada.said.length, before);
  const cy = arrive(3).said[0];
  assert(cy.type === "welcome" && cy.people[0].style[STYLE_LENGTH - 1] === 9);
});

test("a dap needs somebody within reach, and both hear of it", () => {
  const { arrive } = campus();
  const [ada, bo] = [arrive(1), arrive(2)];
  const daps = () => [ada, bo].map(({ said }) => said.filter(({ type }) => type === "act").length);
  ada.tell({ type: "act", act: "dap", to: bo.id });
  ada.stand({ x: 0 });
  bo.stand({ x: 30 });
  ada.tell({ type: "act", act: "dap", to: bo.id });
  ada.tell({ type: "act", act: "dap", to: ada.id });
  assert.deepEqual(daps(), [0, 0]);
  bo.stand({ x: 1 });
  ada.tell({ type: "act", act: "dap", to: bo.id });
  assert.deepEqual(daps(), [1, 1]);
});

test("whoever goes quiet, never says hello or floods the room is let go", () => {
  const { room, arrive, pass } = campus();
  const [ada, bo] = [arrive(1), arrive(2)];
  const mute = { closed: 0, send() {}, close(code: number) { this.closed = code; } };
  room.enter(mute);
  for (let i = 0; i < 12; i++) {
    pass(5000);
    ada.stand({ x: i });
  }
  assert.deepEqual([ada.closed, bo.closed, mute.closed], [0, 4003, 4003]);
  assert.equal(room.lines, 1);
  const cy = arrive(3);
  let heard = 0;
  for (let i = 0; i < 400 && !cy.closed; i++) {
    cy.tell({ type: "say", phrase: 0 });
    heard = ada.said.filter(({ type }) => type === "say").length;
  }
  assert.equal(cy.closed, 4002);
  assert(heard < 10, `${heard} got through`);
  // Ten a second is what the game sends, and all of it arrives.
  const di = arrive(4);
  ada.places.length = 0;
  for (let i = 0; i < 100; i++) {
    di.stand({ x: i });
    pass(BEAT);
  }
  assert.equal(ada.places.length, 100);
  assert.equal(di.closed, 0);
});

test("typed lines reach the others, and the writer hears why one did not", () => {
  const { arrive, pass } = campus();
  const [ada, bo] = [arrive(1), arrive(2)];
  const heard = () => bo.said.flatMap((m) => (m.type === "chat" ? [m] : []));
  const refused = () => ada.said.flatMap((m) => (m.type === "refused" ? [m.why] : []));
  ada.tell({ type: "chat", text: "  Race   to the lake?\n" });
  assert.deepEqual(heard(), [{ type: "chat", id: ada.id, text: "Race to the lake?" }]);
  assert(!ada.said.some(({ type }) => type === "chat"));
  ada.tell({ type: "chat", text: "race to the LAKE?" });
  ada.tell({ type: "chat", text: "look at www.example.org" });
  ada.tell({ type: "chat", text: "call 303-555-0123" });
  ada.tell({ type: "chat", text: "kill yourself" });
  ada.tell({ type: "chat", text: "one more" });
  assert.deepEqual(refused(), ["again", "link", "number", "words", "fast"]);
  pass(11_000);
  ada.tell({ type: "chat", text: "Race to the lake?" });
  assert.equal(heard().length, 2);
});

test("a typed name goes through the same sieve as a line", () => {
  const { arrive } = campus(false);
  arrive(5, "www.example.org");
  const seen = arrive(6, "Ada").said[0];
  assert(seen.type === "welcome" && seen.people[0].name === madeUpName(5));
});

test("several people together can send somebody away, and one alone cannot", () => {
  const { room, arrive, pass } = campus();
  const stay = (...players: { stand: (at: Partial<Moment>) => void }[]) => {
    for (let gone = 0; gone < 40_000; gone += 5000) {
      for (const player of players) player.stand({ x: gone });
      pass(5000);
    }
  };
  const [ada, bo] = [arrive(1), arrive(2)];
  stay(ada, bo);
  for (let i = 0; i < 5; i++) ada.tell({ type: "report", id: bo.id });
  assert.equal(bo.closed, 0, "one person was enough");
  const [cy, di, ed] = [arrive(3), arrive(4), arrive(5)];
  cy.tell({ type: "report", id: bo.id });
  di.tell({ type: "report", id: bo.id });
  assert.equal(bo.closed, 0, "people who had just come were counted");
  stay(ada, bo, cy, di, ed);
  cy.tell({ type: "report", id: bo.id });
  assert.equal(bo.closed, 0, "two were enough in a room of five");
  bo.tell({ type: "report", id: bo.id });
  di.tell({ type: "report", id: bo.id });
  assert.deepEqual([bo.closed, last(bo.said)], [4004, { type: "closed", why: "reported" }]);
  assert.deepEqual(last(ada.said), { type: "leave", id: bo.id });
  assert.equal(room.people, 4);
});

test("news of a game goes to the others, and what is kept also to those who come later", () => {
  const { room, arrive } = campus();
  const [ada, bo] = [arrive(1), arrive(2)];
  const news = (player: { said: FromServer[] }) => player.said.flatMap((m) => (m.type === "game" ? [[m.id, m.game, m.data] as const] : []));
  ada.tell({ type: "game", game: "race", data: [1, 2.5], keep: true });
  ada.tell({ type: "game", game: "race", data: [7] });
  ada.tell({ type: "game", game: "hoop", data: [3], keep: true });
  assert.deepEqual(news(bo), [[ada.id, "race", [1, 2.5]], [ada.id, "race", [7]], [ada.id, "hoop", [3]]]);
  assert.equal(news(ada).length, 0);
  assert.deepEqual(news(arrive(3)), [[ada.id, "race", [1, 2.5]], [ada.id, "hoop", [3]]]);
  ada.tell({ type: "game", game: "race", data: [], keep: true });
  assert.deepEqual(news(arrive(4)), [[ada.id, "hoop", [3]]]);
  room.leave(ada.line);
  assert.deepEqual(news(arrive(5)), []);
  // A busy game does not use up the words of the same player.
  for (let i = 0; i < 60; i++) bo.tell({ type: "game", game: "trick", data: [i] });
  const before = bo.said.length;
  bo.tell({ type: "chat", text: "still here" });
  assert.equal(bo.said.length, before);
});

test("nonsense does no harm, and a broken connection does not stop the others", () => {
  const { room, arrive, pass } = campus();
  const [ada, bo] = [arrive(1), arrive(2)];
  for (const wrong of ["", "{", "null", '{"type":"welcome"}', new ArrayBuffer(0), new ArrayBuffer(23), new ArrayBuffer(5000)]) room.hear(ada.line, wrong);
  ada.line.send = () => {
    throw new Error("gone");
  };
  arrive(3).stand({ x: 9 });
  pass(BEAT);
  assert.equal(last(last(bo.places))[1].x, 9);
  room.hear({ send() {}, close() {} }, "a stranger");
  room.leave({ send() {}, close() {} });
  assert.equal(room.people, 3);
});
