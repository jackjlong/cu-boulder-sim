// Turns on the hooks in .githooks. `npm ci` runs this. They come from the main checkout, so a checkout on an old branch uses
// the current ones too.
import { execFileSync } from "node:child_process";
import { dirname, join, resolve } from "node:path";

const git = (...args) => execFileSync("git", args, { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }).trim();
try {
  const hooks = join(dirname(resolve(git("rev-parse", "--git-common-dir"))), ".githooks");
  git("config", "--local", "core.hooksPath", hooks);
} catch {
  // A downloaded copy without Git has nothing to protect.
}
