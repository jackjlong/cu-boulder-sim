// Pretend players, to see how the rooms hold up.
// node bots.mjs <address> [players] [seconds] [room]     for example: node bots.mjs http://127.0.0.1:8787 24 10
import { pathToFileURL } from "node:url";
import { ALIASES, BEAT, packMoment, STYLE_LENGTH, unpackPlaces, VERSION } from "../src/together/wire.ts";

/** One player who walks in a circle and counts what arrives. */
export function bot(address, { room, name = "", origin, version = VERSION, alias = Math.floor(Math.random() * ALIASES) } = {}) {
  const url = new URL("/together", address);
  url.protocol = url.protocol.replace("http", "ws");
  if (room) url.searchParams.set("room", room);
  const socket = new WebSocket(url, { headers: { origin: origin ?? new URL(address).origin } });
  socket.binaryType = "arraybuffer";
  const said = [],
    delays = [],
    seen = new Map();
  let id = 0,
    places = 0,
    bytes = 0,
    closed = 0,
    timer;
  const ready = new Promise((resolve, reject) => {
    socket.onopen = () => socket.send(JSON.stringify({ type: "hello", version, name, alias, style: Array(STYLE_LENGTH).fill(0) }));
    socket.onerror = () => reject(new Error("Could not join"));
    socket.onclose = ({ code }) => {
      closed = code;
      clearInterval(timer);
      reject(new Error("Closed with " + code));
    };
    socket.onmessage = ({ data }) => {
      if (typeof data === "string") {
        const message = JSON.parse(data);
        said.push(message);
        if (message.type === "welcome") resolve({ id: (id = message.id), room: message.room });
        return;
      }
      bytes += data.byteLength;
      // Everyone sends the time as a place, so each arrival tells how long it took. It is written in units of 1/64 s, which a small number holds exactly.
      for (const [who, { x }] of unpackPlaces(data).places)
        if (who !== id) {
          places++;
          seen.set(who, x);
          if (x > 0) delays.push((Date.now() % 4096000) - x * 1000);
        }
    };
  });
  return {
    ready,
    said,
    delays,
    /** Where everyone else was last seen. */
    seen,
    get heard() {
      return { places, bytes };
    },
    get closed() {
      return closed;
    },
    tell: (message) => socket.send(JSON.stringify(message)),
    stand: (x, z = 0) => socket.send(packMoment({ x, y: 0, z, yaw: 0, speed: 0, pitch: 0, lean: 0, steer: 0, power: 0, jump: 0, mode: "foot", doing: "nothing" })),
    walk() {
      timer = setInterval(() => this.stand((Date.now() % 4096000) / 1000), BEAT);
    },
    stop: () => clearInterval(timer),
    leave() {
      clearInterval(timer);
      socket.close();
    },
  };
}

/** Everyone walks for a while. The share of places that arrived, and how late they were in milliseconds. */
export async function walkTogether(players, seconds) {
  const wait = (ms) => new Promise((done) => setTimeout(done, ms));
  const before = players.map(({ heard }) => heard);
  for (const player of players) {
    player.delays.length = 0;
    player.walk();
    // Spread them out, as real players are.
    await wait(BEAT / players.length);
  }
  const start = Date.now();
  await wait(seconds * 1000);
  const passed = (Date.now() - start) / 1000,
    delays = players.flatMap(({ delays }) => delays).sort((a, b) => a - b);
  const places = players.reduce((sum, { heard }, i) => sum + heard.places - before[i].places, 0),
    bytes = players.reduce((sum, { heard }, i) => sum + heard.bytes - before[i].bytes, 0);
  for (const player of players) player.stop();
  return { median: delays[delays.length >> 1], slowest1percent: delays[Math.floor(delays.length * 0.99)], placesEachSecond: places / passed / players.length, bytesEachSecond: Math.round(bytes / passed / players.length) };
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [, , address, count = "24", seconds = "10", room] = process.argv;
  const players = Array.from({ length: Number(count) }, (_, i) => bot(address, { room, name: "Bot " + i }));
  const seats = await Promise.all(players.map(({ ready }) => ready));
  const rooms = Object.entries(Object.groupBy(seats, ({ room }) => room)).map(([code, { length }]) => `${code} ${length}`);
  console.log("Rooms:", rooms.join(", "));
  console.log(await walkTogether(players, Number(seconds)));
  for (const player of players) player.leave();
}
