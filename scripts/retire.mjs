// Puts away a finished checkout or branch without losing anything in it.
//
//   npm run retire -- <folder or branch> [name]
//
// Edits and commits that main lacks become the branch archive/<name>, which the pre-push hook keeps on this Mac. Ignored
// files, such as renders and notes, are copied to checks.local/retired/<name>. The checkout goes once every copy matches.
import { execFileSync } from "node:child_process";
import { cpSync, existsSync, lstatSync, mkdtempSync, readdirSync, readFileSync, readlinkSync, realpathSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { basename, dirname, join, resolve, sep } from "node:path";

const options = { encoding: "utf8", maxBuffer: 1 << 28, stdio: ["pipe", "pipe", "pipe"] };
const git = (...args) => execFileSync("git", args, options).trimEnd();
const holds = (...args) => {
  try {
    return git(...args) || "yes";
  } catch {
    return "";
  }
};
const stop = (message) => {
  console.error(message);
  process.exit(1);
};

const [target, given] = process.argv.slice(2);
if (!target) stop("Use npm run retire -- <folder or branch> [name]");
const main = dirname(resolve(git("rev-parse", "--git-common-dir")));
const base = holds("rev-parse", "--verify", "--quiet", "origin/main") ? "origin/main" : "main";
const onMain = (commit) => holds("merge-base", "--is-ancestor", commit, base);

const path = resolve(process.env.INIT_CWD ?? ".", target);
const folder = existsSync(path) && realpathSync(path);
const checkouts = () => git("worktree", "list", "--porcelain")
  .split("\n\n")
  .map((entry) => ({ path: /^worktree (.*)/.exec(entry)[1], branch: /^branch refs\/heads\/(.*)/m.exec(entry)?.[1] }));
const tree = checkouts().find((one) => one.path === folder || one.branch === target);
const branch = tree ? tree.branch : target;
if (tree?.path === main || branch === "main") stop("The main checkout and main stay.");
if (tree && process.cwd() === tree.path) stop("Run this from the main checkout.");
if (!tree && !holds("rev-parse", "--verify", "--quiet", "refs/heads/" + target)) stop(`${target} is neither a checkout nor a branch here.`);

const name = (given ?? branch?.replace(/^(t3|archive)\//, "") ?? basename(tree.path)).replaceAll("/", "-");
const archive = "archive/" + name;
const reopen = `Open it again with git worktree add ../${name} ${archive}`;
/** Points archive/<name> at a commit. Never moves one that exists. */
function keep(commit) {
  if (holds("rev-parse", "--verify", "--quiet", "refs/heads/" + archive)) stop(`${archive} exists already. Give this another name: npm run retire -- ${target} <name>`);
  git("branch", "--no-track", archive, commit);
}

if (!tree) {
  if (branch.startsWith("archive/")) stop(`${branch} is archived already.`);
  const kept = !onMain(branch);
  if (kept) keep(branch);
  git("branch", "-D", branch);
  console.log(kept ? `Kept ${branch} as ${archive}. ${reopen}` : `${branch} was on main already, so only its name is gone.`);
  process.exit(0);
}

// Read the checkout's own index, even if the caller is using a temporary one.
const checkoutEnv = { ...process.env };
delete checkoutEnv.GIT_INDEX_FILE;
const checkout = (...args) => execFileSync("git", ["-C", tree.path, ...args], { ...options, env: checkoutEnv }).trimEnd();
const head = checkout("rev-parse", "HEAD");
const index = () => checkout("ls-files", "--stage", "-z");
const originalIndex = index();
if (checkout("ls-files", "--unmerged", "-z")) stop(`Resolve the conflicts in ${tree.path} before retiring it.`);

// A resolved merge can still have a second parent that exists only in this checkout.
const gitDir = checkout("rev-parse", "--absolute-git-dir");
function checkInUse() {
  const busy = ["locked", "index.lock", "MERGE_HEAD", "CHERRY_PICK_HEAD", "REVERT_HEAD", "BISECT_START", "rebase-apply", "rebase-merge", "sequencer"]
    .find((entry) => existsSync(join(gitDir, entry)));
  if (busy) stop(`${tree.path} is in use (${busy}). Finish that work before retiring it.`);
  const inside = (path) => path === tree.path || path.startsWith(tree.path + sep);
  for (const other of checkouts()) {
    if (other.path === tree.path) continue;
    if (inside(other.path)) stop(`${other.path} is another checkout inside this one. Put that away first.`);
    const modules = join(other.path, "node_modules");
    if (!existsSync(modules) || !lstatSync(modules).isSymbolicLink()) continue;
    if (inside(resolve(other.path, readlinkSync(modules))) || inside(realpathSync(modules)))
      stop(`${other.path} uses node_modules from ${tree.path}. Retire or relink it first.`);
  }
}
checkInUse();

// Save every file Git does not ignore, in an index of its own, so the checkout stays as it is.
const scratch = mkdtempSync(join(tmpdir(), "retire-"));
process.on("exit", () => rmSync(scratch, { recursive: true, force: true }));
const env = { ...process.env, GIT_INDEX_FILE: join(scratch, "index") };
const at = (args, more) => execFileSync("git", ["-C", tree.path, ...args], { ...options, env, ...more }).trimEnd();
function snapshotFiles() {
  at(["read-tree", head]);
  at(["add", "--all"]);
  return at(["write-tree"]);
}
const snapshot = snapshotFiles();
const files = at(["ls-files", "--stage", "-z"]).split("\0").filter(Boolean).map((row) => ({ mode: row.slice(0, 6), id: row.slice(7, 47), path: row.slice(50) }));
const nested = files.find(({ mode }) => mode === "160000");
if (nested) stop(`${nested.path} is a Git repository of its own. Move it out first.`);
const edited = snapshot !== at(["rev-parse", head + "^{tree}"]);

// A staged path is safe if either HEAD or the snapshot already holds its version.
// Compare trees instead of the working directory so a deleted file recreated as untracked counts too.
const differences = (ref) => checkout("diff", "--cached", "--no-renames", "--name-only", "-z", ref, "--").split("\0").filter(Boolean);
const staged = new Set(differences(head));
const lost = differences(snapshot).find((file) => staged.has(file));
if (lost) stop(`The staged version of ${lost} would be lost. Review it in ${tree.path} with git diff --cached before retiring this checkout.`);

// Read every file again and compare it with what was saved.
const plain = files.filter(({ mode }) => mode !== "120000");
const now = at(["hash-object", "--stdin-paths"], { input: plain.map((file) => file.path).join("\n") }).split("\n");
const moved = plain.find(({ id }, i) => id !== now[i]);
if (moved) stop(`${moved.path} changed while it was being saved. Is something still running there?`);

/** Whether two files or folders hold the same bytes. Throws when something is missing. */
function same(a, b) {
  const kind = lstatSync(a);
  if (kind.isSymbolicLink()) return readlinkSync(a) === readlinkSync(b);
  if (kind.isDirectory()) return readdirSync(a).every((entry) => same(join(a, entry), join(b, entry)));
  return readFileSync(a).equals(readFileSync(b));
}
const rebuilt = /(^|\/)(node_modules|dist|\.vite|__pycache__|\.DS_Store)\/?$/;
const privateFiles = () => at(["ls-files", "--others", "--ignored", "--exclude-standard", "--directory", "-z"]).split("\0").filter((file) => file && !rebuilt.test(file));
const ignored = privateFiles();
const saved = (file) => join(main, "checks.local/retired", name, file);
for (const file of ignored) {
  const [from, to] = [join(tree.path, file), saved(file)];
  if (existsSync(to)) stop(`${to} exists already. Give this another name: npm run retire -- ${target} <name>`);
  cpSync(from, to, { recursive: true, preserveTimestamps: true, verbatimSymlinks: true });
}

// Recheck the folder after copying. The real index cannot see late, unstaged edits.
if (snapshotFiles() !== snapshot || privateFiles().join("\0") !== ignored.join("\0"))
  stop(`Files in ${tree.path} changed while saving. The checkout stays.`);
for (const file of ignored)
  if (!same(join(tree.path, file), saved(file))) stop(`${file} did not copy correctly.`);
checkInUse();
if (checkout("rev-parse", "HEAD") !== head || checkout("branch", "--show-current") !== (branch ?? "") || index() !== originalIndex)
  stop(`The commit or staged files in ${tree.path} changed while saving. The checkout stays.`);
const opened = branch?.startsWith("archive/") && !edited; // An archived branch that was opened to look at.
const unique = !opened && (edited || !onMain(head));
if (unique) keep(edited ? git("commit-tree", snapshot, "-p", head, "-m", `Snapshot of ${name} when its checkout was retired`) : head);
git("worktree", "remove", ...(edited ? ["--force"] : []), tree.path);
if (branch && !opened) git("branch", "-D", branch);
console.log(`Removed ${tree.path}. ${unique ? `Its work is in ${archive}. ${reopen}` : "Everything in it was saved already."}`);
if (ignored.length) console.log(`Copied ${ignored.join(", ")} to checks.local/retired/${name}`);
