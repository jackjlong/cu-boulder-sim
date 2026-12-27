// Compare this feature with the common ancestor, including the current working copy.
import { execFileSync, spawnSync } from "node:child_process";
import { appendFileSync, lstatSync } from "node:fs";
const git = (...args) => execFileSync("git", args, {encoding:"utf8",maxBuffer:32*1024*1024});
const lines = s => s.trim().split("\n").filter(Boolean);
const base = process.env.REVIEW_BASE || ["origin/main", "main"].find(ref =>
  spawnSync("git", ["rev-parse", "--verify", "--quiet", ref], { stdio: "ignore" }).status === 0
);
if (!base) {
  console.warn("No main ref available for comparison. Fetch origin/main in a Git checkout for the scope report.");
  process.exit(process.env.GITHUB_ACTIONS ? 1 : 0);
}
const head = process.env.REVIEW_HEAD || "HEAD";
const fork = git("merge-base",base,head).trim();
const [behind,ahead] = git("rev-list","--left-right","--count",base+"..."+head).trim().split(/\s+/);
const tracked = git("diff","--numstat","--no-renames","-z",fork,...(process.env.REVIEW_HEAD?[head]:[])).split("\0").filter(Boolean);
const others = process.env.REVIEW_HEAD ? [] : git("ls-files","--others","--exclude-standard","-z").split("\0").filter(Boolean);
const trees = lines(git("worktree","list","--porcelain")).filter(l=>l.startsWith("worktree ")).length;
let impl=0, tests=0, other=0, binary=0, bytes=0;
function count(file,n) {
  if (n==="-") {
    binary++;
    if (process.env.REVIEW_HEAD) {
      const row = git("ls-tree","-l",head,"--",file);
      if (row) bytes += Number(row.split("\t")[0].trim().split(/\s+/).pop());
    } else {
      try { bytes+=lstatSync(file).size; } catch(e) { if(e.code!=="ENOENT")throw e; }
    }
  } else if (/\.test\./.test(file)) tests+=Number(n);
  else if (/^(src|scripts)\/.*\.(?:[cm]?[jt]sx?|py|css|html|sh|wgsl|glsl)$|^[^/]+\.html$/.test(file)) impl+=Number(n);
  else other+=Number(n);
}
for (const row of tracked) {
  const [n,,...file]=row.split("\t");
  count(file.join("\t"),n);
}
for(const file of others) {
  // Ask Git to classify new binary files in exactly the same way as tracked files.
  try { git("diff","--no-index","--numstat","--","/dev/null",file); count(file,"0"); }
  catch(e) { if(e.status!==1)throw e; count(file,e.stdout.split("\t")[0]); }
}
const review = impl>=500 || process.argv.includes("--complete");
const summary = [
  `Against ${base} · ${ahead} ahead, ${behind} behind · ${tracked.length+others.length} paths (${others.length} untracked)`,
  `Added lines · implementation ${impl}, tests ${tests}, other ${other} · ${binary} binary changes (${bytes} resulting bytes)`,
  `Worktrees visible here · ${trees} (${trees-1} additional)`,
  ...(review?["Review now. Record integrate, split, or defer before starting another feature."]:[])
].join("\n");
console.log(summary);
if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY,summary+"\n");
if (review && process.env.GITHUB_ACTIONS) console.log("::warning::Review this feature before expanding scope.");
