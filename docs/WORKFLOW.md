# Keeping main playable

`main` is the game as it should be played: tested, current and ready to publish. Everything else is on its way there, archived, or private.

## Where things live

| What | Where | On GitHub |
| --- | --- | --- |
| The game | `main` | Yes |
| One feature in progress | A short branch from main, such as `rec/stair-landing` | Yes, as a pull request |
| Archived experiments | `archive/*` branches on this Mac | No |
| Research, photographs, renders and notes | `checks.local/` and `HANDOFF.md` | No |
| The solo browser game | Cloudflare, written only by a release. `gh-pages` holds the older public copy | No |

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

Use a draft while work is in progress. Before merging, bring the branch up to date with main, review the combined changes and wait for `ready` again. Merge the approved pull request on GitHub. To keep a personal address out of the merge commit, enable **Keep my email addresses private** in GitHub's email settings.

If another pull request depends on this branch, check its base and diff again after the merge. GitHub can delete merged branches automatically. Update main in the primary checkout and retire the local branch after checking that its work is preserved.

## Extra checkouts

Agents get a checkout only when someone asks for one. One owner joins their work and takes each checkout through four steps.

1. **Accept.** Read its changes against main. Note in the pull request what was kept and what was left out.
2. **Verify.** Bring the accepted files to one branch from main. Run `npm run check` there and look at the changed views.
3. **Integrate.** Open the pull request.
4. **Retire.** `npm run retire -- <folder>` saves edits and commits that main lacks as `archive/<name>`, copies ignored files such as renders to `checks.local/retired/<name>`, compares every copy, and only then removes the checkout. Give it a branch name instead of a folder to put away a branch.

A checkout may link `node_modules` to another one. Retire or relink the checkout using the link first. Retirement stops if another checkout still uses its dependencies, if the checkout is locked or if a Git operation is unfinished. Never run `npm ci` or `npm install` through that link.

Check that nobody is still using the checkout and stop any processes writing to it. The tool rechecks the files and linked dependencies before removal, but it cannot lock out other writers. If a staged file differs from both the last commit and the files on disk, retirement stops. Compare `git diff --cached` with `git diff` and save both versions you need before trying again. Resolve any merge conflicts there first.

To look at an archived experiment, run `git worktree add ../try archive/<name>`. To bring one back, start a new branch from main and copy over what you want. Its own base is usually old.

## What is enforced

| Rule | Where | Can it be skipped |
| --- | --- | --- |
| Main changes only through a pull request. It is never rewritten or deleted. | GitHub | Only by changing the rule in the repository settings |
| `ready` passed on a branch that has the latest main | GitHub | The same |
| No private files, stray pictures or photographs with camera data in main | GitHub, as part of `ready` | The same |
| Known kinds of passwords and keys are refused | GitHub | Only after giving GitHub a reason |
| Private files, photographs, personal email addresses, tags and archived work stay on this Mac | Push hook | With `--no-verify` |
| Versions published on GitHub Pages are never rewritten or deleted | GitHub | Only by changing the rule in the repository settings |
| Only an unchanged build of main is published, and only with `--approved` | `scripts/release.py` | By running Cloudflare's tool by hand |
| The old public copy on GitHub Pages changes only after approval | Push hook | With `--no-verify` |
| No commits on main, past 1,000 undecided lines, or with credit lines | Commit hooks | With `--no-verify` |
| Review at 500 lines, one feature to a branch, finish before starting | The report and this page | It is advice |

`npm ci` turns the hooks on for every checkout of the repository. They run from the main checkout, so keep that one on a current branch.

The push hook checks branch names and Pages approval even for commits already on GitHub. It refuses to delete the Pages branch. It checks each changed path in outgoing commits, including files removed by a later commit. If Git fetches from one URL and pushes to another, only the destination branch's previous history is excluded. Nothing here can recognize every photograph or secret, so read `git diff --cached` before a commit.

## Release and rollback

Cloudflare serves the solo game as static files using `server/wrangler.jsonc`. The release script uses `homepage` in `package.json` for live comparisons. Before building, check that this address matches the custom domain in the Worker configuration. The browser page, the link preview and the release check all use it. Merging to main publishes nothing. The GitHub Pages and Vercel previews are separate.

Every build names its revision in the page source. The local manifest in `dist/version.json` verifies the browser files and the standalone file used by the tests. Staging creates the browser site in `server/site/` with a manifest covering only the public game files. GitHub saves that site as the main build artifact. No ZIP is built.

1. **Build.** On a clean, current main run `npm ci`, `npm ci --prefix server`, `npm run check` and `npm run candidate`. Keep a copy of `dist/` outside the repository.
2. **Try it.** Run `npm run check:browser -- "$PWD/checks.local" "dist/CU Boulder Sim.html"` with `NODE_PATH` set as in [DEVELOPMENT.md](DEVELOPMENT.md), on a computer that does nothing else. Then play the standalone file with the network off. `python3 scripts/release.py --stage` and `npm run dev --prefix server` serve the browser release at <http://127.0.0.1:8787>.
3. **Sign in.** Once on each computer: `npx wrangler login` in `server/`. Or give the script a token in `CLOUDFLARE_API_TOKEN`.
4. **Ask.** `python3 scripts/release.py --publish` says what would change and publishes nothing. A missing version.json (HTTP 404) allows a first release. So does a new address without a DNS record or certificate, because the first release creates them. The script says when nothing answers, so check the address before you approve. Publishing needs approval for that revision.
5. **Publish.** `python3 scripts/release.py --publish --approved` refuses a build that was changed afterwards or is not from main. Cloudflare must report at least one address and include the homepage. At each address the script waits for the staged revision, compares the file list with the staged copy and checks every public file against it.
6. **Look later.** `python3 scripts/release.py --live --all` checks the homepage against its own live list. Add `--staged` to require the revision and file list still in `server/site/`. Additional addresses can follow `--staged`.

If verification fails after publishing, the new version may still arrive. Keep the staged copy and use the printed check command without publishing again. If the homepage was missing from the reported addresses, check the deployment settings and share links too.

To go back, `python3 scripts/release.py --rollback --approved` requests the previous version. The script waits for the revision or file list to change and checks the files against the new live list. If it times out, use `--live --all` and compare with the version before rollback. Without `--approved` it lists the versions, and `npx wrangler rollback <version>` in `server/` picks an older one.
