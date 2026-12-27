# Working on CU Boulder Sim

A browser game of the CU Boulder main campus, built with Vite, TypeScript and three.js and drawn with WebGPU. This repository is public.

## Before you start

- "Where campus changes belong" in `docs/DEVELOPMENT.md` says which file to open. Read `docs/STYLE.md` before changing how anything looks.
- Make sure the file you open is the one being drawn. `src/sites.ts` and `src/halls.ts` list everything on campus. A hall is in `src/halls/`. A file with the same name in `src/`, such as `src/umc.ts`, holds only the grounds beside it.
- One building, one owner. `npm run status` shows what else is open.
- Extra checkouts link `node_modules` to another checkout. Never run `npm ci` or `npm install` through that link. If a package is missing or old, delete the link, then run `npm ci`.

## While you work

- `npm run look -- hale` draws a hall from four sides and above in about two seconds. Use it after every change to a hall. Don't write your own preview script.

## Before you say it's done

- Run `npm run check` once. It already type-checks, so don't run `tsc` first.
- That check can pass with the ground missing or with windows buried in a wall. Open the game and look at the finished work from where a player stands, next to the photograph if there is one.
- Keep `npm run check:browser` for releases and for changes to controls, menus or startup.

## Always

- Photographs are for measuring. Never put one in the game, a commit or a pull request.

## Sessions

- Start with `git fetch origin`, `git switch main`, `git merge --ff-only origin/main` and `npm run status`. Finish or put away what it lists before starting something new.
- One feature and one owner per branch, cut from main with `git switch -c area/short-name`. Use additional agents only when explicitly requested.
- At one finished feature or 500 added lines of code, open a pull request. If it cannot go in yet, run `npm run finish -- split "why"` or `npm run finish -- defer "why"`.
- End with `npm run finish`. Put extra checkouts away with `npm run retire -- <folder>`.
- Keep research and personal material private. Do not weaken validators or skip the hooks. Do not publish the game without separate approval.
- Use plain commit subjects and omit generated attribution and co-author trailers.
- [docs/WORKFLOW.md](docs/WORKFLOW.md) explains where everything belongs, what is enforced and how a release works.
