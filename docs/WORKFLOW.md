# Keeping main playable

`main` is the game as it should be played: tested, current and ready to publish. Everything else is on its way there, archived, or private.

## Where things live

| What | Where | On GitHub |
| --- | --- | --- |
| The game | `main` | Yes |
| One feature in progress | A short branch from main, such as `rec/stair-landing` | Yes, as a pull request |
| Archived experiments | `archive/*` branches on this Mac | No |
| Research, photographs, renders and notes | `checks.local/` and `HANDOFF.md` | No |
| The published site and ZIP | The `gh-pages` branch, written only by a release | Yes |

## Start a session

1. `git fetch origin`, `git switch main`, `git merge --ff-only origin/main`.
2. `npm run status` lists every other checkout and branch with work that main lacks. Finish one or put it away before starting something new.
3. `git switch -c area/short-name`. One feature, one owner, and one way to tell that it is done.

## End a session

1. Run `npm run check`. Then open the game and walk the part you changed.
2. Run `npm run finish`. It asks what happens to the branch:
   - **integrate**: it is done, so open a pull request now.
   - **split**: open a pull request for the finished part and leave the rest on a new branch.
   - **defer**: say what it waits for.
3. Put away extra checkouts, as below.

`npm run finish -- defer "waiting for a photograph of the lobby"` writes the decision into this checkout's Git settings. `npm run status` shows it from then on.

## When to stop and review

A review is due at one finished feature or 500 added lines of code, whichever comes first. The report says so after every commit, when the development server starts, and on the pull request. At 1,000 lines without a decision, the commit hook stops further commits until there is one. Each decision starts the count again.

The report also gives the distance from main, the changed files, and the number and size of new pictures and binaries. Tests, data and documents are counted apart from code. Both limits come from `REVIEW` in `scripts/status.mjs`.

## Into main

Open a pull request. GitHub runs the tests on four machines, builds the game and opens that build in a browser. The job `ready` passes when all of them do.

Merge with the button on GitHub, or push the tested commit with `git push origin HEAD:main`. GitHub accepts that push only when the commit has an open pull request, `ready` passed and nothing newer is on main. The button puts your account's email address into the merge commit unless **Keep my email addresses private** is on in GitHub's email settings.

Then delete the branch and update main in the main checkout.

## Extra checkouts

Agents get a checkout only when someone asks for one. One owner joins their work and takes each checkout through four steps.

1. **Accept.** Read its changes against main. Note in the pull request what was kept and what was left out.
2. **Verify.** Bring the accepted files to one branch from main. Run `npm run check` there and look at the changed views.
3. **Integrate.** Open the pull request.
4. **Retire.** `npm run retire -- <folder>` saves edits and commits that main lacks as `archive/<name>`, copies ignored files such as renders to `checks.local/retired/<name>`, compares every copy, and only then removes the checkout. Give it a branch name instead of a folder to put away a branch.

A checkout may link `node_modules` to another one. Never run `npm ci` or `npm install` through that link.

To look at an archived experiment, run `git worktree add ../try archive/<name>`. To bring one back, start a new branch from main and copy over what you want. Its own base is usually old.

## What is enforced

| Rule | Where | Can it be skipped |
| --- | --- | --- |
| Main changes only through a pull request. It is never rewritten or deleted. | GitHub | Only by changing the rule in the repository settings |
| `ready` passed on a branch that has the latest main | GitHub | The same |
| No private files, stray pictures or photographs with camera data in main | GitHub, as part of `ready` | The same |
| Known kinds of passwords and keys are refused | GitHub | Only after giving GitHub a reason |
| Private files, photographs, personal email addresses, tags and archived work stay on this Mac | Push hook | With `--no-verify` |
| No commits on main, past 1,000 undecided lines, or with credit lines | Commit hooks | With `--no-verify` |
| Review at 500 lines, one feature to a branch, finish before starting | The report and this page | It is advice |

`npm ci` turns the hooks on for every checkout of the repository. They run from the main checkout, so keep that one on a current branch. Nothing here can recognize every photograph or secret, so read `git diff --cached` before a commit.

## Release and rollback

Pages is the canonical host. Its separate gh-pages branch holds the site and download. Vercel is an independent mirror. Neither a main push nor candidate packaging publishes a game.

1. Use a clean checkout at the exact accepted main SHA. Use Python 3 and the lockfile. Run `npm ci`, `npm run check`, `npm run candidate`, then `npm run verify:release`. Archive dist outside the checkout before rebuilding. The version.json sidecar identifies the source, Node version and SHA-256 of every other output, including the ZIP and standalone HTML. Keep it with the files.
2. Rehearse under a subdirectory and with HTTP blocked after extracting the ZIP. Test startup, creation and reload, movement, map, doors, an activity and a postcard. Keep the last known-good artifact and host revision. Obtain explicit approval for the exact candidate and each target.
3. After approval publish those verified bytes through a new gh-pages commit, retaining .nojekyll. Verify the live version, every file hash, downloaded ZIP and browser startup. Update a mirror only when explicitly included. If verification fails, restore the previous known-good artifact in a new commit and recheck. Never reset shared history.
