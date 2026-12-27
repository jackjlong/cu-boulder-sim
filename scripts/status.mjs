// Where this branch stands against main, and what else has not reached main yet.
//
//   npm run status                                   the whole picture
//   npm run finish -- integrate|split|defer "why"    writes down what happens to this branch
//
// The hooks run it with --commit before each commit and --short after it. GitHub gives it REVIEW_BASE and REVIEW_HEAD.
import { execFile, execFileSync } from "node:child_process";
import { appendFileSync, existsSync, lstatSync, readFileSync, statSync } from "node:fs";
import { homedir } from "node:os";
import { join, resolve } from "node:path";
import { promisify } from "node:util";

/** Added lines of game and tool code that call for a review. At twice this, commits wait for a decision. */
const REVIEW = 500;
const code = /^(src|scripts|server)\/.*\.(?:[cm]?[jt]sx?|py|css|html|sh|wgsl|glsl)$|^[^/]+\.html$/;

const options = { encoding: "utf8", maxBuffer: 1 << 28, stdio: ["ignore", "pipe", "pipe"] };
const git = (...args) => execFileSync("git", args, options).trimEnd();
const ask = (...args) => {
  try {
    return git(...args);
  } catch {
    return "";
  }
};
const rows = (text, by = "\n") => text.split(by).filter(Boolean);
const some = (n, one, many = one + "s") => `${n} ${+n === 1 ? one : many}`;
const stop = (message) => {
  console.error(message);
  process.exit(1);
};

const { REVIEW_BASE, REVIEW_HEAD, GITHUB_ACTIONS, GITHUB_STEP_SUMMARY } = process.env;
const [mode, choice, ...why] = process.argv.slice(2);
const base = REVIEW_BASE || ["origin/main", "main"].find((ref) => ask("rev-parse", "--verify", "--quiet", ref));
if (!base) {
  console.log("There is no main to compare with here. In a Git checkout, run git fetch origin.");
  process.exit(GITHUB_ACTIONS ? 1 : 0);
}
process.chdir(git("rev-parse", "--show-toplevel"));
const branch = ask("branch", "--show-current");
const key = `branch.${branch}.decision`;

/** What was added since the branch left main. Without a head this counts the files as they are now, committed or not. */
function measure(head) {
  const total = { files: 0, code: 0, tests: 0, other: 0, binary: 0, bytes: 0 };
  const add = (path, lines, size) => {
    total.files++;
    if (lines !== "-") total[/\.test\./.test(path) ? "tests" : code.test(path) ? "code" : "other"] += Number(lines);
    else {
      total.binary++;
      total.bytes += size() || 0;
    }
  };
  const fork = git("merge-base", base, head || "HEAD");
  for (const row of rows(git("diff", "--numstat", "--no-renames", "-z", fork, ...(head ? [head] : [])), "\0")) {
    const [lines, , ...path] = row.split("\t");
    const file = path.join("\t");
    add(file, lines, () => (head ? +ask("cat-file", "-s", `${head}:${file}`) : existsSync(file) && lstatSync(file).size));
  }
  if (!head)
    for (const file of rows(git("ls-files", "--others", "--exclude-standard", "-z"), "\0")) {
      const data = lstatSync(file).isFile() ? readFileSync(file) : Buffer.alloc(0);
      add(file, data.subarray(0, 8000).includes(0) ? "-" : data.toString("latin1").split("\n").length - 1, () => data.length);
    }
  return total;
}

const total = measure(REVIEW_HEAD);
let [, decision, at, reason] = /^(.+?)\|(\d+)\|(.*)$/.exec(branch && ask("config", "--get", key)) ?? [];
const howTo = 'npm run finish -- integrate|split|defer "why"';

if (mode === "--commit") {
  if (branch === "main") stop("main only moves through pull requests. Start a branch first: git switch -c area/short-name");
  // While main is being merged in, its lines are not this branch's lines.
  const merging = existsSync(git("rev-parse", "--git-path", "MERGE_HEAD"));
  if (total.code - (at ?? 0) >= 2 * REVIEW && !merging)
    stop(`${total.code - (at ?? 0)} lines of code have no decision yet. Open a pull request, or run ${howTo}, then commit again.`);
  process.exit(0);
}
if (mode === "--finish" && choice) {
  if (!branch || branch === "main") stop("Decisions belong to a branch. Start one with git switch -c area/short-name");
  if (!/^(integrate|split|defer)$/.test(choice) || !why.length) stop(`Use ${howTo}`);
  [decision, at, reason] = [`${choice} on ${new Date().toLocaleDateString("en-CA")}`, total.code, why.join(" ")];
  git("config", "--local", key, [decision, at, reason].join("|"));
}

const [behind, ahead] = git("rev-list", "--left-right", "--count", `${base}...${REVIEW_HEAD || "HEAD"}`).split(/\s+/);
const since = total.code - (at ?? 0);
const report = [
  `${branch || "No branch"} · ${some(ahead, "commit")} ahead of main, ${behind} behind · ${some(total.files, "file")} changed`,
  `Added · ${some(total.code, "line")} of code, ${total.tests} of tests, ${total.other} other · ${some(total.binary, "picture or binary", "pictures or binaries")} (${(total.bytes / 1e6).toFixed(1)} MB)`,
];
if (decision) report.push(`Decision · ${decision}, at ${some(at, "line")} of code: ${reason}`);
const due = since >= REVIEW;
if (due) report.push(`Review now · ${since} lines of code without a decision. Open a pull request, or run ${howTo}`);
console.log(report.join("\n"));
if (GITHUB_STEP_SUMMARY) appendFileSync(GITHUB_STEP_SUMMARY, report.join("  \n") + "\n");
if (due && GITHUB_ACTIONS) console.log("::warning::" + report.at(-1));

/** Every other checkout, and every other branch with work that main lacks. Archived branches are left out on purpose. */
async function elsewhere() {
  // Inside a hook, Git points these at the current checkout.
  const env = Object.fromEntries(Object.entries(process.env).filter(([name]) => !name.startsWith("GIT_")));
  const run = async (...args) => (await promisify(execFile)("git", args, { env, maxBuffer: 1 << 28 })).stdout.trimEnd();
  const trees = rows(git("worktree", "list", "--porcelain"), "\n\n").map((entry) => ({
    path: /^worktree (.*)/.exec(entry)[1],
    name: /^branch refs\/heads\/(.*)/m.exec(entry)?.[1],
  }));
  const out = new Set([branch, ...trees.map(({ name }) => name)]);
  const loose = rows(ask("branch", "--format=%(refname:short)", "--no-merged", base)).filter((name) => !out.has(name) && !/^archive\/|^\(/.test(name));
  const others = [...trees.filter(({ path }) => path !== process.cwd()), ...loose.map((name) => ({ name }))];
  return Promise.all(
    others.map(async ({ path, name = "no branch" }) => {
      if (path && !existsSync(path)) return `${name} · its folder is gone, run git worktree prune · ${path}`;
      const [folder, tip] = path ? [["-C", path], "HEAD"] : [[], name];
      const [commits, edits, age] = await Promise.all([
        run(...folder, "rev-list", "--count", `${base}..${tip}`),
        path ? run(...folder, "status", "--porcelain") : "",
        run(...folder, "log", "-1", "--format=%cr", tip),
      ]);
      const has = [+commits && some(commits, "commit"), edits && some(rows(edits).length, "edited file")].filter(Boolean);
      return [name, has.join(" and ") || "nothing left in it", age, path?.replace(homedir(), "~") ?? "no checkout"].join(" · ");
    }),
  );
}

if (mode !== "--short" && !REVIEW_HEAD) {
  const others = await elsewhere();
  if (others.length) {
    console.log(`\nStill open · ${some(others.length, "other checkout or branch", "other checkouts and branches")}`);
    for (const line of others.slice(0, 12)) console.log("  " + line);
    if (others.length > 12) console.log(`  and ${others.length - 12} more`);
    console.log("Finish these or put them away before starting something new: npm run retire -- <folder or branch>");
  }
  const fetched = [git("rev-parse", "--git-path", "FETCH_HEAD"), join(resolve(git("rev-parse", "--git-common-dir")), "FETCH_HEAD")];
  const last = Math.max(0, ...fetched.filter(existsSync).map((file) => statSync(file).mtimeMs));
  if (Date.now() - last > 864e5) console.log("\nmain was last fetched more than a day ago. Run git fetch origin.");
  if (!existsSync(join(git("rev-parse", "--git-path", "hooks"), "pre-push"))) console.log("\nThe hooks are off here. Turn them on with npm run prepare.");
  const undecided = total.files > 0 && (!decision || since > 0);
  if (mode === "--finish" && undecided) stop(`\nWrite down what happens to this branch before you stop: ${howTo}`);
}
