// The hooks and the retire tool, tried on a small repository with a pretend GitHub beside it.
import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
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
  for (const path of [".githooks", ".gitignore", "scripts/status.mjs", "scripts/private.mjs", "scripts/retire.mjs", "scripts/hooks.mjs"])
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
