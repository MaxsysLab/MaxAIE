# MaxAIE

MaxAIE turns a short description of a business into a folder of instructions for an AI
assistant: the roles it should take, the workflows to follow, and the points where a
person has to approve. You describe the business in a web form or a YAML brief, read
through the files, and download the folder. Then you open it with an assistant that
reads markdown files and give it a real task.

It needs no model and no API key to do this. MaxAIE writes text. It does not run
agents, send messages or post anything.

**About approvals.** The folder tells the assistant to leave customer messages, prices
and public posts for you to approve. That is an instruction, not a lock. MaxAIE cannot
enforce it, so check what your assistant does before anything goes out.

## Quick start

You need Node.js 22.18 or later, npm and git.

```bash
git clone https://github.com/MaxsysLab/MaxAIE.git
cd MaxAIE
npm ci
npm run dev
```

The app listens on your own computer only. Open <http://localhost:3000>. The form comes filled in with a sample shop: click
**Generate workforce** and look through the files. To try your own business, change
the fields, choose the preset that fits and generate again. The user guide is at
`/guide`.

The same from the command line:

```bash
npm run cli -- generate --brief examples/neighborhood-shop.yaml --out ./neighborhood-shop
```

Then open the folder in an assistant that reads markdown files and give it a first job:

```text
Read AGENTS.md. A customer asks whether we can repair a dishwasher this week.
Draft a reply for me to approve.
```

If the reply should mention prices or hours, write them in `knowledge/business.md`
first.

## What you get

| File or folder | What is in it |
| --- | --- |
| `AGENTS.md` | What the assistant reads first: the mission, the values, how work moves |
| `TEAM.md`, `ARCHITECTURE.md` | The roles, who takes which task, and what needs a person |
| `HOW-TO-OPERATE.md`, `FIRST-WEEK.md` | How you run it day to day |
| `agents/` | One file for each role |
| `workflows/` | Step by step, with a human review |
| `knowledge/` | Your notes. Approved prices and hours go in `knowledge/business.md` |
| `work/`, `queue/`, `logs/` | Empty folders for the work itself |
| `BUSINESS.md` | Your business, when you described it |
| `workforce.yaml` | The brief, so you can generate the folder again |

## Presets

| Preset | For |
| --- | --- |
| Local business (`local-business`) | Customer replies, quotes, weekly notes, local marketing |
| Advisory practice (`consulting`) | Discover, design, build, train and support |
| Support desk (`support`) | Triage, reply drafts, escalation, knowledge updates |
| Software delivery (`software`) | Scope, design, implement, test, release notes |
| Internal operations (`operations`) | Procedures, recurring reports, coordination |
| Research desk (`research`) | Questions, sources, findings, briefings |

## Using a model (optional)

With a key and a model name set on the server, MaxAIE can rewrite your brief and draft
one task for you to review. Without them it plans the brief from what you typed and
gives you a worksheet for the task.

It works with a server that offers a chat completions API, or with the Anthropic
Messages API. Copy `.env.example` to `.env`, fill it in, and restart the web app. The
command line does not read `.env`, so export the same variables in your shell before
`npm run cli -- tailor` or `draft`. The [developer guide](docs/DEVELOPERS.md) lists
every setting.

- **What is sent.** Drafting the brief sends what you typed about the business.
  Drafting a task sends the task and a few of the generated files. Leave customer
  records out of both.
- **Cost.** Your provider charges you for each call.
- **Keep it private.** The web app has no sign-in. Anyone who can reach a server that
  holds your key can spend it. It listens on your own computer only unless you change
  that, and you should not put one on the public internet.

## Status

Version 0.1.0. No release has been tagged.

Known limits:

- "Draft the brief" picks a preset by matching words in your description. Check the
  one it picked.
- The worksheet you get without a model is a form to fill in, not a written reply.
- Generating again from the command line keeps the files already in `knowledge/`,
  rewrites the others and deletes nothing. If you remove a service or change the
  preset, the old role files stay, so delete them or generate into a new folder.
- Unzipping a new download over an old folder replaces the files with the same names,
  your notes included.
- The limit on model calls (30 in 10 minutes) is kept in memory and is shared by
  everyone who reaches the server.
- Model drafting is tested against stand-in replies. It has not been tried against a
  live model service.

## Where you can help

- **Try it on your own kind of business** and tell us where the roles or the workflows
  do not fit. That is the most useful thing anyone can send us.
- **Add a preset.** [CONTRIBUTING.md](CONTRIBUTING.md) shows the steps.
- **Turn on drafting with your provider** and tell us what happened, good or bad.

## Documentation

| If you are | Read |
| --- | --- |
| A business owner or operator | [User guide](docs/USER-GUIDE.md) |
| A developer running or changing it | [Developer guide](docs/DEVELOPERS.md) |
| Contributing | [Contributing](CONTRIBUTING.md) |
| Reporting a security problem | [Security](SECURITY.md) |

## Development

```bash
npm test           # the tests: offline, no key needed
npm run lint
npm run typecheck
npm run build
```

## Who stands behind it

Published as open source by Maxsys International Incorporated, a nonprofit
(maxsys.org), through [MaxsysLab](https://github.com/MaxsysLab). Built by CSEAM
Technology Corporation and released for anyone to use.

## License

Apache-2.0. See [`LICENSE`](LICENSE) and [`NOTICE`](NOTICE). The interface components
in `src/components/ui` come from [shadcn/ui](https://github.com/shadcn-ui/ui) under the
MIT license.

Copyright 2026 Maxsys International Incorporated.
