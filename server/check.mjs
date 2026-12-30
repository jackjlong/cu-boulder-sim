// Runs the worker on this computer with a small stand-in page, fills it with bots and checks every way in. About 15 seconds.
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { createServer } from "node:net";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { ROOM, VERSION } from "../src/together/wire.ts";
import { bot, walkTogether } from "./bots.mjs";

const wait = (ms) => new Promise((done) => setTimeout(done, ms));
const folder = mkdtempSync(join(tmpdir(), "campus-"));
writeFileSync(join(folder, "index.html"), "<title>Campus</title>");
const port = await new Promise((done) => {
  const probe = createServer().listen(0, "127.0.0.1", () => {
    const { port } = probe.address();
    probe.close(() => done(port));
  });
});
const address = `http://127.0.0.1:${port}`;
const log = [];
const worker = spawn(process.execPath, ["node_modules/wrangler/bin/wrangler.js", "dev", "--config", "wrangler.rooms.jsonc", "--ip", "127.0.0.1", "--port", String(port), "--assets", folder, "--persist-to", join(folder, "state"), "--show-interactive-dev-session=false"], {
  cwd: import.meta.dirname,
  env: { ...process.env, WRANGLER_SEND_METRICS: "false", CI: "1" },
  detached: true,
});
for (const stream of [worker.stdout, worker.stderr]) stream.on("data", (chunk) => log.push(chunk));
function stop() {
  try {
    process.kill(-worker.pid, "SIGKILL");
  } catch {
    // It has ended.
  }
  rmSync(folder, { recursive: true, force: true });
}
process.on("exit", stop);
setTimeout(() => {
  console.error("Gave up after a minute\n" + Buffer.concat(log));
  process.exit(1);
}, 60_000).unref();

try {
  const people = async () => (await (await fetch(address + "/together")).json()).people;
  for (let tries = 0; ; tries++) {
    if ((await fetch(address).catch(() => null))?.ok) break;
    assert(tries < 200, "The worker did not start");
    await wait(100);
  }
  assert.match(await (await fetch(address)).text(), /Campus/);
  assert.equal((await fetch(address + "/nothing-here")).status, 404);
  assert.equal(await people(), 0);

  // Strangers fill one open room before the next one opens.
  const crowd = [];
  for (let i = 0; i < ROOM + 3; i++) {
    crowd.push(bot(address, { name: "Rude Word" }));
    await crowd[i].ready;
  }
  const rooms = await Promise.all(crowd.map(({ ready }) => ready.then(({ room }) => room)));
  assert.equal(new Set(rooms.slice(0, ROOM)).size, 1);
  assert.equal(new Set(rooms.slice(ROOM)).size, 1);
  assert.notEqual(rooms[0], rooms[ROOM]);
  assert(!JSON.stringify(crowd.map(({ said }) => said)).includes("Rude"), "a typed name reached an open room");

  // Friends share a link and see the names they typed.
  const ada = bot(address, { room: "abc234", name: "Ada" });
  await ada.ready;
  const bo = bot(address, { room: "abc234", name: "Bo" });
  await bo.ready;
  assert.deepEqual(bo.said[0].people.map(({ name }) => name), ["Ada"]);
  assert.equal(bo.said[0].open, false);
  ada.tell({ type: "game", game: "race", data: [1, 2.5], keep: true });
  ada.tell({ type: "say", phrase: 2 });
  ada.tell({ type: "chat", text: "Race to the lake?" });
  ada.tell({ type: "chat", text: "see www.example.org" });
  // A link made from the name of an open room leads to a room of its own.
  const cy = bot(address, { room: rooms[0], name: "Cy" });
  await cy.ready;
  assert.deepEqual([cy.said[0].open, cy.said[0].people], [false, []]);
  await wait(300);
  const { id } = ada.said[0],
    { clock, ...news } = bo.said[1];
  assert.deepEqual([news, ...bo.said.slice(2)], [{ type: "game", id, game: "race", data: [1, 2.5] }, { type: "say", id, phrase: 2 }, { type: "chat", id, text: "Race to the lake?" }]);
  assert(Math.abs(clock - Date.now()) < 5000);
  assert.deepEqual(ada.said.at(-1), { type: "refused", why: "link" });
  // Somebody who comes later hears what was kept, and only that.
  const di = bot(address, { room: "abc234", name: "Di" });
  await di.ready;
  await wait(200);
  assert.deepEqual(di.said.slice(1).map(({ type, data }) => [type, data]), [["game", [1, 2.5]]]);
  di.leave();
  await wait(200);
  assert.equal(await people(), ROOM + 6);

  for (const wrong of [{ origin: "https://example.com" }, { room: "ABC" }, { room: "abc234x" }, { version: VERSION - 1 }]) await assert.rejects(bot(address, wrong).ready);

  // Ten places a second from each of the others, about 50 ms old, is what a free computer shows. A busy one is slower.
  const room = crowd.slice(0, ROOM);
  const result = await walkTogether(room, 5);
  console.log(`${ROOM} players in one room:`, result);
  assert(result.placesEachSecond > (ROOM - 1) * 4 && result.median < 400, "places come late");
  // However busy it was, everyone ends up seeing everyone where they stopped.
  room.forEach((player, i) => player.stand(-1 - i));
  await wait(500);
  const ids = await Promise.all(room.map(({ ready }) => ready.then(({ id }) => id)));
  for (const [i, { seen }] of room.entries()) for (const [j, id] of ids.entries()) if (i !== j) assert.equal(seen.get(id), -1 - j, `player ${i} lost sight of player ${j}`);

  for (const player of [...crowd, ada, bo, cy]) player.leave();
  await wait(1200);
  assert.equal(await people(), 0);
  console.log("Rooms, invites, limits and counting work");
  process.exit(0);
} catch (cause) {
  console.error(Buffer.concat(log) + "\n", cause);
  process.exit(1);
}
