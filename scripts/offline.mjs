// Package the Vite output for file:// and check the static build at the same time.
import assert from "node:assert/strict";
import { existsSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { extname, join, relative, sep } from "node:path";

const read = (file, encoding = "utf8") => readFileSync(join("dist", file), encoding);
const html = read("index.html");
const output = "CU Boulder Sim.html";
const kinds = { ".svg": "image/svg+xml", ".jpg": "image/jpeg", ".webp": "image/webp", ".png": "image/png", ".gz": "application/gzip", ".bin": "application/octet-stream" };
const kind = (file) => kinds[extname(file)] ?? assert.fail("No media type for " + file);
/** Folders whose files the code imports by name. */
const interiorTextures = readdirSync("src/interiors", { recursive: true, withFileTypes: true })
  .filter((entry) => entry.isDirectory() && entry.name === "tex")
  .map((entry) => join(entry.parentPath, entry.name));
const IMPORTED = ["src/surfaces/tex", "src/leeds/interior/tex", "src/ground/tex", ...interiorTextures];
// The front door. The standalone file carries the first picture and the name, and shows the live campus instead of the
// film. The film alone would take it past what a host accepts. Only the hosted site needs the picture of a shared link.
const pictures = ["./mark.svg", "./logo.svg", "./poster.jpg"];
const hosted = ["./loop.mp4", "./share.jpg"].filter((file) => existsSync(join("public", file)));

// Accept only the expected relative Vite entries. A second chunk or an absolute
// URL can work on a dev server while failing from a subdirectory or file://.
function entry(pattern, description) {
  const matches = [...html.matchAll(pattern)];
  assert.equal(matches.length, 1, "Expected one relative " + description);
  return matches[0];
}
const [script, jsPath] = entry(
  /<script type="module"[^>]*src="(\.\/assets\/[\w.-]+\.js)"[^>]*><\/script>/g,
  "module",
);
const [style, cssPath] = entry(
  /<link rel="stylesheet"[^>]*href="(\.\/assets\/[\w.-]+\.css)"[^>]*>/g,
  "stylesheet",
);
const js = read(jsPath);
const css = read(cssPath);
assert.doesNotMatch(css, /@import\b|url\s*\((?!["']?data:)/i, "Handle CSS dependencies before packaging");
for (const file of ["THIRD_PARTY.md", "node_modules/three/LICENSE", "node_modules/three-mesh-bvh/LICENSE"]) {
  assert(js.includes(readFileSync(file, "utf8").trim()), "Missing bundle notice from " + file);
}

// Textures, survey data and the car. Vite adds a hash to each name. Every built file must match its
// source byte for byte, be used by the bundle, and no source may be left out or built twice.
const imported = readdirSync("dist/assets").filter((name) => extname(name) in kinds);
const sources = new Map([["m3.bin", "src/rides/m3.bin"]]);
for (const folder of IMPORTED) {
  for (const name of readdirSync(folder)) if (extname(name) in kinds) {
    assert(!sources.has(name), "Two source assets share a name: " + name);
    sources.set(name, join(folder, name));
  }
}
const built = new Map();
for (const file of imported) {
  const name = file.replace(/-[\w-]{8}(\.\w+)$/, "$1");
  const source = sources.get(name);
  assert(source, "Unexpected build asset " + file);
  assert(!built.has(name), "Built twice: " + name);
  assert(js.includes('"' + file + '"') || js.includes("`" + file + "`"), "Nothing loads " + file);
  assert(readFileSync(join("dist/assets", file)).equals(readFileSync(source)), "Invalid build asset " + file);
  built.set(name, file);
}
assert.deepEqual([...built.keys()].sort(), [...sources.keys()].sort(), "A texture was not built");

// A new public asset or generated chunk needs a packaging decision.
const expected = ["./index.html", jsPath, cssPath, ...pictures, ...hosted, ...imported.map((file) => "./assets/" + file)];
const files = readdirSync("dist", { recursive: true, withFileTypes: true })
  .filter((item) => item.isFile())
  .map((item) => "./" + relative("dist", join(item.parentPath, item.name)).split(sep).join("/"))
  .filter((file) => file !== "./" + output);
assert.deepEqual(files.sort(), expected.sort(), "Unexpected or missing static files");

function embed(file, mime) {
  const bytes = readFileSync(join("dist", file));
  assert(bytes.length && bytes.equals(readFileSync(join("public", file))), "Invalid build asset " + file);
  return "data:" + mime + ";base64," + bytes.toString("base64");
}
const assets = {};
for (const file of imported) assets[file] = "data:" + kind(file) + ";base64," + read("assets/" + file, "base64");

// Check resource tags before inserting the script. Attribution hyperlinks are
// regular user-initiated links and do not fetch anything at startup.
const early = /\s*<link rel="preload"[^>]*>/;
assert.match(html, early);
// The standalone game has no web address. Only remove the exact canonical link for this build.
const address = JSON.parse(readFileSync("package.json", "utf8")).homepage;
const canonical = '<link rel="canonical" href="' + address + '" />';
assert(html.includes(canonical), "The site must name its public address");
const shell = pictures.reduce((page, file) => page.replaceAll(file, embed(file, kind(file))), html.replace(early, "").replace(canonical, ""));
const markup = shell.replace(script, "").replace(style, "");
assert.doesNotMatch(markup, /<(?!a\b)[\w-]+\b[^>]*\s(?:href|src|srcset)\s*=\s*(?!["']data:)/i);
const page = shell
  .replace(style, () => "<style>" + css + "</style>")
  .replace(
    script,
    () =>
      '<script type="application/json" id="local-assets">' +
      JSON.stringify(assets) +
      '</script><script type="module">' +
      js.replace(/<\/script/gi, "<\\/script") +
      "</script>",
  );
writeFileSync(join("dist", output), page);
assert.equal(read(output) === page, true, "Standalone file verification failed");
console.log("Verified relative static files and embedded notices, JS, CSS, images and M3 in dist/" + output);
