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
| `skills/` | How to do common tasks, read by the roles that need them |
| `knowledge/` | Your notes. Approved prices and hours go in `knowledge/business.md` |
| `work/`, `queue/`, `logs/` | Empty folders for the work itself |
| `BUSINESS.md` | Your business, when you described it |
| `workforce.yaml` | The brief, so you can generate the folder again |

## Presets, roles and workflows

You pick one preset. It decides which roles and workflows go into the folder.

| Preset | For | Its roles | Its workflows |
| --- | --- | --- | --- |
| Local business (`local-business`) | Customer replies, quotes, weekly notes, local marketing | Front Desk, Quote Writer, Ops Coordinator, Local Marketer | Customer reply, Quote and follow-up, Weekly operations |
| Advisory practice (`consulting`) | Discover, design, build, train and support | Strategist, Analyst, Solution Designer, Builder, Integrator, Trainer, Writer, Account Lead; under them Process Mapper, ROI Calculator, Instruction Writer, Scenario Tester | Discovery, Delivery |
| Support desk (`support`) | Triage, reply drafts, escalation, knowledge updates | Triage, Responder, Escalation Lead, Knowledge Editor, Queue Lead | Ticket flow |
| Software delivery (`software`) | Scope, design, implement, test, release notes | Product Analyst, Architect, Implementer, Release Writer | Change flow |
| Internal operations (`operations`) | Procedures, recurring reports, coordination | Procedure Writer, Operations Analyst, Reporter, Coordinator | Operations cycle |
| Research desk (`research`) | Questions, sources, findings, briefings | Question Editor, Sourcer, Synthesist, Briefing Writer | Study flow |

Every preset also has a Router, an Orchestrator, a Quality Reviewer (with an Output
Checker and a Claim Checker) and a Domain Expert, which gets one specialist for each of
the services or domains you list. That is 39 roles and 9 workflows in all.

A role is a page of instructions: what it is responsible for, what it hands over and the
standards it holds to. The full text of every role is in
[`presets.ts`](src/lib/workforce/presets.ts).

### Skills

A skill is a short page on how to do one common task. A folder gets the skills its roles
use, under `skills/`, and each of those roles is told to read them. You can also copy a
single skill file and use it on its own.

| Skill | What it gives you | Used by |
| --- | --- | --- |
| [Request intake](skills/request-intake/SKILL.md) | A rambling request becomes a short brief and the questions that block the work | Front Desk, Triage, Analyst |
| [Email reply](skills/email-reply/SKILL.md) | A reply from known facts, with one next step, for a person to send | Front Desk, Responder |
| [Meeting notes](skills/meeting-notes/SKILL.md) | Decisions and actions with their owners and dates, and what is still open | Account Lead, Coordinator, Ops Coordinator |
| [Fact check](skills/fact-check/SKILL.md) | Each claim marked supported, unsupported or contradicted, without editing | Claim Checker, in every preset |
| [Edit in your voice](skills/edit-in-your-voice/SKILL.md) | A tighter draft in the writer's voice, with the original kept | Writer, Briefing Writer, Knowledge Editor, Release Writer, Procedure Writer, Local Marketer |
| [Research brief](skills/research-brief/SKILL.md) | Findings tied to sources, and what could not be verified | Sourcer, Synthesist |

These are plain checklists. We have not measured how much they improve an assistant's
work. MaxAIE ships no tool integrations: the tools you name in the form are written down
as what your business already uses.

<details>
<summary>What each role does</summary>

**In every preset**

- **Router**: Classifies incoming work and dispatches the smallest capable team.
- **Orchestrator**: Tracks active work, gates, deadlines, and handoffs.
- **Quality Reviewer**: Tests outputs, catches unsupported claims, and blocks weak work.
- **Output Checker**: Checks format, completeness, and requirement coverage.
- **Claim Checker**: Verifies factual claims against provided sources.
- **Domain Expert**: Adds domain language, constraints, and caution zones.

**Local business**

- **Front Desk**: Drafts customer replies, appointment notes, and follow-ups.
- **Quote Writer**: Prepares quote drafts and follow-up notes from approved prices.
- **Ops Coordinator**: Keeps the weekly checklist, supplier notes, and open jobs visible.
- **Local Marketer**: Drafts posts, offers, and review replies in the business's voice.

**Advisory practice**

- **Strategist**: Turns operating problems into a ranked plan with costs and risks.
- **Analyst**: Maps current work before anyone proposes a change.
- **Process Mapper**: Writes the current-state workflow.
- **ROI Calculator**: Estimates time, cost, and payback.
- **Solution Designer**: Turns an approved direction into a buildable blueprint.
- **Builder**: Creates the prompts, instructions, and working artifacts.
- **Instruction Writer**: Drafts production instructions and examples.
- **Scenario Tester**: Runs realistic scenarios against a draft artifact.
- **Integrator**: Connects the solution to the systems the team already uses.
- **Trainer**: Helps the receiving team use and maintain the result.
- **Writer**: Turns findings into proposals, reports, and plain-language summaries.
- **Account Lead**: Tracks relationship health and drafts updates for human review.

**Support desk**

- **Triage**: Classifies incoming tickets and sets urgency.
- **Responder**: Drafts accurate replies from approved knowledge.
- **Escalation Lead**: Handles high-risk, angry, or ambiguous cases.
- **Knowledge Editor**: Turns resolved tickets into reusable answers.
- **Queue Lead**: Watches backlog, aging tickets, and recurring issues.

**Software delivery**

- **Product Analyst**: Turns a request into a scoped, testable change.
- **Architect**: Chooses the smallest design that fits the current system.
- **Implementer**: Makes the code change and keeps the diff reviewable.
- **Release Writer**: Explains what changed for operators and users.

**Internal operations**

- **Procedure Writer**: Turns tribal knowledge into checklists people can follow.
- **Operations Analyst**: Finds delays, rework, and missing handoffs.
- **Reporter**: Prepares recurring status reports from known sources.
- **Coordinator**: Drafts internal updates and follow-ups.

**Research desk**

- **Question Editor**: Turns a vague ask into a researchable question.
- **Sourcer**: Collects sources and records what each one actually says.
- **Synthesist**: Combines sources into findings and open questions.
- **Briefing Writer**: Turns findings into a briefing the audience can use.

</details>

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

## Where it could go

None of this is built. It is what we think is worth doing next, and you may see better.

- **More skills.** A quote, a status report or a grant application has no skill file
  yet.
- **Tool connections.** The brief already records the tools a business uses. Nothing
  connects to them yet.
- **More presets.** A nonprofit, a restaurant, a school office or a trades business has
  no preset of its own yet.
- **Your own roles without code.** A new preset means editing a TypeScript file today.
  Reading one from a YAML file would let an owner add theirs.
- **Proof that it helps.** We have not measured how much the folder improves an
  assistant's work. The same tasks, run with it and without it, would show where it
  does and where it does not.

## Where you can help

- **Try it on your own kind of business** and tell us where the roles or the workflows
  do not fit. That is the most useful thing anyone can send us.
- **Add a preset.** [CONTRIBUTING.md](CONTRIBUTING.md) shows the steps.
- **Turn on drafting with your provider** and tell us what happened, good or bad.
- **Tell us which idea above you would use**, or propose a better one, in
  [an issue](https://github.com/MaxsysLab/MaxAIE/issues/new/choose).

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

## More from MaxsysLab

- [SkillWarden](https://github.com/MaxsysLab/skillwarden): reads an AI agent skill and
  reports what is risky in it, before you install it.
- [Foundry](https://github.com/MaxsysLab/foundry): builds a web app from a short brief
  with a team of Claude workers, and checks the result itself.
- [Herald](https://github.com/MaxsysLab/herald): a front office assistant for a small
  business.
- WordPress plugins:
  [Simple Meta Tags](https://github.com/MaxsysLab/maxsys-simple-meta-tags),
  [Secure Email](https://github.com/MaxsysLab/maxsys-secure-email) and
  [Max Store](https://github.com/MaxsysLab/max-store).

## Who stands behind it

Published as open source by Maxsys International Incorporated, a nonprofit
(maxsys.org), through [MaxsysLab](https://github.com/MaxsysLab). Built by CSEAM
Technology Corporation and released for anyone to use.

## License

Apache-2.0. See [`LICENSE`](LICENSE) and [`NOTICE`](NOTICE). The interface components
in `src/components/ui` come from [shadcn/ui](https://github.com/shadcn-ui/ui) under the
MIT license.

Copyright 2026 Maxsys International Incorporated.
