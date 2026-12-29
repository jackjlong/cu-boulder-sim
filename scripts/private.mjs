// Keeps private work off GitHub. The pre-push hook gives this every branch being sent, and `npm run check` runs it on all
// tracked files. It looks for private files, photographs, personal email addresses and work archived on this Mac.
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";

const git = (...args) => execFileSync("git", args, { maxBuffer: 1 << 28, stdio: ["ignore", "pipe", "ignore"] });
const rows = (...args) => git(...args).toString().split("\n").filter(Boolean);

/** Notes, keys and builds that stay in the checkout. */
const secret =
  /^(checks\.local|refs\.local|release)\/|^(HANDOFF|EVIDENCE)\.md$|^docs\/buildings\/.*\.md$|(^|\/)\.env($|\.(?!example$))|\.(pem|key|bundle)$/;
const picture = /\.(jpe?g|png|webp|gif|heic|avif|bmp|tiff?|pdf|mov|mp4|m4v|webm|mkv)$/i;
/** Pictures have two homes: the textures our scripts make, and renders of the game for the guide. */
const home = /^(src\/.+\/tex|docs\/pictures)\//;
/** And the front door, which is these files alone: the film on the title screen with its first picture, the picture of a
 * shared link, and the whole film for a phone. All are drawn by the game. */
const front = new Set(["public/loop.mp4", "public/poster.jpg", "public/share.jpg", "public/trailer.mp4"]);
/** The first commit of the December 27 checkpoint that carries private building notes. */
const checkpoint = "71ac5dab851ffc7883dfe05914925ca4bdd06880";

/** Phones and cameras write an Exif block. Our textures and renders have none. */
function fromCamera(data) {
  const head = data.subarray(0, 65536).toString("latin1");
  return /Exif\0\0|eXIf/.test(head) || (head.slice(12, 16) === "VP8X" && (data[20] & 8) > 0);
}

/** What is wrong with these files, given as [object, path]. */
function files(list, place = home) {
  return list.flatMap(([id, path]) => {
    if (secret.test(path)) return [`${path} is private`];
    if (!picture.test(path)) return [];
    if (!place.test(path) && !front.has(path)) return [`${path} is a picture outside src/**/tex and docs/pictures`];
    return fromCamera(git("cat-file", "blob", id)) ? [`${path} has camera data in it, so it may be a photograph`] : [];
  });
}

// A file can be committed under a private name and later removed, even if Git
// already knows its bytes. Inspect every new path, including merge resolutions.
function changedFiles(range) {
  const raw = git("log", "--format=", "--raw", "-z", "--no-color", "--no-abbrev", "--root", "-m", "--no-renames", "--diff-filter=AMT", ...range);
  const fields = raw.toString().split("\0");
  const changes = [];
  for (let i = 0; i < fields.length - 1; i += 2) {
    // Each raw record is a mode/ID header followed by a NUL-delimited path.
    const [, , , id] = fields[i].split(" ");
    const path = fields[i + 1];
    if (!id || !path) throw new Error("Could not read the paths in the push");
    changes.push([id, path]);
  }
  return changes;
}

/** What is wrong with a push. Each line is what Git gives the hook: local name, commit, name on GitHub, commit there. */
function push(lines, remote, destination) {
  const archived = new Set(rows("for-each-ref", "--format=%(objectname)", "refs/archive", "refs/heads/archive"));
  // Tracking branches belong to the fetch URL. A separate push URL can be a different repository.
  const sameRepository = rows("remote").includes(remote) && rows("remote", "get-url", "--", remote)[0] === destination;
  return lines.flatMap((line) => {
    const [source, tip, name, previous] = line.split(" ");
    const site = name === "refs/heads/gh-pages";
    if (/^0+$/.test(tip)) return site ? ["The public copy on GitHub Pages cannot be deleted"] : [];
    // A new branch name or a publication can reuse an already public commit.
    const localOnly = /^refs\/(tags|archive|heads\/archive)(\/|$)/;
    const blocked = [source, name].find((ref) => localOnly.test(ref));
    if (blocked || !name.startsWith("refs/heads/"))
      return [`${blocked || name} stays on this Mac. Only ordinary branches are sent`];
    // The old public copy. After approval, name the one commit that may replace it: PUBLISH=<commit> git push ...
    if (site && process.env.PUBLISH !== tip) return ["The copy on GitHub Pages is public. It changes only after approval"];
    const unsent = [tip];
    if (sameRepository) unsent.push("--not", "--remotes=" + remote);
    else if (!/^0+$/.test(previous)) unsent.push("^" + previous);
    const commits = rows("rev-list", ...unsent);
    if (!commits.length) return [];
    if (commits.some((commit) => commit === checkpoint || archived.has(commit)))
      return [`${name} contains archived or private work. Start a new branch from main and bring over what you need`];
    const emails = new Set(rows("log", "--format=%ae%n%ce", ...unsent));
    return [
      ...[...emails].filter((email) => !/@users\.noreply\.github\.com$|^noreply@github\.com$/.test(email)).map((email) => `${email} would become public`),
      ...files(changedFiles(unsent), site ? /^assets\// : home),
    ];
  });
}

function tracked() {
  try {
    const list = git("ls-files", "--stage", "-z").toString().split("\0").filter(Boolean);
    return list.map((row) => [row.split(" ")[1], row.slice(row.indexOf("\t") + 1)]);
  } catch {
    return []; // A downloaded copy without Git.
  }
}

const sending = process.argv[2] === "--push";
const wrong = sending ? push(readFileSync(0, "utf8").split("\n").filter(Boolean), process.argv[3], process.argv[4]) : files(tracked());
if (wrong.length) {
  console.error([sending ? "Nothing was sent to GitHub." : "These do not belong in a public repository.", ...wrong.slice(0, 20)].join("\n  "));
  process.exitCode = 1;
}
