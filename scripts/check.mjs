// Run every check at once. A new *.test.ts anywhere in src is picked up by itself.
import { spawn } from "node:child_process";
import { readdirSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

process.chdir(fileURLToPath(new URL("..", import.meta.url)));
const campus = "src/worlds/boulder/main-campus/";
const strip = "--experimental-strip-types";
const tests = readdirSync("src", { recursive: true })
  .filter((file) => file.endsWith(".test.ts"))
  .map((file) => join("src", file))
  .sort();
// Without names, node --test would go looking on its own.
if (!tests.length) throw new Error("No test files found in src");

// GitHub deals the tests out over several machines. `npm run check -- 2/4` runs the second of four parts, and part one
// also runs everything that is not a test. Without a part, this runs it all.
const part = process.argv[2] ?? "1/1";
const steps = {
  tests: [strip, "--test", "--test-shard=" + part, ...tests, "server/room.test.ts", "server/words.test.ts", "scripts/quiet.test.cjs", "scripts/workflow.test.mjs"],
  ...(part.startsWith("1/") && {
    types: ["node_modules/typescript/bin/tsc", "--noEmit"],
    private: ["scripts/private.mjs"],
    scale: [strip, "scripts/scale/verify.mjs"],
    core: [strip, campus + "core/check.ts"],
    landscape: [strip, campus + "landscape/check.ts"],
    grounds: [strip, campus + "grounds/validate.ts"],
  }),
};

function run([name, args]) {
  const start = performance.now();
  const child = spawn(process.execPath, args, { stdio: ["ignore", "pipe", "pipe"] });
  const output = [];
  child.stdout.on("data", (chunk) => output.push(chunk));
  child.stderr.on("data", (chunk) => output.push(chunk));
  return new Promise((resolve, reject) => {
    child.on("error", reject);
    child.on("close", (code, signal) => {
      const time = ((performance.now() - start) / 1000).toFixed(2) + " s";
      if (code === 0) console.log(`${name} ok, ${time}`);
      else console.log(`${name} FAILED (${signal ?? "exit " + code}), ${time}\n${Buffer.concat(output)}`);
      resolve(code === 0 ? [] : [name]);
    });
  });
}

const failed = (await Promise.all(Object.entries(steps).map(run))).flat();
if (failed.length) {
  console.log("Failed: " + failed.join(", "));
  process.exitCode = 1;
}
