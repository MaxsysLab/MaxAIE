# Contributing to MaxAIE

Welcome. This is a learning-friendly project published by Maxsys International
Incorporated through MaxsysLab. Students and interns are the intended contributors, so
questions are encouraged and small pull requests are great.

## New to open source? Start here

1. Run it (`npm ci`, then `npm run dev`) and generate a folder. Read a few files.
2. Run the tests (`npm test`). They need no API key and call no model.
3. Pick an open issue and comment so others know you are working on it. If nothing
   fits, ask in a new issue and a maintainer will suggest one.
4. Open a small pull request. A maintainer will review it and help you get it merged.

You do not have to write code to contribute. Telling us where the roles or workflows do
not fit your kind of business, clearer documentation, and help answering other people's
issues all count.

## Ground rules

- Be kind and follow the [Code of Conduct](CODE_OF_CONDUCT.md).
- **File an issue before a large pull request.** Small fixes can go straight to a pull
  request.
- Security problems are never reported in a public issue. Follow
  [SECURITY.md](SECURITY.md).
- Never paste a key, a password or customer data into an issue, a pull request or a
  sample brief.

## What to change where

The [developer guide](docs/DEVELOPERS.md) has the layout.

- Presets live in `src/lib/workforce/presets.ts`. `generate.ts` writes the files from
  that data.
- Brief validation lives in `src/lib/workforce/validate.ts`, and planning from business
  details in `plan.ts`.
- Model calls live in `src/lib/llm/`. The browser must never receive a key or choose
  the provider's address.
- Skills live in `skills/<name>/SKILL.md`. After editing one, run `npm run skills`.
- Words a business owner reads stay plain.

## Adding a preset

1. Add it to `src/lib/workforce/presets.ts`.
2. Add its row and its role lines to the README. `npm test` names anything missing.
3. Run `npm test`.
4. Generate a sample and read `AGENTS.md`, `FIRST-WEEK.md` and one workflow:

```bash
npm run cli -- generate --preset your-preset --name "Example Team" --mission "Do useful work with human review." --out ./example-team
```

## Adding a skill

1. Write `skills/<name>/SKILL.md`, with `name` and `description` at the top. Keep it
   short, and say what the reader must not do.
2. Run `npm run skills`.
3. Name it in the `skills` list of each role that should read it, in `presets.ts`.
4. Add its row to the README. `npm test` names anything missing.

Every pull request scans the skills with
[SkillWarden](https://github.com/MaxsysLab/skillwarden).

## Making a change

1. Fork the repository and create a branch from `main`.
2. Make your change. Keep pull requests focused and small.
3. Add or update tests, and run `npm run lint`, `npm run typecheck`, `npm test` and
   `npm run build`.
4. If a step a user takes changed, update `docs/USER-GUIDE.md` and
   `src/app/guide/page.tsx` together. If a setting or a limit changed, update
   `docs/DEVELOPERS.md` and the README.
5. Write commit messages in the
   [Conventional Commits](https://www.conventionalcommits.org/) style.
6. **Sign off every commit** (see below).
7. Open a pull request, fill in the template, and link the issue it closes.

## Developer Certificate of Origin (DCO)

This project uses the **DCO**, not a contributor licence agreement. By signing off, you
certify that you wrote the contribution or have the right to submit it under the
project's licence. The full text is at <https://developercertificate.org/>. Sign off by
adding a `Signed-off-by` line to each commit:

```bash
git commit -s -m "fix: keep the preset the owner chose"
```

This appends `Signed-off-by: Your Name <your@email>`, matching your git configuration.
A check on every pull request enforces it. Fix a missing sign-off with
`git commit --amend -s`, or `git rebase --signoff` for a series.

## Review and merge

We aim to give a first response within 3 business days. Reviews are about the code,
never the person. Once a change is approved and every required check passes, a
maintainer merges it.

## Growing here

Sustained, good contribution earns responsibility. [GOVERNANCE.md](GOVERNANCE.md)
describes the path from first contribution to maintainer.
