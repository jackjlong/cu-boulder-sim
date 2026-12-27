# Keeping main playable

## Start a session

1. Run `git fetch origin`, `git status -sb`, `npm run status` and `git worktree list`. Check local changes before switching. Fetch again before integration.
2. From a clean checkout run `git switch main`, `git merge --ff-only origin/main` and verify the two tips match. Start one feature with `git switch -c area/short-name`. Record the base SHA, owner, files, one acceptance route and stop condition.
3. Use the lockfile with `npm ci` in a fresh checkout. Never install through a shared node_modules symlink. Keep reference photos, source inventories, captures, comparisons and alternate builds in ignored `checks.local/`. Do not force-add them.

## Review and finish

- Run focused tests while iterating. Use `npm run status` for the diff since the merge base, including unstaged and nonignored new files. It counts source in src and scripts plus root HTML, separates tests and other files, and reports resulting binary bytes. Renames count as removal and addition. Local counts use the last fetched origin/main.
- Stop for review at 500 added implementation lines or one completed feature. Run `npm run finish` at completion even for small changes. Record **integrate**, **split** or **defer** with a reason in the PR or local handoff before starting anything unrelated.
- Inspect `git diff --cached` and new files. Pair each generated texture or mesh with its input and generator. See [development](DEVELOPMENT.md) for baking, browser routes and validators. Run `npm run check` and one `npm run offline` on the combined tree. A candidate build includes offline, so skip the extra build there. Exercise the affected route and compare matched views privately. Record gaps.
- Integrate only reviewed, passing work. Keep experiments separate. Fetch and verify the accepted commit on main. End with status, evidence, next step and owner for anything left open.

## Extra checkouts

Use one implementer by default. Create an agent checkout only when authorized. Give it a short-lived branch from updated main and a bounded acceptance test. One owner handles shared registration and final builds. Compare commits and actual file contents, including untracked and ignored files. Save unique data privately with the base SHA, a binary patch including additions, and hashes. Verify a restore in isolation. Remove a redundant clean checkout with `git worktree remove PATH`, then `git branch -d BRANCH` after verifying ancestry. Retain uncertain edits and ask before permanent deletion.

## What runs automatically

Run `git config --local core.hooksPath .githooks` in a new clone after inspecting the hooks and checking for existing hooks. This checkout can also use copies in the common Git hooks directory to protect older branches. The dev server prints the report at startup. The post-commit hook prints it after each commit. Pre-push blocks the known private checkpoint ancestry and sensitive paths. Hooks are local and bypassable. They cannot identify every photo or secret.

CI reports PR head versus base or main push versus its previous tip. It warns at 500 lines, runs the full project check over four machines and packages a clean build beside it. Main artifacts are stored by SHA even when a test fails, so use one only from a green run. CI sees only its checkout. A review warning, feature boundary, human acceptance, protection of private material and publication approval require judgment. No branch protection or deployment settings are changed by these scripts.

## Release and rollback

Pages is the canonical host. Its separate gh-pages branch holds the site and download. Vercel is an independent mirror. Neither a main push nor candidate packaging publishes a game.

1. Use a clean checkout at the exact accepted main SHA. Use Node 22 as in CI, Python 3 and the lockfile. Run `npm ci`, `npm run check`, `npm run candidate`, then `npm run verify:release`. Archive dist outside the checkout before rebuilding. The version.json sidecar identifies the source, Node version and SHA-256 of every other output, including the ZIP and standalone HTML. Keep it with the files. ZIP timestamps are fixed. Compare hashes on the same toolchain.
2. Rehearse under a subdirectory and with HTTP blocked after extracting the ZIP. Test startup, creation and reload, movement, map, doors, an activity and a postcard. Keep the last known-good artifact and host revision. Obtain explicit approval for the exact candidate and each target.
3. After approval publish those verified bytes through a new gh-pages commit, retaining .nojekyll. Verify the live version, every file hash, downloaded ZIP and browser startup. Update a mirror only when explicitly included. If verification fails, restore the previous known-good artifact in a new commit and recheck. Never reset shared history.
