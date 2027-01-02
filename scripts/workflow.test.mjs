// The hooks, the retire tool and the release script, tried on a small repository with a pretend GitHub beside it.
import assert from "node:assert/strict";
import { execFileSync, spawn, spawnSync } from "node:child_process";
import { chmodSync, cpSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, realpathSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("..", import.meta.url));
const me = "1+someone@users.noreply.github.com";
// Settings of this computer, and of the Git that may be running these tests, stay out of it.
const env = Object.fromEntries(Object.entries(process.env).filter(([name]) => !/^(GIT_|REVIEW_|GITHUB_|INIT_CWD)/.test(name)));
Object.assign(env, { GIT_CONFIG_GLOBAL: "/dev/null", GIT_CONFIG_NOSYSTEM: "1" });

function sandbox(t) {
  const home = realpathSync(mkdtempSync(join(tmpdir(), "workflow-")));
  t.after(() => rmSync(home, { recursive: true, force: true }));
  const game = join(home, "game");
  const git = (...args) => execFileSync("git", args, { cwd: game, env, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] }).trim();
  /** Runs something that may be refused. Gives what it said when it was, and nothing when it went through. */
  const refused = (command, args, cwd = game) => {
    const { status, stderr } = spawnSync(command, args, { cwd, env, encoding: "utf8" });
    return status ? stderr : undefined;
  };
  const write = (path, data, base = game) => {
    mkdirSync(dirname(join(base, path)), { recursive: true });
    writeFileSync(join(base, path), data);
  };
  mkdirSync(game);
  for (const path of [".githooks", ".gitignore", "scripts/status.mjs", "scripts/private.mjs", "scripts/retire.mjs", "scripts/hooks.mjs", "scripts/release.py"])
    cpSync(join(root, path), join(game, path), { recursive: true });
  execFileSync("git", ["init", "--quiet", "--bare", join(home, "github.git")], { env });
  git("init", "--quiet", "--initial-branch=main");
  git("config", "user.name", "Someone");
  git("config", "user.email", me);
  git("add", "--all");
  git("commit", "--quiet", "--message", "Start");
  git("remote", "add", "origin", join(home, "github.git"));
  git("push", "--quiet", "origin", "main");
  execFileSync(process.execPath, ["scripts/hooks.mjs"], { cwd: game, env });
  git("switch", "--quiet", "--create", "area/feature");
  const save = (message = "Change") => {
    git("add", "--all");
    return refused("git", ["commit", "--quiet", "--message", message]);
  };
  const send = (...refs) => refused("git", ["push", "--quiet", "origin", ...refs]);
  const node = (...args) => refused(process.execPath, args);
  return { home, game, git, write, save, send, node, refused };
}
const lines = (n) => "let x = 1;\n".repeat(n);

test("an ordinary branch goes to GitHub", (t) => {
  const { write, save, send } = sandbox(t);
  write("src/a.ts", lines(3));
  write("src/halls/tex/wall.jpg", "\xff\xd8\xff\xe0 JFIF");
  assert.equal(save(), undefined);
  assert.equal(send("area/feature"), undefined);
});

test("a public commit still needs an ordinary branch and approval for Pages", (t) => {
  const { git, send, game } = sandbox(t);
  assert.equal(send("area/feature"), undefined);
  assert.match(send("HEAD:refs/tags/v1"), /stays on this Mac/);
  assert.match(send("HEAD:refs/heads/archive/copy"), /stays on this Mac/);
  assert.match(send("HEAD:refs/heads/gh-pages"), /only after approval/);
  git("branch", "archive/old");
  assert.match(send("archive/old:refs/heads/recovered"), /stays on this Mac/);
  assert.match(send("HEAD:refs/heads/new", "HEAD:refs/tags/v2"), /stays on this Mac/);
  assert.equal(git("ls-remote", "--refs", "origin", "refs/heads/new", "refs/tags/*", "refs/heads/gh-pages", "refs/heads/archive/*", "refs/heads/recovered"), "");
  assert.equal(send(":area/feature"), undefined);
  const approved = git("rev-parse", "HEAD");
  execFileSync("git", ["push", "--quiet", "origin", "HEAD:refs/heads/gh-pages"], {
    cwd: game, env: { ...env, PUBLISH: approved },
  });
  assert.match(send(":gh-pages"), /cannot be deleted/);
  assert.equal(git("ls-remote", "origin", "refs/heads/gh-pages"), approved + "\trefs/heads/gh-pages");
});

test("a private path stays private when its content already exists on GitHub", (t) => {
  const { game, git, write, save, send } = sandbox(t);
  write("docs/buildings/notes.md", readFileSync(join(game, ".gitignore")));
  git("add", "--force", "docs/buildings/notes.md");
  assert.equal(save(), undefined);
  git("rm", "--quiet", "docs/buildings/notes.md");
  assert.equal(save("Remove the copy"), undefined);
  assert.match(send("area/feature"), /docs\/buildings\/notes.md is private/);
});

test("a tracking ref for another remote does not clear a commit for origin", (t) => {
  const { git, write, save, send } = sandbox(t);
  write("private.jpg", "photo");
  assert.equal(save(), undefined);
  git("update-ref", "refs/remotes/other/backup", "HEAD");
  assert.match(send("area/feature"), /private.jpg is a picture outside/);
});

test("fetching from one repository does not clear private work for a different push URL", (t) => {
  const { home, game, git, write, save, send } = sandbox(t);
  const destination = join(home, "public.git");
  git("init", "--quiet", "--bare", destination);
  git("remote", "set-url", "--push", "origin", destination);
  write("private.jpg", "photo");
  assert.equal(save(), undefined);
  git("-C", join(home, "github.git"), "fetch", "--quiet", game, "area/feature:refs/heads/private");
  git("fetch", "--quiet", "origin");
  assert.equal(git("rev-parse", "origin/private"), git("rev-parse", "HEAD"));
  assert.match(send("area/feature"), /private.jpg is a picture outside/);
  assert.equal(git("ls-remote", "--refs", destination), "");
});

test("private files, stray pictures and photographs are held back, also when a later commit removes them", (t) => {
  for (const [path, data, says] of [
    ["docs/buildings/HALE.md", "notes", /private/],
    [".env.local", "KEY=1", /private/],
    ["lobby.jpg", "picture", /picture outside/],
    ["docs/pictures/lobby.jpg", "\xff\xd8\xff\xe1\0\x20Exif\0\0MM Apple", /camera data/],
  ]) {
    const { git, write, save, send } = sandbox(t);
    write(path, data);
    git("add", "--force", path);
    save();
    git("rm", "--quiet", path);
    save("Remove it");
    assert.match(send("area/feature"), says);
  }
});

test("the front door holds its own four files and no other picture or film", (t) => {
  const { git, write, node } = sandbox(t);
  for (const name of ["loop.mp4", "poster.jpg", "share.jpg", "trailer.mp4"]) write("public/" + name, "drawn by the game");
  git("add", "--all");
  assert.equal(node("scripts/private.mjs"), undefined);
  const others = ["public/lobby.jpg", "public/party.mp4", "public/loop.webm", "public/film/loop.mp4", "loop.mp4"];
  for (const path of others) write(path, "picture");
  write("public/share.jpg", "\xff\xd8\xff\xe1\0\x20Exif\0\0MM Apple");
  git("add", "--all");
  const said = node("scripts/private.mjs");
  for (const path of others) assert.ok(said.includes(`${path} is a picture outside`), path);
  assert.match(said, /public\/share\.jpg has camera data/);
});

test("a personal address, a snapshot, a tag and archived work are held back", (t) => {
  const { git, write, save, send } = sandbox(t);
  write("src/a.ts", lines(1));
  save();
  git("branch", "archive/try");
  assert.match(send("archive/try"), /stays on this Mac/);
  assert.match(send("area/feature"), /archived or private work/);
  assert.match(send("HEAD:refs/tags/v1"), /stays on this Mac/);
  git("branch", "-D", "archive/try");
  git("config", "user.email", "someone@example.com");
  write("src/b.ts", lines(1));
  save();
  assert.match(send("area/feature"), /someone@example.com would become public/);
});

test("main and credit lines are refused", (t) => {
  const { git, write, save } = sandbox(t);
  write("src/a.ts", lines(1));
  assert.match(save("Add a\n\nCo-Authored-By: Someone Else <a@b.c>"), /credit line/);
  assert.equal(save("Add a"), undefined);
  git("switch", "--quiet", "main");
  write("src/b.ts", lines(1));
  assert.match(save(), /main only moves through pull requests/);
});

test("a branch stops at twice the review size until a decision is written down", (t) => {
  const { git, write, save, node } = sandbox(t);
  write("src/a.ts", lines(999));
  assert.equal(save(), undefined);
  write("src/b.ts", lines(1));
  assert.match(save(), /1000 lines of code have no decision/);
  assert.match(node("scripts/status.mjs", "--finish"), /Write down what happens/);
  assert.match(node("scripts/status.mjs", "--finish", "later", "why"), /integrate\|split\|defer/);
  assert.equal(node("scripts/status.mjs", "--finish", "defer", "waiting for a photograph"), undefined);
  assert.equal(node("scripts/status.mjs", "--finish"), undefined);
  assert.match(git("config", "branch.area/feature.decision"), /^defer on [\d-]+\|1000\|waiting for a photograph$/);
  assert.equal(save(), undefined);
  // Merging a main that has grown is not this branch's work.
  git("switch", "--quiet", "main");
  write("src/c.ts", lines(3000));
  git("add", "--all");
  git("commit", "--quiet", "--no-verify", "--message", "Grow");
  git("push", "--quiet", "origin", "main");
  git("switch", "--quiet", "area/feature");
  git("merge", "--quiet", "--no-commit", "origin/main");
  assert.equal(save("Merge main"), undefined);
});

test("retiring a checkout keeps its edits, commits and private files", (t) => {
  const { home, game, git, write, refused, node } = sandbox(t);
  const other = join(home, "other");
  git("worktree", "add", "--quiet", "-b", "t3/try", other, "main");
  write("src/a.ts", lines(2), other);
  assert.equal(refused("git", ["-C", other, "add", "--all"]), undefined);
  assert.equal(refused("git", ["-C", other, "commit", "--quiet", "--message", "Try"]), undefined);
  write("src/a.ts", lines(5), other);
  write("src/new file.ts", lines(1), other);
  write("checks.local/notes.txt", "private", other);
  write("dist/index.html", "built", other);
  symlinkSync(join(game, "scripts"), join(other, "node_modules"));
  assert.equal(node("scripts/retire.mjs", other), undefined);
  assert.ok(!existsSync(other));
  assert.equal(git("show", "archive/try:src/a.ts") + "\n", lines(5));
  assert.equal(git("show", "archive/try:src/new file.ts") + "\n", lines(1));
  assert.equal(git("log", "-1", "--format=%s", "archive/try~1"), "Try");
  assert.equal(git("branch", "--list", "t3/try"), "");
  assert.equal(readFileSync(join(game, "checks.local/retired/try/checks.local/notes.txt"), "utf8"), "private");
  assert.ok(!existsSync(join(game, "checks.local/retired/try/dist")));
  assert.ok(existsSync(join(game, "scripts/status.mjs")), "the folder behind node_modules is untouched");
});

test("retiring leaves a staged version alone when the file on disk differs", (t) => {
  const { home, game, git, write, node } = sandbox(t);
  const other = join(home, "other");
  git("worktree", "add", "--quiet", "-b", "t3/try", other, "main");
  const at = (...args) => git("-C", other, ...args);
  const original = readFileSync(join(other, ".gitignore"), "utf8");
  write(".gitignore", "only in the index\n", other);
  at("add", ".gitignore");
  write(".gitignore", original, other);
  write("checks.local/notes.txt", "private", other);
  assert.match(node("scripts/retire.mjs", other), /staged.*\.gitignore/);
  assert.equal(at("show", ":.gitignore"), "only in the index");
  assert.equal(readFileSync(join(other, ".gitignore"), "utf8"), original);
  assert.equal(git("branch", "--list", "archive/try"), "");
  assert.ok(!existsSync(join(game, "checks.local/retired/try")));

  at("restore", "--worktree", ".gitignore");
  write("other.txt", "an unrelated edit", other);
  assert.equal(node("scripts/retire.mjs", other), undefined);
  assert.equal(git("show", "archive/try:.gitignore"), "only in the index");
  assert.equal(git("show", "archive/try:other.txt"), "an unrelated edit");
});

test("retiring protects a staged addition removed from disk and a staged deletion recreated on disk", (t) => {
  const { home, git, write, node } = sandbox(t);
  const other = join(home, "other");
  git("worktree", "add", "--quiet", "-b", "t3/try", other, "main");
  const at = (...args) => git("-C", other, ...args);
  write("new file.ts", "staged only", other);
  at("add", "new file.ts");
  rmSync(join(other, "new file.ts"));
  assert.match(node("scripts/retire.mjs", "t3/try"), /staged.*new file\.ts/);
  assert.equal(at("show", ":new file.ts"), "staged only");
  at("restore", "--staged", "new file.ts");
  at("rm", "--quiet", ".gitignore");
  write(".gitignore", "replacement", other);
  assert.match(node("scripts/retire.mjs", "t3/try"), /staged.*\.gitignore/);
  assert.equal(at("ls-files", ".gitignore"), "");
  assert.equal(readFileSync(join(other, ".gitignore"), "utf8"), "replacement");
});

test("retiring keeps all versions of an unresolved merge in the checkout", (t) => {
  const { home, git, write, save, node, refused } = sandbox(t);
  const other = join(home, "other");
  git("worktree", "add", "--quiet", "-b", "t3/try", other, "main");
  write("src/a.ts", lines(1));
  assert.equal(save(), undefined);
  write("src/a.ts", lines(2), other);
  git("-C", other, "add", "src/a.ts");
  git("-C", other, "commit", "--quiet", "--message", "Other version");
  assert.notEqual(refused("git", ["-C", other, "merge", "area/feature"]), undefined);
  const conflicts = git("-C", other, "ls-files", "--unmerged");
  assert.ok(conflicts.includes("src/a.ts"));
  assert.match(node("scripts/retire.mjs", other), /Resolve the conflicts/);
  assert.equal(git("-C", other, "ls-files", "--unmerged"), conflicts);
});

test("retiring a checkout waits for checkouts that link to its dependencies", (t) => {
  const { home, game, git, node, write } = sandbox(t);
  const owner = join(home, "owner"), client = join(home, "client");
  git("worktree", "add", "--quiet", "-b", "owner", owner, "main");
  git("worktree", "add", "--quiet", "-b", "client", client, "main");
  write("node_modules/example/index.js", "dependency", owner);
  write("checks.local/keep.txt", "local", owner);
  symlinkSync("../owner/node_modules", join(client, "node_modules"));

  assert.match(node("scripts/retire.mjs", owner), /client.*node_modules/);
  assert.equal(readFileSync(join(client, "node_modules/example/index.js"), "utf8"), "dependency");
  assert.ok(!existsSync(join(game, "checks.local/retired/owner")));
  assert.equal(node("scripts/retire.mjs", client), undefined);
  assert.equal(node("scripts/retire.mjs", owner), undefined);
  assert.equal(readFileSync(join(game, "checks.local/retired/owner/checks.local/keep.txt"), "utf8"), "local");
});

test("a cleanly resolved merge still needs to finish before retirement", (t) => {
  const { home, git, node, write, save } = sandbox(t);
  const other = join(home, "other");
  git("worktree", "add", "--quiet", "-b", "other", other, "main");
  write("src/change.ts", lines(1));
  assert.equal(save(), undefined);
  git("-C", other, "merge", "--no-ff", "--no-commit", "area/feature");
  assert.match(node("scripts/retire.mjs", other), /MERGE_HEAD/);
  assert.equal(git("-C", other, "rev-parse", "MERGE_HEAD"), git("rev-parse", "area/feature"));
  assert.equal(git("branch", "--list", "archive/other"), "");
});

// The scratch index first sees the marker when the snapshot has been staged.
// Exercise a concurrent write at that point without depending on a timer.
function duringSnapshot(t, change) {
  const box = sandbox(t);
  const { home, game, git, write } = box;
  const other = join(home, "other");
  git("worktree", "add", "--quiet", "-b", "other", other, "main");
  write("marker", "work in progress", other);
  write(".githooks/post-index-change", `#!/bin/sh
git ls-files --error-unmatch marker >/dev/null 2>&1 || exit 0
[ ! -e ../triggered ] || exit 0
touch ../triggered
${change}
`);
  chmodSync(join(game, ".githooks/post-index-change"), 0o755);
  return { ...box, other };
}

test("retiring keeps a new file written during the snapshot", (t) => {
  const { other, node } = duringSnapshot(t, "echo later > late.txt");
  assert.match(node("scripts/retire.mjs", other), /changed while/);
  assert.equal(readFileSync(join(other, "late.txt"), "utf8"), "later\n");
});

test("retiring sees a checkout linked during the snapshot", (t) => {
  const { other, home, node, write } = duringSnapshot(t, `
unset $(git rev-parse --local-env-vars)
git worktree add --quiet -b client ../client main && ln -s ../other/node_modules ../client/node_modules
`);
  write("node_modules/example/index.js", "dependency", other);
  assert.match(node("scripts/retire.mjs", other), /client.*node_modules/);
  assert.equal(readFileSync(join(home, "client/node_modules/example/index.js"), "utf8"), "dependency");
});

test("retiring never overwrites, never touches main and tidies what is merged", (t) => {
  const { home, game, git, write, node } = sandbox(t);
  const other = join(home, "other");
  git("worktree", "add", "--quiet", "-b", "t3/try", other, "main");
  write("src/a.ts", lines(2), other);
  git("branch", "archive/try", "main");
  assert.match(node("scripts/retire.mjs", other), /exists already/);
  assert.ok(existsSync(join(other, "src/a.ts")));
  assert.match(node("scripts/retire.mjs", game), /stay/);
  assert.match(node("scripts/retire.mjs", "main"), /stay/);
  assert.match(node("scripts/retire.mjs", "nothing"), /neither/);
  assert.equal(node("scripts/retire.mjs", other, "second-try"), undefined);
  assert.equal(git("show", "archive/second-try:src/a.ts") + "\n", lines(2));
  git("branch", "area/merged", "main");
  assert.equal(node("scripts/retire.mjs", "area/merged"), undefined);
  assert.equal(git("branch", "--list", "*merged"), "");
});

test("only an approved, untouched build of main is published, and it can be taken back", async (t) => {
  const { home, game, git, write, save, send, refused } = sandbox(t);
  // A pretend Cloudflare: a folder that is served, and a stand-in for its tool that swaps what is in it.
  const live = join(home, "live");
  mkdirSync(live);
  write("bin/npx", `#!/bin/sh
echo "$@" >> "$LIVE.log"
case "$*" in
  *--dry-run*) ;;
  "wrangler deploy "*) rm -rf "$LIVE.before"; mv "$LIVE" "$LIVE.before"; cp -R site "$LIVE"; echo '{"type":"deploy","targets":["'$ADDRESS'"]}' > "$WRANGLER_OUTPUT_FILE_PATH" ;;
  "wrangler rollback "*) rm -rf "$LIVE"; mv "$LIVE.before" "$LIVE" ;;
esac
`, home);
  chmodSync(join(home, "bin/npx"), 0o755);
  const web = spawn("python3", ["-u", "-m", "http.server", "0", "--bind", "127.0.0.1", "--directory", live], { stdio: ["ignore", "pipe", "ignore"] });
  t.after(() => web.kill());
  // Its first line names the port. The end of that line can arrive by itself.
  const port = await new Promise((done) => web.stdout.on("data", (text) => /port \d+/.test(text) && done(String(text).match(/port (\d+)/)[1])));
  const address = `http://127.0.0.1:${port}`;
  const python = (...args) => refused("env", [`PATH=${home}/bin:${env.PATH}`, `LIVE=${live}`, `ADDRESS=${address}`, "python3", ...args]);
  const release = (...args) => python("scripts/release.py", ...args);
  const pack = () => python("-c", "import sys; sys.path.insert(0, 'scripts'); import release; release.package()");
  const build = (text) => {
    const page = `<meta name="version" content="${git("rev-parse", "HEAD")}">${text}`;
    rmSync(join(game, "dist"), { recursive: true, force: true });
    for (const file of ["index.html", "CU Boulder Sim.html"]) write("dist/" + file, page);
    write("dist/assets/wall-abcdefgh.jpg", text);
    return pack();
  };
  const served = () => (existsSync(join(live, "index.html")) ? readFileSync(join(live, "index.html"), "utf8").split(">")[1] : "nothing");

  git("switch", "--quiet", "main");
  write("package.json", JSON.stringify({ homepage: address + "/" }));
  write(".gitignore", readFileSync(join(game, ".gitignore"), "utf8") + "server/node_modules/\n");
  mkdirSync(join(game, "server/node_modules"), { recursive: true });
  git("add", "--all");
  git("commit", "--quiet", "--no-verify", "--message", "Name the address");
  git("push", "--quiet", "--no-verify", "origin", "main");
  assert.equal(build("first"), undefined);
  assert.equal(release("--publish"), undefined);
  assert.equal(served(), "nothing", "asking what would change publishes nothing");
  assert.equal(release("--publish", "--approved"), undefined);
  assert.equal(served(), "first");
  assert.deepEqual(readdirSync(live).sort(), ["_headers", "assets", "index.html", "version.json"]);
  assert.match(readFileSync(join(live, "_headers"), "utf8"), /^\/\n  Cache-Control: .*, no-transform$/m, "nothing may change the page on its way");
  assert.deepEqual(Object.keys(JSON.parse(readFileSync(join(live, "version.json"))).sha256).sort(), ["assets/wall-abcdefgh.jpg", "index.html"]);
  assert(!existsSync(join(game, "dist/CU-Boulder-Sim.zip")));
  assert.equal(release("--live", "--all"), undefined);
  assert.match(release("--publish", "--approved"), /live already/);
  write("assets/wall-abcdefgh.jpg", "tampered", live);
  assert.match(release("--live", "--all"), /These files differ: assets\/wall/);

  // Leave a sound first release for the rollback check.
  write("assets/wall-abcdefgh.jpg", "first", live);

  build("second");
  write("dist/CU-Boulder-Sim.zip", "left over from an old build");
  assert.match(pack(), /ZIP/);
  build("second");
  write("dist/assets/large.bin", Buffer.alloc(25 * 1024 * 1024 + 1));
  assert.match(pack(), /25 MiB.*large.bin/);
  build("second");
  write("dist/CU Boulder Sim.html", "without its version");
  assert.match(pack(), /does not carry the version/);
  build("second");
  write("dist/index.html", "changed later");
  assert.match(release("--publish", "--approved"), /mismatch/);
  assert.equal(served(), "first");
  build("second");
  assert.equal(release("--publish", "--approved"), undefined);
  assert.equal(release("--rollback"), undefined);
  assert.equal(served(), "second", "asking about going back changes nothing");
  assert.equal(release("--rollback", "--approved"), undefined);
  assert.equal(served(), "first");

  git("switch", "--quiet", "area/feature");
  git("merge", "--quiet", "main");
  write("src/a.ts", lines(1));
  save();
  build("from a branch");
  assert.match(release("--publish", "--approved"), /not from main/);
  assert.equal(served(), "first");
  assert.match(send(`${git("commit-tree", "HEAD^{tree}", "-m", "By hand")}:refs/heads/gh-pages`), /only after approval/);
});

test("live checks compare every address with the staged release", () => {
  execFileSync("python3", ["-B", "scripts/release_test.py"], { cwd: root, env });
});
