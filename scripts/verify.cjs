// Optional local checks using the separate Playwright WebKit installation.
const chrome = process.env.CHROME_PATH;
const engine = chrome ? require("playwright-core").chromium : require("playwright").webkit;
const assert = require("node:assert/strict");
const path = require("node:path");
const fs = require("node:fs");
const { pathToFileURL } = require("node:url");
const { setTimeout: wait } = require("node:timers/promises");

const build = "dist/CU Boulder Sim.html";
const snapshot = process.argv[3] ?? build;

// Refuse a build older than its source. A file from elsewhere is a chosen
// baseline, so leave that alone.
function freshBuild() {
  if (path.resolve(snapshot) !== path.resolve(build)) return;
  const time = (file) => fs.statSync(file).mtimeMs;
  const sources = ["src", "data/processed", "public"].flatMap((dir) =>
    fs
      .readdirSync(dir, { recursive: true })
      .filter((file) => !/\.test\.ts$|\.DS_Store$/.test(file))
      .map((file) => path.join(dir, file)),
  );
  sources.push("index.html", "vite.config.ts", "THIRD_PARTY.md", "scripts/offline.mjs");
  const newer = sources.filter((file) => fs.statSync(file).isFile() && time(file) > time("dist/index.html"));
  if (time("dist/index.html") > time(build)) newer.push("dist/index.html");
  assert.deepEqual(newer, [], "The build is older than its source. Run npm run offline first.");
}

// Run separate pages at once, a few at a time. One failure must not hide the rest.
async function together(jobs, most = 4) {
  const queue = [...jobs];
  const failures = [];
  const work = async () => {
    for (let job; (job = queue.shift()); )
      await job().catch((error) => {
        console.error("A part failed. The full error comes at the end.", String(error).split("\n")[0]);
        failures.push(error);
      });
  };
  await Promise.all(Array.from({ length: most }, work));
  if (failures.length) throw failures.length > 1 ? new AggregateError(failures) : failures[0];
}

async function verify(browser, url, output) {
  if (process.env.FIRST_VISIT) return require("./firstVisit.cjs")(browser, url, output);
  if (process.env.RECOVERY_ONLY) return require("./recovery.cjs")(browser, url, output, snapshot, together);
  const errors = [];
  const ready = async (page, location, backend) => {
    page.on("pageerror", (e) => {
      console.error(e);
      errors.push(e.message);
    });
    page.on("console", (m) => {
      if (m.type() === "error") {
        console.error(m.text().slice(0, 1500));
        errors.push(m.text().slice(0, 900));
      }
    });
    page.setDefaultTimeout(60000);
    await navigate(page, location, undefined, backend);
  };
  const navigate = async (page, location, shot, backend) => {
    await page.goto(location + "?inspect" + (backend ? "&" + backend : "") + (shot ? "&shot=" + shot : ""));
    await page.waitForFunction(
      () =>
        window.__campusReady || document.querySelector("#loading")?.dataset.failure,
      null,
      { timeout: 120000 },
    );
    assert(await page.evaluate(() => window.__campusReady), errors.join("\n"));
  };
  if (process.env.MOVES_ONLY) {
    const page = await browser.newPage({ viewport: { width: 1366, height: 820 } });
    try {
      await ready(page, url);
      assert.equal(await page.getAttribute("#title h1 img", "alt"), "CU Boulder Sim");
      assert.equal(await page.evaluate(() => document.activeElement.id), "walk");
      assert.doesNotMatch(await page.innerText("body"), /Norlin Quad|Norland Quad/i);
      // What left the title screen is in the menu, also before the first step.
      await page.keyboard.press("Escape");
      await page.click("#menuSkate");
      await page.waitForFunction(() => window.campusRides.state.mode === "skateboard");
      await page.keyboard.down("w");
      await page.waitForFunction(() => window.campusRides.state.skateboard.speed > 1);
      await page.keyboard.press("Space");
      await page.waitForFunction(() => window.campusRides.state.skateboard.airborne);
      await page.keyboard.up("w");
      await page.waitForFunction(() => !window.campusRides.state.skateboard.airborne);
      await page.keyboard.press("x");
      await page.keyboard.press("r");
      await page.keyboard.down("Shift");
      await page.keyboard.down("w");
      await page.waitForFunction(() => window.campusSnapshot().speed > 6.5);
      await page.keyboard.up("w");
      await page.keyboard.up("Shift");
      await page.waitForFunction(() => window.campusSnapshot().speed < 0.01);
      await page.keyboard.press("Escape");
      await page.click("#menuSkate");
      await page.waitForFunction(() => window.campusRides.state.mode === "skateboard");
      assert.deepEqual(errors, []);
      await page.keyboard.press("x");
      await page.keyboard.press("u");
      await page.waitForFunction(() => document.querySelector("#hint").innerText.includes("Dap up"));
      await page.keyboard.press("n");
      await page.waitForFunction(() => document.querySelector("#hint").innerText.includes("Match "));
      const cue = await page.innerText("#hint");
      await page.keyboard.press(cue.includes("Match Heel") ? "2" : cue.includes("Match Bounce") ? "1" : "3");
      await page.waitForFunction(() => document.querySelector("#hint").innerText.includes("In sync"));
      await page.keyboard.press("u");
      await page.waitForFunction(() => !document.querySelector("#hint").innerText.includes("Heel step"));
      assert.deepEqual(errors, []);
      console.log("Title screen, skateboarding, kickflip, sprint and dance off passed.");
    } finally {
      await page.close();
    }
    return;
  }
  if (process.env.BENCHMARK) {
    await require("./benchmark.cjs")(browser, pathToFileURL(path.resolve(snapshot)).href, output, ready, navigate);
    assert.deepEqual(errors, []);
    return;
  }
  const save = (p, name) => p.screenshot({ path: path.join(output, name + ".jpg"), quality: 95 });
  const state = (p) => p.evaluate(() => window.campusSnapshot());
  // The view is drawn on the next frame. The small map follows within 65 ms.
  const drawn = (p) =>
    p.evaluate(async () => {
      const start = performance.now();
      for (let i = 0; i < 3 || performance.now() - start < 100; i++) await new Promise(requestAnimationFrame);
    });
  // Being drawn is not enough: the student must stand inside the picture.
  function standing(pose, x = pose.x, z = pose.z) {
    const inside = pose.headNdc < 1 && pose.feetNdc > -1 && pose.headNdc > pose.feetNdc;
    assert(pose.avatar && inside && pose.triangles > 50000, JSON.stringify(pose));
    assert(Math.hypot(pose.x - x, pose.z - z) < 0.02, JSON.stringify([x, z, pose]));
  }
  // Pass `settle` where the lens is still easing back after a sprint.
  // Watch for the brief peak before sending Space. Under load, press()
  // can return after the student has landed.
  async function jumpAbove(page, height) {
    await Promise.all([
      page.waitForFunction((target) => window.campusSnapshot().jumpHeight > target, height),
      page.keyboard.press("Space"),
    ]);
  }
  async function visit(page, x, z, yaw, pitch = 0.06, settle = 0) {
    await page.evaluate((args) => window.campusVisit(...args), [x, z, yaw, pitch]);
    await (settle ? page.waitForTimeout(settle) : drawn(page));
    const pose = await state(page);
    standing(pose, x, z);
    assert(Math.abs(pose.yaw - yaw) < 0.01 && Math.abs(pose.pitch - pitch) < 0.01, JSON.stringify(pose));
    return pose;
  }
  // Picture name, title, x and z. The district run already has a "fiske" picture.
  const stops = [
    ["quad", "Norlin Quad", -100.75, -1.12],
    ["portico", "Norlin Library", -61, -7],
    ["old-main", "Old Main", -250, -70],
    ["macky", "Macky Auditorium", -163, -58],
    ["umc", "University Memorial Center", -50, 255],
    ["baker", "Baker Hall", 262, 267],
    ["varsity", "Varsity Lake", -280, -102.32],
    ["sewall", "Sewall Hall", -15, -142],
    ["folsom", "Folsom Field", 336, 56],
    ["farrand", "Farrand Field", 316, 284],
    ["rec", "Recreation Center", 116, -81],
    ["c4c", "Center for Community", 496, 427.2],
    ["engineering", "Engineering Center", 583, 151],
    ["events", "CU Events Center", 802, 366],
    ["kittredge", "Kittredge", 498, 653],
    ["law", "Wolf Law", 701, 790],
    ["east", "Aerospace", 2314, -83],
    ["seec", "SEEC", 2366, -86],
    ["village", "Williams Village", 1706, 1144],
    ["cinc", "CINC", 2045, -940],
    ["leeds", "Leeds School of Business", 632, 408],
    ["fiske-stop", "Fiske Planetarium", 588, 567],
    ["lodge", "The Lodge", 1408.4, 598.85],
    ["hill", "University Hill", -458, 100],
    ["sink", "The Sink · 13th Street", -448.2, 10.4],
    ["sigma-nu", "Sigma Nu", -692.75, -96.28],
  ];
  const farther = new Set(["east", "seec", "village", "cinc", "hill", "sink", "sigma-nu"]);
  // The map lists the stops of the other campuses on a tab of their own.
  async function countStops(page) {
    assert.match(await page.locator('#panel [data-visit="game"]').textContent(), /game day/i);
    let count = 0;
    for (const group of ["far", "sights"]) {
      await page.click(`#groups [data-group="${group}"]`);
      count += await page.locator("#stops button").count();
    }
    return count;
  }
  // Pick a stop on the open map, jump there and check that it leads where it says.
  async function goToStop(page, i) {
    const [name, title, x, z] = stops[i];
    await page.click(`#groups [data-group="${farther.has(name) ? "far" : "sights"}"]`);
    await page.click(`#stops [data-id="${name.replace("-stop", "")}"]`);
    await page.click("#jump");
    assert(await page.isHidden("#panel") && await page.isHidden("#walk"));
    await drawn(page);
    assert.equal(await page.locator("#place").textContent(), title);
    const pose = await state(page);
    standing(pose, x, z);
    return pose;
  }
  // Click a place on the plan, given in metres.
  async function clickPlan(page, x, z) {
    await drawn(page);
    const box = await page.locator("#plan").boundingBox();
    const [cx, cz, scale] = (await page.getAttribute("#plan", "data-view")).split(" ").map(Number);
    await page.mouse.click(box.x + box.width / 2 + (x - cx) * scale, box.y + box.height / 2 + (z - cz) * scale);
  }
  async function openSettings(page) {
    await page.click("#home");
    await page.click('#pause [data-screen="settings"]');
  }
  // Pictures of the campus have no tips on them.
  const quiet = require("./quiet.cjs");
  if (process.env.CHAPTERS) {
    const { chapterHouses } = await import("../src/chapterHouses.ts");
    const page = await browser.newPage({ viewport: { width: 1280, height: 800 }, reducedMotion: "reduce" });
    await ready(page, url);
    await page.click("#walk");
    // A core neighbor, an older district building and a City footprint.
    const insides = new Map([["Delta Delta Delta", [-275, 277]], ["Theta Xi", [-540, 51]], ["Phi Kappa Psi", [-607, -235]]]);
    for (const [i, { name, address, x, z, yaw }] of chapterHouses.entries()) {
      await page.click("#map");
      if (!i) {
        await page.fill("#lookup", "Tri Delta");
        assert.equal(await page.textContent("#matches button"), "Delta Delta Delta");
        await page.fill("#lookup", "Greek houses");
        assert.equal(await page.locator("#matches button").count(), chapterHouses.length);
      }
      if (name === "Phi Kappa Psi") for (let zoom = 0; zoom < 3; zoom++) await page.click("#zoomIn");
      for (const term of [name, address]) {
        await page.fill("#lookup", term);
        const results = await page.locator("#matches button").allTextContents();
        assert.equal(results[0], name, term);
        assert.equal(results.filter((title) => title === name).length, 1, term);
      }
      assert(await page.isVisible("#pinDestination"));
      assert(await page.isHidden("#goInside"));
      if (!i) await save(page, "chapter-map");
      if (insides.has(name)) {
        await page.fill("#lookup", "");
        await clickPlan(page, ...insides.get(name));
        assert((await page.textContent("#mapLabel")).startsWith(name + " · "), name);
        if (name === "Phi Kappa Psi") await save(page, "chapter-block");
      }
      await page.click("#jump");
      await drawn(page);
      const pose = await state(page);
      standing(pose, x, z);
      assert(Math.abs(pose.yaw - yaw) < 0.01, name);
      assert.equal(await page.textContent("#place"), name);
      assert.equal(await page.textContent("#nearby"), name);
      await save(page, "chapter-" + i);
      console.log(i, name, pose.x, pose.z, pose.backend);
    }
    await page.close();
    assert.deepEqual(errors, []);
    return;
  }
  if (process.env.CROSS_CAMPUS) {
    const page = await browser.newPage();
    await ready(page, pathToFileURL(path.resolve(snapshot)).href);
    const ground = await page.evaluate(() => window.campusGround());
    if (process.env.EXPORT_GROUND) fs.writeFileSync(path.join(output, "scene.json"), JSON.stringify(ground));
    await page.close();
    const { loop, everyBuilding } = await import("./cross-campus.mjs");
    const write = (name, walks) =>
      fs.writeFileSync(path.join(output, name + ".json"), JSON.stringify(walks, null, 2));
    const jobs = [async () => write("walk", await loop(ground))];
    if (process.env.EVERY_BUILDING) jobs.push(async () => write("buildings", await everyBuilding(ground)));
    await together(jobs, process.env.SERIAL ? 1 : 4);
    assert.deepEqual(errors, []);
    return;
  }
  if (process.env.DISTRICTS) {
    const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, reducedMotion: "reduce" });
    await ready(page, pathToFileURL(path.resolve(snapshot)).href);
    await page.click("#walk");
    await page.click("#map");
    await save(page, "local");
    await page.click("#mapScale");
    await save(page, "all");
    await page.click(".close");
    // Hide the minimap from the Settings panel here, and bring it back with H below.
    await openSettings(page);
    await page.uncheck("#set-labels");
    await page.click(".close");
    assert(await page.isHidden("#bearing") && await page.isHidden("#radarButton"));
    await page.click("#map");
    assert.equal(await countStops(page), stops.length);
    await page.click(".close");
    for (const [i, [id]] of stops.entries()) {
      await page.click("#map");
      const pose = await goToStop(page, i);
      console.log(id, pose.x, pose.z, pose.y, pose.triangles);
      await save(page, id);
      if (id === "sink") {
        // Start exactly where the map puts the player. Cross to the west shops, then follow 13th to College.
        await page.keyboard.down("w");
        await page.waitForFunction(() => window.campusSnapshot().x < -465);
        await page.keyboard.up("w");
        await save(page, "sink-approach");
        await page.keyboard.down("s");
        await page.waitForFunction(() => window.campusSnapshot().x > -459);
        await page.keyboard.up("s");
        // A quarter turn left at the default mouse sensitivity.
        await page.mouse.move(950, 400);
        await page.mouse.down();
        await page.mouse.move(501, 400);
        await page.mouse.up();
        await page.keyboard.down("Shift");
        await page.keyboard.down("w");
        await page.waitForFunction(() => window.campusSnapshot().z > 149);
        await page.keyboard.up("w");
        await page.keyboard.up("Shift");
        const corner = await state(page);
        standing(corner);
        assert(Math.abs(corner.x + 457) < 4, JSON.stringify(corner));
        await save(page, "13th-at-college");
        console.log("Walked from the map stop to The Sink and along 13th to College.", corner.x, corner.z);
      }
      if (id === "sigma-nu") {
        await page.keyboard.press("q");
        await page.waitForFunction(() => window.campusParts.world.scene.getObjectByName("Ceremonial sword")?.position.y > 1.4);
        await save(page, "salute");
        await page.click("#map");
        await page.click('#groups [data-group="far"]');
        await page.click('#stops [data-id="sigma-nu"]');
        await page.click("#goInside");
        await drawn(page);
        standing(await state(page), -695.2, -115.09);
        await page.keyboard.down("w");
        await page.waitForFunction(() => window.campusSnapshot().x > -694);
        await page.keyboard.up("w");
        await page.keyboard.press("f");
        await page.waitForFunction(() => document.querySelector("#hint").innerText.includes("crowd goes wild"));
        await save(page, "chapter-room");
      }
    }
    for (const [name, x, z, yaw, pitch] of [
      ["engineering-passage", 796, 156, 1.57, 0.17],
      ["bridge-19", 97, -294, 0, 0.12],
      ["bridge-east", 1714, -305, 0.32, 0.1],
      ["north-main", -213, -100, Math.PI, 0.23],
      ["oblique", -178, -23, 0.78, 0.2],
      ["fiske", 580, 567, -1.57, 0.13],
      ["stearns", 1600, 1107, 0, 0.32],
    ]) {
      await visit(page, x, z, yaw, pitch);
      await save(page, name);
    }
    await page.keyboard.press("h");
    assert(await page.isVisible("#bearing") && await page.isVisible("#radarButton"));
    await page.close();
    assert.deepEqual(errors, []);
    return;
  }
  const meters = async (page) => parseInt(await page.textContent("#destinationMeters"), 10);
  async function pin(page, query, mouse = false) {
    const before = await state(page);
    if (mouse) await page.click("#map");
    else await page.keyboard.press("m");
    await page.fill("#lookup", query);
    if (mouse) {
      await page.locator("#matches button").first().click();
      await save(page, query === "CASE" ? "portable-case" : "portable-lookup");
      await page.click("#pinDestination");
    } else {
      await page.keyboard.press("Enter");
    }
    await page.waitForSelector('#destinationGuide[data-state="walking"]');
    const after = await state(page);
    for (const key of ["x", "z", "yaw", "pitch", "distance"]) assert.equal(after[key], before[key]);
    standing(after);
    assert((await meters(page)) > 0);
  }
  async function guideControls(page) {
    await pin(page, "Norlin Library");
    // The live map uses the playable west door, beyond the survey point.
    const westBearing = Math.atan2(-22.66 - (-100.75), 1.95 - 1.12);
    assert.equal(await meters(page), 78);
    const angle = () =>
      page.locator("#destinationArrow").evaluate((el) => {
        const m = new DOMMatrix(getComputedStyle(el).transform);
        return Math.atan2(m.b, m.a);
      });
    assert(Math.abs((await angle()) - (westBearing - Math.PI / 2)) < 0.01);
    await page.keyboard.down("j");
    await page.waitForFunction(() => window.campusSnapshot().yaw > -1);
    await page.keyboard.up("j");
    const turned = await state(page);
    assert(Math.abs((await angle()) - (turned.yaw + westBearing)) < 0.01);
    await page.click("#radarButton");
    await page.locator("#lookup").press("Shift+Slash");
    assert.equal(await page.inputValue("#lookup"), "?");
    await page.fill("#lookup", "1710 Hillside");
    assert.match(await page.textContent("#mapLabel"), /1710 Hillside/i);
    assert(await page.isVisible("#pinDestination"));
    await page.fill("#lookup", "no such place");
    assert(await page.isHidden("#pinDestination"));
    await page.keyboard.press("Enter");
    assert(await page.isVisible("#plan"));
    await page.fill("#lookup", "UMC");
    await page.click(".close");
    assert.match(await page.textContent("#destinationName"), /Norlin Library/);
    await page.click("#clearDestination");
    assert(await page.isHidden("#destinationGuide"));
    assert.equal((await state(page)).yaw, turned.yaw);
    await pin(page, "C4C");
    assert.match(await page.textContent("#destinationName"), /Center for Community/);
    // Click inside the library footprint, away from its stop.
    await page.click("#map");
    await clickPlan(page, 0, 0);
    assert.match(await page.textContent("#mapLabel"), /Norlin Library/);
    await page.click("#pinDestination");
    assert.match(await page.textContent("#destinationName"), /Norlin Library/);
    assert.equal((await state(page)).yaw, turned.yaw);
    await page.keyboard.press("r");
    assert(await page.locator("#destinationGuide").evaluate((el) => el.hidden));
    assert.equal((await state(page)).yaw, -Math.PI / 2 + 0.008);
    await pin(page, "Norlin Library");
    await page.waitForFunction(() => document.querySelector("#direction").textContent === "E");
    await save(page, "walking");
    console.log("Pin, bearing, search preview, cancel and reset passed.");
  }
  async function norlin(page, prefix) {
    // In the open porch, with the doors close behind the camera.
    await visit(page, -25, -1.95, Math.PI / 2, 0.06, 240);
    await jumpAbove(page, 0.72);
    const pose = await state(page);
    console.log(prefix + "compressed jump", pose.jumpHeight, pose.headNdc, pose.feetNdc);
    standing(pose);
    await save(page, prefix + "door-jump");
    await page.waitForFunction(() => !window.campusSnapshot().airborne);
    for (const x of [-105, -111.1, -117.2]) {
      const frame = await visit(page, x, -1.12, -Math.PI / 2);
      console.log(prefix + "west lawn", x, frame.triangles);
      await save(page, prefix + "lawn" + x);
    }
  }
  async function crossings(page) {
    await visit(page, -280, -102.32, Math.atan2(20.04, 8.96), -0.025);
    await page.keyboard.down("Shift");
    await page.keyboard.down("w");
    await page.waitForFunction(() => window.campusSnapshot().x < -292, null, { timeout: 15000 });
    await save(page, "bridge-run");
    await page.waitForFunction(() => window.campusSnapshot().x < -308, null, { timeout: 13000 });
    await page.keyboard.up("w");
    await page.keyboard.up("Shift");
    await visit(page, -70, -202.5, -Math.PI / 2, 0.02);
    await page.keyboard.down("Shift");
    await page.keyboard.down("w");
    await page.waitForFunction(() => window.campusSnapshot().x > -60, null, { timeout: 12000 });
    await save(page, "through-arch");
    await page.waitForFunction(() => window.campusSnapshot().x > -36, null, { timeout: 15000 });
    await page.keyboard.up("w");
    await page.keyboard.up("Shift");
    console.log("Crossed bridge and entered courtyard", await state(page));
  }
  const districts = [
    ["euclid-lot", 76, 369, 0, 0.03],
    ["duane-door", 279, 51, 3.08, 0.1],
    ["hale", -350.17, -13, 0, 0.28],
    ["ramaley", 73, -2.58, -Math.PI / 2, 0.17],
    ["henderson", -163.04, 232, 0, 0.16],
    ["cristol", -82, 96, 3.25, 0.36],
    ["fountain-court", -83.1, 166, -0.89, 0.04],
    ["cristol-court", -89, 162, -1.19, 0.21],
    ["hale-north", -349.5, -96, Math.PI, 0.29],
    ["cheyenne", 258.25, 339, Math.PI, 0.2],
    ["willard", 362, 388.54, -Math.PI / 2, 0.21],
    ["hallett", 502.44, 370, Math.PI, 0.18],
    ["libby", 383.15, 157, Math.PI, 0.22],
    ["libby-south", 366, 254, -0.37, 0.2],
    ["macky-lot", -92, -92, 0.23, 0.055],
    ["university-edge", -278, -212, 0.17, 0.1],
    ["stadium-drive", 310, -216, -1.57, 0.04],
    ["regent-lot", 185, 424, -2.1, 0.06],
    ["euclid-west", -246, 351, 1.52, 0.06],
    ["college-west", -327, 152, 1.52, 0.06],
    ["broadway-crossing", -128, 284, 2.43, 0.04], // Keep the camera off the trunk at (-126.6, 283.9).
    ["norlin-open", -100.75, -1.12, -Math.PI / 2, 0.06],
    ["norlin-mid", -70, -1.12, -Math.PI / 2, 0.06],
    ["norlin-left", -58, -29, -2, 0.19],
    ["norlin-right", -47, 36, -0.84, 0.15],
  ];
  const additions = [
    ...districts,
    ["music-field", 253, 310, 1.57, 0.125],
    ["music-south", 165, 357, 0.1, 0.32],
    ["music-door", 163, 351, 0.03, 0.39],
    ["music-corner", 204, 357, 1.08, 0.22],
    ["farrand-fence", 365, 297, -1.57, 0.16],
    ["farrand-north", 418, 244, Math.PI, 0.2],
    ["woodbury", -122.5, -35, 0.06, 0.2],
    ["guggenheim", -288.3, 93, 0, 0.19],
    ["hellems", -162.57, 73, Math.PI, 0.12],
    ["hellems-court", -162.57, 166, 0, 0.12],
    ["arts", 37, 193, 0.03, 0.27],
    ["museum", 55.6, 178, -0.43, 0.21],
    ["atlas", 77, 87, -2.36, 0.4],
    ["atlas-north", 120, 78, 2.41, 0.37],
    ["case", 45, 219, -2.94, 0.21],
    ["case-south", 43, 308, 0.05, 0.24],
    ["grandview", -272, -202, 1.19, 0.09],
    ["hillside", -93, -229, -0.5, 0.06],
    ["college", -326, 160, 1.83, 0.07],
    ["fourteenth", -353, 245, -3.08, 0.04],
    ["fifteenth", -246, 372, -3.1, 0.03],
    ["south-broadway", 86, 437, 2.52, 0.08],
    ["east-rim", 516, 4, -1.57, 0.04],
    ["engineering", 531, 49, -1.94, 0.1],
    ["leeds", 533, 322, -1.59, 0.09],
    ["koenig", -364, -138, 1.5, 0.08],
    ["umc-left", -78, 264, -0.58, 0.17],
    ["umc-right", -27, 261, 0.76, 0.15],
    ["umc-close", -59, 245, 0, 0.38],
    ["umc-out", -61, 256, Math.PI, 0.1],
  ];
  // Close the page of a failed part too. Left open, it goes on drawing the campus, and pages that load beside it can time out.
  async function onPage(viewport, check) {
    const page = await browser.newPage({ viewport });
    try {
      await check(page);
    } finally {
      await page.close();
    }
  }
  // Each part of the desktop check gets its own page. `share` is one quarter of a long list.
  const desktop = (part, share) => onPage({ width: 1440, height: 900 }, (page) => desktopPart(page, part, share));
  async function desktopPart(page, part, share) {
    // Even an old room link with a saved preference must stay solo in the production build.
    const sockets = [];
    if (part === "avenue") {
      page.on("websocket", socket => sockets.push(socket.url()));
      await page.addInitScript(() => localStorage.setItem("cu-boulder-sim", JSON.stringify({ settings: { together: true, chat: "everyone" } })));
    }
    await ready(page, url, part === "avenue" ? "room=abc234&together=" + encodeURIComponent(url.replace(/^http/, "ws")) : undefined);
    const mine = (_, i) => i % 4 === share;
    async function closeCamera() {
      await page.keyboard.press("v");
      await page.waitForFunction(() => window.campusSnapshot().distance < 4.1);
    }
    async function approaches(districtsOnly) {
      const doors = [
        ["university-theatre", -215.49, 32, Math.PI, 45.33],
        ["ekeley", -80.47, 101, 0, 89.52],
        ["ketchum", 105, 69.03, Math.PI / 2, 92.04, "x"],
        ["mckenna", -215.6, -90, 0, -106.83], // up the steps and past the door, to the railing
        ["buchanan", -214, 164.88, Math.PI / 2, -225.48, "x"],
        ["muenzinger", 164.87, 44, 0, 30.99],
        ["benson", 441.05, 105, 0, 92.21],
        ["benson-east", 468, 77.54, Math.PI / 2, 456.16, "x"],
        ["benson-north", 440.78, 51, Math.PI, 64.18],
        ["jila", 172, 221.73, -Math.PI / 2, 184.53, "x"],
        ["hale", -350.17, -34, 0, -44.17],
        ["ramaley", 84, -2.58, -Math.PI / 2, 94.47, "x"],
        ["henderson", -162.3, 219, 0, 205.14],
        ["cristol", -79.96, 96, Math.PI, 107.99],
        ["libby", 381.2, 173, Math.PI, 190.78],
        ["willard", 373, 388.54, -Math.PI / 2, 384.99, "x"],
        ["hallett", 502.44, 387, Math.PI, 400.75],
        ["cheyenne", 256.6, 360, Math.PI, 376.78],
        ["trumbo", -89, 154.74, -Math.PI / 2, -79.65, "x"],
        ...(districtsOnly
          ? []
          : [
              ["woodbury", -125.61, -35, 0, -54.7],
              ["guggenheim", -287.5, 90, 0, 66.52],
              ["hellems", -162.57, 77, Math.PI, 123.42],
              ["theatre", -162, 169, 0, 159.33],
              ["imig", 159.72, 350, 0, 339.97],
              ["farrand-hall", 364, 298.08, -Math.PI / 2, 377.58, "x"],
              ["atlas", 92.62, 96, Math.PI, 101.38],
              ["case", 38, 289, 0, 276.32], // up the steps, beside the way into the plaza
              ["umc", -57.6, 250, 0, 235.98], // under the open arches, to the doors
              ["balch", 250.19, -10, 0, -38.28],
              ["baker", 258.5, 250, 0, 222.26],
              ["c4c", 502.5, 426, Math.PI, 460.71],
            ]),
      ];
      for (const [id, x, z, yaw, end, axis = "z"] of doors.filter(mine)) {
        await visit(page, x, z, yaw, 0.12);
        await page.keyboard.down("Shift");
        await page.keyboard.down("w");
        await page
          .waitForFunction(
            ([axis, target]) => Math.abs(window.campusSnapshot()[axis] - target) < 0.15,
            [axis, end],
            {
              timeout: 14000,
            },
          )
          .catch(async (error) => {
            console.error("Approach", id, await state(page));
            throw error;
          });
        await page.waitForTimeout(300);
        await page.keyboard.up("w");
        await page.keyboard.up("Shift");
        const stop = await state(page);
        console.log("Entry", id, stop.x, stop.z, stop.y);
        assert(Math.abs(stop[axis] - end) < 0.11 && Math.abs(axis === "z" ? stop.x - x : stop.z - z) < 0.25);
        await save(page, "arrival-" + id);
        if (
          [
            "university-theatre",
            "ekeley",
            "ketchum",
            "mckenna",
            "buchanan",
            "muenzinger",
            "benson",
            "benson-east",
            "benson-north",
            "jila",
            "hale",
            "ramaley",
            "henderson",
            "cristol",
            "libby",
            "willard",
            "hallett",
            "cheyenne",
            "c4c",
            "baker",
            "umc",
            "imig",
            "farrand-hall",
            "atlas",
            "case",
          ].includes(id)
        ) {
          if (["buchanan", "hale", "ramaley", "willard", "hallett", "umc"].includes(id)) {
            // Under a low roof the camera looks over a shoulder. A few steps on, the whole student is in the picture.
            await page.evaluate((args) => window.campusVisit(...args), [stop.x, stop.z, yaw - Math.PI, 0.06]);
            await page.waitForTimeout(240);
            await save(page, "shoulder-" + id);
            await page.keyboard.down("w");
            await page.waitForFunction(([x, z]) => { const p = window.campusSnapshot(); return Math.hypot(p.x - x, p.z - z) > 4.5; }, [stop.x, stop.z]);
            await page.keyboard.up("w");
          } else await visit(page, stop.x, stop.z, yaw - Math.PI, 0.06, 240);
          await jumpAbove(page, 0.72);
          standing(await state(page));
          await save(page, "reverse-" + id);
        }
      }
    }
    if (part === "doors") {
      if (process.env.APPROACHES) await page.click("#walk");
      else await closeCamera();
      await approaches(!!process.env.APPROACHES);
      return;
    }
    async function tour() {
      if (await page.locator("#walk").isVisible()) await page.click("#walk");
      await quiet(page);
      await page.mouse.move(1, 1);
      const detailViews = [
        ["university-theatre", -215.49, 24, 3.14, 0.25],
        ["ekeley", -75, 103, 0.35, 0.33],
        ["ekeley-north", -80, 6, Math.PI, 0.16],
        ["ketchum", 116, 69.03, Math.PI / 2, 0.22],
        ["ketchum-north", 54.3, 32, Math.PI, 0.19],
        ["mckenna", -203, -101.44, 1.57, 0.25],
        ["mckenna-south", -241, -81, -0.1, 0.19],
        ["buchanan", -204, 154, 2.0, 0.23],
        ["muenzinger", 164.87, 57, 0, 0.23],
        ["muenzinger-west", 114.5, 43, -0.6, 0.29],
        ["gold", 266, 24, 1.23, 0.21],
        ["gold-south", 226, 47, 0, 0.31],
        ["porter", 144, -61, Math.PI, 0.24],
        ["bioscience", 186, -1, 0.34, 0.36],
        ["benson", 441.05, 116, 0, 0.29],
        ["benson-east", 484, 77.54, Math.PI / 2, 0.17],
        ["benson-north", 440.78, 37, Math.PI, 0.2],
        ["jila", 159, 224, -1.26, 0.25],
        ["jila-east", 236, 137, 1.64, 0.32],
        ["bluff", 196, -243, 0.11, -0.07],
        ["hillside-east", -163, -233, -0.93, 0.035],
        ["se-plan", 427, 439, -2.94, 0.04],
        ["hill-block", -345, 350, 1.55, 0.08],
        ["broadway-south", -14, 449, 3.0, 0.07],
        ["lake-west", -354, -128, 1.67, 0.05],
        ["study", -82, 10, -1.24, -0.08],
        ["west-green", -109, -1.12, Math.PI / 2, 0.01],
        ["east-green", -100.75, -1.12, -Math.PI / 2, 0.06],
        ["farrand-green", 316, 284, -1.75, 0.06],
        ["mckenna-gallery", -218, -123, Math.PI / 2, 0.23],
        ["theatre-arches", -215.49, 29, Math.PI, 0.34],
        ["readers", -79.2, 6.4, -1.95, -0.16],
        ["field-day", 319, 318, 1.65, 0.02],
      ];
      const poses = [
        ["rec", 116, -81, 0.6, 0.11],
        ["rec-front", 106, -85, 0, 0.14],
        ["balch", 250, -6, 0, 0.12],
        ["bronze", 268, 27, 0.24, 0.05],
        ["pool", 77, -103, 0.2, 0.02],
        ["baker-court", 258.5, 241, 0, 0.19],
        ["baker-entry", 258.5, 230, 0, 0.23],
        ["c4c", 496, 427.2, -2.88, 0.31],
        ["c4c-west", 469, 431.5, -2.1, 0.22],
        ["c4c-door", 502, 437, Math.PI, 0.24],
        ["franklin", 495, 30, 0, 0.045],
        ["practice", 511, -37, -0.07, 0.19],
        ["champions", 462, -125, 0.63, 0.32],
        ["broadway", -251, 200, -2.5, 0.05],
        ["hill", -203, 325, 0.6, 0.07], // Clear of the surveyed trunk at (-200.8, 324.9).
        ["vac", 36, 184, 0.13, 0.21],
        ["duane", 275, 43, 2.7, 0.39],
        ["gamow", 250, 0, -3.02, 0.36],
        ["ekel", -80, 99, 0, 0.16],
        ["eaton", -82, -22, 0.18, 0.23],
        ["math", 483, 111, -1.57, 0.15],
        ["varsity", -280, -102.32, 1.15034, -0.025],
        ["shore", -285, -145, 2.91, 0.02],
        ["lake", -303, -95, -0.55, -0.03],
        ["sewall", -15, -142, 0, 0.09],
        ["passage", -70, -202.5, -Math.PI / 2, 0],
        ["court", -34, -202.5, -Math.PI / 2, 0.1],
        ["folsom", 336, 79, 0, 0.32],
        ["gates", 336, 45, 0, 0.3],
        ["southwest", 266, 38, -0.67, 0.15],
        ["farrand", 316, 284, -1.75, 0.06],
        ["hall", 370, 301, -Math.PI / 2, 0.13],
        ["macky", -162, -100, 0, 0.21],
        ["umc", -59, 260, 0.1, 0.13],
        ["baker", 258, 245, 0, 0.15],
        ["fountain", -22.6, -158, 0, 0.13],
        ["south-terrace", -62, 250, 0, 0.13],
        ["east-stand", 460, -73, 1.57, 0.32],
        ["north", -57, -70, -2.2, 0.09],
        ["south", -49, 31, -1.3, 0.08],
      ];
      const views = process.env.CAMPUS
        ? detailViews
        : process.env.EXTRA
          ? additions
          : [...poses, ...additions, ...detailViews];
      for (const [id, x, z, yaw, pitch] of views.filter(mine)) {
        const pose = await visit(page, x, z, yaw, pitch);
        console.log(id, pose.x, pose.z, pose.y, pose.draws, pose.triangles);
        await save(page, "walk-" + id);
      }
    }
    // Continuous run on the sidewalk south of Franklin Field. The walker
    // must cross several tree and lighting zones without catching an edge.
    async function avenueRun() {
      await visit(page, 500, 39.5, Math.PI / 2, 0.095);
      await page.keyboard.down("Shift");
      await page.keyboard.down("w");
      await page.waitForFunction(() => window.campusSnapshot().x < 445, null, { timeout: 30000 });
      await save(page, "colorado-avenue");
      await page.waitForFunction(() => window.campusSnapshot().x < 363, null, { timeout: 40000 });
      await page.keyboard.up("w");
      await page.keyboard.up("Shift");
      const avenue = await state(page);
      assert(Math.abs(avenue.z - 39.5) < 1.5 && avenue.x < 363);
      console.log("Colorado Avenue run", avenue.x, avenue.z, avenue.speed);
    }
    if (process.env.DETAIL) {
      await page.click("#walk");
      for (const [id, x, z, yaw, pitch] of [
        ["practice", 511, -37, -0.07, 0.19],
        ["champions", 462, -125, 0.63, 0.32],
        ["franklin", 495, 30, 0, 0.045],
        ["umc", -60.56, 239.21, -Math.PI, 0.06],
        ["baker", 258.5, 222.27, -Math.PI, 0.06],
        ["c4c", 502.5, 446.1, 0, 0.06],
        ["terrace", -62, 250, 0, 0.21],
        ["hill", -251, 200, -2.5, 0.05],
      ]) {
        const pose = await visit(page, x, z, yaw, pitch);
        console.log("Detail", id, pose.x, pose.z, pose.draws, pose.triangles);
        if (["baker", "umc", "c4c"].includes(id)) {
          await jumpAbove(page, 0.72);
        }
        await save(page, id);
      }
      return;
    }
    if (process.env.PROFILE || process.env.UMC || process.env.QUAD) {
      await page.click("#walk");
      const routes = process.env.QUAD
        ? Array.from({ length: 4 }, (_, i) => ["quad-" + (i + 1), -100.75, -1.12, -Math.PI / 2, 0.06])
        : process.env.UMC
          ? Array.from({ length: 4 }, (_, i) => ["umc-" + (i + 1), -53, 272, 0.26, 0.155])
          : [
              ["quad", -100.75, -1.12, -Math.PI / 2, 0.06],
              ["west", -44, -1, 1.57, 0.075],
              ["lake", -280, -102.32, 1.15034, -0.025],
              ["field", 316, 284, -1.75, 0.06],
              ["stadium", 336, 79, 0, 0.32],
              ["mall", -53, 272, 0.26, 0.155],
            ];
      for (const [id, x, z, yaw, pitch] of routes) {
        const pose = await visit(page, x, z, yaw, pitch, 240);
        await save(page, "profile-" + id);
        await page.keyboard.down("Shift");
        await page.keyboard.down("w");
        const sample = await page.evaluate(
          () =>
            new Promise((resolve) => {
              const start = performance.now(),
                times = [],
                tris = [];
              let last = start;
              function frame(now) {
                if (now > last) times.push(now - last);
                last = now;
                tris.push(window.campusSnapshot().triangles);
                if (now - start < 5000) return requestAnimationFrame(frame);
                times.sort((a, b) => a - b);
                resolve({
                  frames: times.length,
                  ms: Math.round(now - start),
                  median: times[Math.floor(times.length * 0.5)],
                  p95: times[Math.floor(times.length * 0.95)],
                  p99: times[Math.floor(times.length * 0.99)],
                  over33: times.filter((v) => v > 33).length,
                  meanTriangles: Math.round(tris.reduce((a, b) => a + b) / tris.length),
                });
              }
              requestAnimationFrame(frame);
            }),
        );
        await page.keyboard.up("w");
        await page.keyboard.up("Shift");
        const end = await state(page);
        if (process.env.UMC) {
          assert(Math.hypot(end.x - x, end.z - z) > 23 && end.z > 239);
          await save(page, "arrival-" + id);
        }
        console.log(
          id,
          JSON.stringify({
            draws: pose.draws,
            triangles: pose.triangles,
            ...sample,
            metres: +Math.hypot(end.x - x, end.z - z).toFixed(1),
          }),
        );
      }
      return;
    }
    if (part === "tour") {
      await tour();
      return;
    }
    if (part === "jumps") {
      // Doors stay shut to a ride, so "Go inside" has to end it before the jump.
      await page.click("#walk");
      for (const [key, mode, name, x, z, room] of [
        ["x", "skateboard", "UMC", -80.665, 179.6, "UMC · Atrium"],
        ["b", "board", "Rec Center", 106.7, -100, "Rec Center · Lobby"],
        ["t", "scooter", "Sigma Nu", -695.2, -115.09, "Sigma Nu · Chapter Room"],
      ]) {
        await page.keyboard.press("r");
        await page.keyboard.press(key);
        await page.waitForFunction((mode) => window.campusRides.state.mode === mode, mode);
        await page.click("#map");
        await page.fill("#lookup", name);
        await page.click("#goInside");
        await page.waitForFunction((room) => document.querySelector("#nearby").textContent === room, room);
        standing(await state(page), x, z);
        assert.equal(await page.evaluate(() => window.campusRides.state.mode), undefined);
        await save(page, "inside-from-" + mode);
      }
      // M closes the map, also right after a click on it.
      await page.keyboard.press("r");
      await page.click("#map");
      await clickPlan(page, 285, 307);
      assert((await page.textContent("#mapLabel")).startsWith("Farrand Field · "));
      await page.keyboard.press("m");
      assert(await page.isHidden("#panel"));
      // Enter on Leave closes photo mode. A picture after a jump has the title of the jump, not the name of the hall next door.
      await page.click("#map");
      await page.fill("#lookup", "Cristol");
      await page.click("#jump");
      // The browser tells the game a moment later that the map is closed, and then the campus has the keys again. Nobody types faster than that.
      await wait(200);
      await page.keyboard.press("p");
      await page.focus("#leavePhoto");
      await page.keyboard.press("Enter");
      assert(await page.isHidden("#photoBar") && await page.isHidden("#panel"));
      await page.keyboard.press("p");
      await page.keyboard.press("p");
      await page.waitForSelector("#save");
      assert.equal(await page.getAttribute("#save", "download"), "CU Boulder Sim - Cristol Chemistry and Biochemistry.png");
      console.log("Go inside from a ride, closing the map, leaving photo mode and the title of a picture passed.");
      return;
    }
    if (part === "avenue") {
      await closeCamera();
      await avenueRun();
      assert.deepEqual(sockets, []);
      assert(await page.evaluate(() => !window.campusTogether && window.campusShared.me === 0));
      // The release has no rooms, chat, student editor, tours or flight.
      const left = await page.evaluate(() =>
        ["#set-together", "#set-chat", "#chat", "#designStudent", "#studio", '[data-screen="studio"]', "#aerial", "#menuOverview", "#historicTour", "#southTour"]
          .filter((name) => document.querySelector(name)));
      assert.deepEqual(left, [], "The release still has parts that were taken out");
      assert.doesNotMatch(await page.textContent("#keys"), /other players|say a phrase/);
      console.log("Solo play, saved settings and old room links passed.");
      await page.goto(url + "?shot=west");
      await page.waitForFunction(() => window.__campusReady);
      await save(page, "west");
      return;
    }
    const initial = await state(page);
    console.log("Start", initial);
    standing(initial, -100.75, -1.12);
    assert(initial.x === -100.75);
    assert.equal(await page.title(), "CU Boulder Sim");
    const welcome = await page.evaluate(() => {
      const name = document.querySelector("#title h1 img");
      return {
        name: name?.naturalWidth > 0 && name.alt,
        play: document.querySelector("#title #walk")?.textContent,
        focus: document.activeElement.id,
        maker: document.querySelector("#title footer span")?.textContent,
      };
    });
    assert.deepEqual(welcome, { name: "CU Boulder Sim", play: "Play", focus: "walk", maker: "Unofficial fan project by Jack Long" });
    await save(page, "start");
    await guideControls(page);
    await page.keyboard.down("Shift");
    await page.keyboard.down("w");
    const timing = await page.evaluate(
      () =>
        new Promise((resolve) => {
          const times = [];
          let last = performance.now();
          const start = last;
          function sample(now) {
            if (now > last) times.push(now - last);
            last = now;
            if (now - start < 2400) return requestAnimationFrame(sample);
            times.sort((a, b) => a - b);
            resolve({
              frames: times.length,
              elapsed: Math.round(now - start),
              median: times[Math.floor(times.length * 0.5)],
              p95: times[Math.floor(times.length * 0.95)],
              p99: times[Math.floor(times.length * 0.99)],
            });
          }
          requestAnimationFrame(sample);
        }),
    );
    console.log("Moving frame intervals (ms)", timing);
    await page.waitForFunction(() => window.campusSnapshot().x > -83);
    assert((await state(page)).speed > 5);
    assert((await meters(page)) < 62);
    await save(page, "run");
    await page.waitForFunction(() => window.campusSnapshot().x > -39);
    await page.keyboard.up("w");
    await page.keyboard.up("Shift");
    await page.waitForFunction(() => window.campusSnapshot().speed === 0);
    const foot = await state(page);
    await save(page, "steps");
    await page.keyboard.down("w");
    await page.waitForSelector('#destinationGuide[data-state="arrived"]', { timeout: 10000 });
    await save(page, "arrived");
    await page.waitForFunction(() => window.campusSnapshot().x > -23.58);
    await page.keyboard.up("w");
    await page.waitForFunction(() => window.campusSnapshot().speed === 0);
    const door = await state(page);
    console.log("Approach", foot.x, foot.y, "Door", door.x, door.y);
    // Nothing stops the walker in the open door, so a slow frame takes them a little further in. The steps rise 0.96 m in the scan.
    assert(door.x < -22.9 && door.y - foot.y > 0.9);
    await save(page, "door");
    await page.waitForSelector("#destinationGuide", { state: "hidden", timeout: 6000 });
    console.log("Norlin walk, distance and arrival passed.");
    if (process.env.GUIDE_ONLY) return;
    await page.keyboard.press("m");
    await page.waitForSelector("#plan");
    await save(page, "map");
    await page.fill("#lookup", "UMC");
    await page.waitForFunction(() =>
      document.querySelector("#mapLabel").textContent.includes("University Memorial Center"),
    );
    await save(page, "lookup");
    const codes = require("../data/processed/boulder/codes.json");
    const misses = await page.evaluate((entries) => {
      const field = document.querySelector("#lookup");
      return entries.filter(([code, name]) => {
        field.value = code.toLowerCase();
        field.dispatchEvent(new Event("input"));
        return document.querySelector("#matches button")?.textContent !== name;
      });
    }, Object.entries(codes));
    assert.deepEqual(misses, []);
    console.log("Building code lookups", Object.keys(codes).length);
    for (const [term, name] of [
      ["Varsity Bridge", "Varsity Lake"],
      ["Sewall Hall", "Sewall Hall"],
      ["stadium", "Folsom Field"],
      ["Farrand Field", "Farrand Field"],
      ["CINC", "Center for Innovation and Creativity"],
      ["ECOT", "Engineering Center Office Tower"],
      ["SEEC", "Sustainability, Energy and Environment Community"],
      ["Williams Village East", "Onizuka Hall"],
      ["C4C", "Center for Community"],
      ["Rec Center", "CU Student Recreation Center"],
      ["Buff Pool", "Buff Pool"],
      ["bronze", "Monarch of the Plains"],
      ["Gamow", "Duane Physics"],
      ["Franklin", "Franklin Field"],
      ["VAC", "Visual Arts Complex"],
      ["Balch", "Balch Fieldhouse"],
      ["LASP", "Duane D-Wing"],
      ["Mary Rippon", "Mary Rippon Outdoor Theatre"],
      ["Warner Imig", "Imig Music"],
      ["CASE", "The Center for Academic Success"],
      ["ATLAS", "ATLAS Center"],
      ["Guggenheim", "Guggenheim Geography"],
      ["Farrand Hall", "Farrand Hall"],
      ["Trumbo", "Dalton Trumbo Fountain Court"],
      ["Cheyenne-Arapaho", "Cheyenne Arapaho Hall"],
      ["HEND", "Museum of Natural History"],
      ["Ramaley Hall", "Ramaley Biology"],
      ["Koenig", "Koenig Alumni Center"],
      ["University Theatre", "University Theatre"],
      ["Ekeley", "Ekeley Sciences Building"],
      ["Ketchum", "Ketchum Arts and Sciences"],
      ["McKenna", "McKenna Languages"],
      ["Buchanan", "Lucile Berkeley Buchanan"],
      ["JILA", "Joint Institute for Lab Astrophysics"],
      ["Porter", "Porter Biosciences"],
      ["Muenzinger", "Muenzinger Psychology"],
      ["Gold", "Gold Biosciences"],
      ["Benson", "Benson Earth Sciences"],
    ]) {
      await page.fill("#lookup", term);
      const result = await page.locator("#mapLabel").textContent();
      assert(result.includes(name), term + " matched " + result);
    }
    await page.fill("#lookup", "");
    assert.equal(await countStops(page), stops.length);
    for (const [i, [id]] of stops.entries()) {
      if (i) await page.click("#map");
      await goToStop(page, i);
      await save(page, id);
      console.log(id, await page.locator("#place").textContent());
    }
    await page.click("#map");
    // Go back to the quad, then jump to the library from its marker on the plan.
    await goToStop(page, 0);
    await page.click("#map");
    await clickPlan(page, -61, -7);
    await page.click("#jump");
    assert.equal(await page.locator("#place").textContent(), "Norlin Library");
    await page.keyboard.press("v");
    await page.waitForFunction(() => window.campusSnapshot().distance < 4.1);
    await save(page, "close");
    await page.keyboard.press("r");
    await page.waitForFunction(() => window.campusSnapshot().distance > 6);
    await page.mouse.move(520, 380);
    await page.mouse.down();
    await page.mouse.move(650, 410);
    await page.mouse.up();
    assert(Math.abs((await state(page)).yaw - initial.yaw) > 0.2);
    await jumpAbove(page, 0.5);
    await page.waitForFunction(() => !window.campusSnapshot().airborne);
    await page.keyboard.press("r");
    // The first P hides the interface and the second takes the picture.
    await page.keyboard.press("p");
    assert(await page.isHidden("header") && await page.isHidden("#dock") && await page.isVisible("#take"));
    await page.keyboard.press("p");
    await page.waitForSelector("#save");
    assert(
      await page
        .locator("#save")
        .evaluate((e) => e.href.startsWith("data:image/png") && e.href.length > 100000),
    );
    await save(page, "postcard");
    const downloadPromise = page.waitForEvent("download");
    await page.click("#save");
    const download = await downloadPromise;
    assert.equal(download.suggestedFilename(), "CU Boulder Sim - Norlin Quad.png");
    await download.saveAs(path.join(output, "postcard.png"));
    await page.click("#resume");
    await page.click("#help");
    await save(page, "controls");
    await page.click(".close");
    await openSettings(page);
    await page.click("#viewMode");
    await page.click(".close");
    await page.waitForFunction(() => window.campusSnapshot().distance < 4.1);
    await norlin(page, "");
    await crossings(page);
    // An open entrance lets a runner in, and the wall beside it stops them.
    const charge = async (x, from, line) => {
      await visit(page, x, from, 0, 0.18);
      await page.keyboard.down("Shift");
      await page.keyboard.down("w");
      await page.waitForFunction((line) => window.campusSnapshot().z < line, line, { timeout: 12000 });
      await page.waitForTimeout(360);
      await page.keyboard.up("w");
      await page.keyboard.up("Shift");
      return state(page);
    };
    // The middle gate on Folsom's south side.
    const gate = await charge(336, 46, 30);
    assert(gate.y > -7.9, `the gate leads to the concourse, not to ${gate.y}`);
    const barrier = await charge(344, 46, 33);
    assert(barrier.z > 32 && barrier.z < 33, `the wall let the runner reach ${barrier.z}`);
    console.log("Stadium stop", barrier.x, barrier.z);
    // The Recreation Center's doors open by themselves onto its lobby.
    const lobby = await charge(106.7, -81, -100);
    await page.waitForFunction(() => document.querySelector("#nearby").textContent === "Rec Center · Lobby");
    const front = await charge(112, -88, -97.6);
    assert(Math.abs(front.z + 97.77) < 0.11, `the wall let the runner reach ${front.z}`);
    console.log("Recreation Center lobby and wall", lobby.z, front.z);
    console.log("Desk movement, zoom, jump, collision, map search and postcard passed.");
  }
  // The standalone file, with the mouse, and with every request to the web blocked.
  const portableCheck = () => onPage({ width: 1280, height: 800 }, portablePart);
  async function portablePart(page) {
    assert(fs.existsSync(snapshot));
    await page.route(/^https?:/, (route) => route.abort());
    page.on("request", (r) => {
      if (/^https?:/.test(r.url())) errors.push(r.url());
    });
    await ready(page, pathToFileURL(path.resolve(snapshot)).href);
    assert.equal(await page.title(), "CU Boulder Sim");
    await save(page, "portable");
    await page.click("#walk");
    // The parked scooter can own the hint without hiding the other rides.
    await page.getByRole("button", { name: "Z Rides" }).waitFor();
    await page.keyboard.press("Slash");
    assert(await page.isHidden("#panel"));
    await page.keyboard.press("Shift+Slash");
    assert(await page.isVisible("#keys"), "Pressing ? should open Controls");
    await page.keyboard.press("Escape");
    assert.equal(await page.evaluate(() => document.activeElement.id), "view");
    await page.click("#help");
    const rides = page.locator("#keys section").first();
    assert.deepEqual(await rides.locator("dt").allTextContents(), [
      "Open or close the ride picker", "Jetpack", "Hoverboard", "Bike", "Scooter", "Skateboard", "BMW M3",
    ]);
    assert.deepEqual(await rides.locator("dd").last().locator("kbd").allTextContents(), ["Z", "6"]);
    await page.click("#close");
    // Space right after closing Controls should jump, not reopen the help button.
    assert.equal(await page.evaluate(() => document.activeElement.id), "view");
    await jumpAbove(page, 0.42);
    await save(page, "portable-jump");
    await page.waitForFunction(() => !window.campusSnapshot().airborne);
    await pin(page, "CASE", true);
    await save(page, "portable-guide");
    await page.click("#clearDestination");
    assert(await page.isHidden("#destinationGuide"));
    await pin(page, "Norlin Library", true);
    assert.match(await page.textContent("#destinationName"), /Norlin Library/);
    assert.equal(await meters(page), 78);
    await page.keyboard.down("w");
    await page.waitForFunction(() => window.campusSnapshot().x > -98);
    assert((await meters(page)) < 77);
    await page.waitForFunction(() => window.campusSnapshot().x > -94);
    await page.keyboard.up("w");
    assert((await meters(page)) < 73);
    await page.click("#map");
    await save(page, "portable-map");
    const fit = await page.locator("#panel").evaluate((e) => [e.scrollHeight, e.clientHeight]);
    console.log("Map content, available", fit);
    assert(fit[0] <= fit[1] + 1);
    assert.equal(await countStops(page), stops.length);
    await goToStop(page, 1);
    assert.equal((await state(page)).x, -61);
    assert(await page.locator("#destinationGuide").evaluate((el) => el.hidden));
    console.log("Offline pin, cancel, movement and quick jump passed.");
    await page.keyboard.down("w");
    await page.waitForFunction(() => window.campusSnapshot().x > -60);
    await page.keyboard.up("w");
    await norlin(page, "portable-");
    for (let i = 6; i < 12; i++) {
      await page.click("#map");
      await goToStop(page, i);
      await save(page, "portable-" + stops[i][0]);
    }
    // Click the shortcut, take the car straight from the menu, then mix mouse and keys.
    await page.keyboard.press("r");
    await page.click("#rides");
    await page.getByRole("button", { name: "6 BMW M3" }).click();
    await page.waitForSelector("#driveMeter");
    assert(await page.isHidden("#rides"));
    await page.keyboard.press("e");
    await page.click("#home");
    await page.getByRole("button", { name: "BMW M3 Z then 6" }).click();
    await page.waitForFunction(() => window.campusRides.state.mode === "car");
    await page.keyboard.press("Escape");
    await page.click("#menuRides");
    await page.waitForSelector("#rides");
    await page.keyboard.press("Escape");
    await page.click("#menuRides");
    await page.getByRole("button", { name: "6 BMW M3" }).waitFor();
    await page.keyboard.press("6");
    await page.waitForSelector("#driveMeter");
    await page.keyboard.press("z");
    await page.waitForSelector("#rides");
    // Drive out from Norlin, reset on Colorado Avenue and park the same car.
    await page.keyboard.press("r");
    await page.waitForFunction(() => Math.abs(window.campusSnapshot().x + 100.75) < 1);
    await page.keyboard.press("z");
    await page.keyboard.press("6");
    await page.waitForFunction(() => window.campusRides.state.mode === "car");
    const car = () => page.evaluate(() => window.campusRides.state.car);
    const first = await car();
    assert(first.asphalt && Math.hypot(first.x + 102, first.z + 84) < 20);
    for (const key of ["2", "3", "4"]) await page.keyboard.press(key);
    assert.deepEqual(await car(), first);
    await page.keyboard.press("1");
    await page.waitForFunction(() => window.campusRides.state.car.x > 220);
    const avenue = await car();
    assert(avenue.asphalt && Math.hypot(avenue.x - 255, avenue.z - 50) < 25);
    await page.keyboard.down("w");
    await page.waitForFunction(() => window.campusRides.state.car.speed > 3);
    await page.keyboard.up("w");
    await page.keyboard.press("e");
    await page.waitForSelector("#driveMeter", { state: "hidden" });
    const parked = await car();
    await page.keyboard.press("e");
    await page.waitForSelector("#driveMeter");
    const back = await car();
    assert(Math.hypot(back.x - parked.x, back.z - parked.z) < 0.05);
    console.log("Offline controls and movement passed.");
  }
  const quarters = (part) => [0, 1, 2, 3].map((share) => () => desktop(part, share));
  const { env } = process;
  const jobs = [];
  if (env.PORTABLE_ONLY) jobs.push(portableCheck);
  else if (env.APPROACHES) jobs.push(...quarters("doors"));
  else if (env.DETAIL || env.PROFILE || env.UMC || env.QUAD) jobs.push(desktop);
  else if (env.TOUR || env.EXTRA) jobs.push(...quarters("tour"));
  else if (env.GUIDE_ONLY) jobs.push(desktop);
  else if (env.JUMPS_ONLY) jobs.push(() => desktop("jumps"));
  else {
    jobs.push(desktop, ...quarters("doors"), () => desktop("avenue"), () => desktop("jumps"));
    if (!env.SKIP_TOUR) jobs.push(...quarters("tour"));
    jobs.push(portableCheck);
  }
  await together(jobs, process.env.SERIAL ? 1 : 4);
  assert.deepEqual(errors, []);
}

(async () => {
  const output = path.resolve(process.argv[2] || "checks.local");
  fs.mkdirSync(output, { recursive: true });
  freshBuild();
  const { preview } = await import("vite");
  // Vite takes the next free port when another run holds this one.
  const server = await preview({ preview: { host: "127.0.0.1", port: 5187, open: false } });
  let browser;
  try {
    browser = await engine.launch({
      headless: true, timeout: 90000,
      ...(chrome && { executablePath: chrome, args: ["--enable-gpu", "--allow-file-access-from-files"] }),
    });
    await verify(browser, server.resolvedUrls.local[0], output);
    console.log(engine.name(), browser.version(), "passed", output);
  } catch (error) {
    // Before the browser closes, because that can get stuck.
    console.error(error);
    process.exitCode = 1;
  }
  try {
    // Chrome can quit while its crash handler keeps the pipe open that close() waits for. Every check is over by now,
    // so stop waiting after a while. The result stays as it is.
    if (await Promise.race([browser?.close(), wait(15000, "stuck", { ref: false })])) {
      console.error("The browser did not finish closing in 15 seconds. The checks were already over.");
      process.exit();
    }
  } finally {
    server.httpServer.closeAllConnections();
    server.httpServer.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
