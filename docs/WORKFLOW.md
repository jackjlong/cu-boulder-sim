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
| Published versions are never rewritten or deleted | GitHub | Only by changing the rule in the repository settings |
| The published game changes only through the release script | Push hook | With `--no-verify` |
| No commits on main, past 1,000 undecided lines, or with credit lines | Commit hooks | With `--no-verify` |
| Review at 500 lines, one feature to a branch, finish before starting | The report and this page | It is advice |

`npm ci` turns the hooks on for every checkout of the repository. They run from the main checkout, so keep that one on a current branch. Nothing here can recognize every photograph or secret, so read `git diff --cached` before a commit.

## Release and rollback

GitHub Pages at <https://jackjlong.github.io/cu-boulder-sim/> is the one public address. It serves the `gh-pages` branch, which also holds the ZIP. Merging to main publishes nothing. An older copy on Vercel is neither updated nor linked.

Every build names its revision in the page source, in `<meta name="version">`, and `dist/version.json` lists the SHA-256 of every file. One revision builds to the same bytes on a Mac and on GitHub, so a candidate can be compared with the artifact of its main run, which GitHub keeps for 90 days.

1. **Build.** On a clean, current main run `npm ci`, `npm run check` and `npm run candidate`. Keep a copy of `dist/` outside the repository.
2. **Try it.** Run `npm run check:browser -- "$PWD/checks.local" "dist/CU Boulder Sim.html"`. Then play the standalone file with the network off.
3. **Ask.** `python3 scripts/release.py --publish` says what would change and publishes nothing. Publishing needs approval for that revision.
4. **Publish.** `python3 scripts/release.py --publish --approved` adds one commit to `gh-pages`. It refuses a build that was changed afterwards or is not from main.
5. **Check.** A few minutes later `python3 scripts/release.py --live --all` compares every public file with the list.

To go back, `python3 scripts/release.py --rollback --approved` publishes the version before the live one again, as a new commit. That branch is never rewritten, so every published version can return.
