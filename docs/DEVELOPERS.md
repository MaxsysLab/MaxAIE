# Developer guide

MaxAIE is a Next.js app and a command-line generator. Both write the same folder from a
brief.

## Requirements

- Node.js 22.18 or later
- npm

The package is private and is not published to npm. Run it from the repository.

## Run it

```bash
npm ci
npm run dev        # http://localhost:3000, user guide at /guide
npm test
npm run lint
npm run typecheck
npm run build
npm run cli -- help
```

## Layout

| Path | Role |
| --- | --- |
| `src/app/page.tsx` | Generator page |
| `src/app/guide/page.tsx` | User guide page |
| `src/app/api/status` | Whether a model is set up, the provider and the model name |
| `src/app/api/tailor` | Draft a brief from business details |
| `src/app/api/draft` | Draft one task, or return a worksheet |
| `src/components/workforce-generator.tsx` | Form, file preview, zip download |
| `src/lib/workforce/` | Briefs, presets, planning and file generation |
| `src/lib/llm/` | Optional server-side model calls |
| `src/lib/http/guard.ts` | Cross-site refusal and request size limit |
| `src/cli.ts` | Command-line interface |
| `skills/` | Skill files. `npm run skills` copies them into `src/lib/workforce/skill-files.ts` |
| `examples/` | Sample briefs |

The folder is generated in the browser and in the command line. Model calls run only on
the server.

## Briefs

A brief needs a name and a mission. The preset is `local-business` unless you name
another. Audience, domains, values and a business profile are optional. Each field is
kept to one line. The presets are `local-business`, `consulting`, `support`,
`software`, `operations` and `research`.

`planFromBusiness` turns plain business details into a brief without calling a model.
It chooses a preset from words in the offer, services and limits. The web form uses
it with the selected preset to fill Mission, Audience and Domains
(`src/lib/workforce/form.ts`), and keeps what the owner typed or picked in
`src/lib/workforce/form-state.ts`.

## Command line

```bash
npm run cli -- presets
npm run cli -- init --preset local-business --name "Neighborhood Shop" --out workforce.yaml
npm run cli -- plan --name "Neighborhood Shop" --offer "repairs appliances" --customers "local households" --out workforce.yaml
npm run cli -- tailor --name "Neighborhood Shop" --offer "repairs appliances" --out workforce.yaml
npm run cli -- generate --brief workforce.yaml --out ./neighborhood-shop
npm run cli -- generate --preset support --name "Harbor Desk" --mission "Draft support replies" --out ./harbor-desk
npm run cli -- draft --brief workforce.yaml --task "Draft a reply asking for the model number"
```

| Flag | Used by | Meaning |
| --- | --- | --- |
| `--name` | init, generate, plan, tailor | Workforce or business name |
| `--mission` | init, generate | Mission text |
| `--audience` | init, generate | Who the work is for |
| `--preset` | init, generate | Preset id |
| `--domains` | init, generate | Comma-separated domains |
| `--offer` | plan, tailor | What the business does |
| `--customers` | plan, tailor | Who the business serves |
| `--services` | plan, tailor | Comma-separated services |
| `--tools` | plan, tailor | Comma-separated tools already in use |
| `--constraints` | plan, tailor | Operating limits |
| `--tone` | plan, tailor | Voice for drafts |
| `--brief` | generate, draft | Path to a YAML brief |
| `--task` | draft | Task to draft |
| `--out` | init, generate, plan, tailor | Output file or folder |

`generate` writes into an empty folder, or one it generated before. In that case it
rewrites its files and keeps whatever is already in `knowledge/`.

`plan` never calls a model. `tailor` and `draft` call one only when a model is set up.
Without one, `tailor` writes the offline plan and `draft` prints a review worksheet.

## Model settings

Copy `.env.example` to `.env` on the machine that runs the server. Do not commit `.env`.
The command line does not read `.env` by itself: export the variables in your shell.

| Variable | Purpose |
| --- | --- |
| `LLM_PROVIDER` | `openai` (default, any chat completions server) or `anthropic` |
| `LLM_API_KEY` | Server key |
| `LLM_MODEL` | Model name. Required: there is no default |
| `LLM_BASE_URL` | Provider address, when it is not the provider's own. Needs `LLM_API_KEY` |
| `OPENAI_API_KEY` | For OpenAI's own address, when `LLM_API_KEY` is empty |
| `ANTHROPIC_API_KEY` | For Anthropic's own address, when `LLM_API_KEY` is empty |
| `ALLOWED_HOSTS` | Host names, besides `localhost`, that may call the model routes |

A vendor's key variable is never sent to a custom address. To use a server that needs
no key, set `LLM_API_KEY` to any word.

## Letting others reach it

`npm run dev` and `npm start` listen on `127.0.0.1`. To serve other machines, run
`npm start -- -H 0.0.0.0` and put the name or address they will use in `ALLOWED_HOSTS`.
There is no sign-in, so do this only on a network you trust, or behind something that
asks who they are.

Chat completions servers are called at `{LLM_BASE_URL}/chat/completions`, and the
Anthropic Messages API at `{LLM_BASE_URL}/v1/messages`. The address must be `https`,
or `http` for `localhost` and `127.0.0.1` only, and must not hold a user name or
password. The browser cannot set the address or supply the key.

`GET /api/status` returns `modelReady`, `provider` and `model`, never the key.

## Request limits

`POST /api/tailor` and `POST /api/draft`:

- refuse a `Host` that is not `localhost`, `127.0.0.1`, `[::1]` or listed in
  `ALLOWED_HOSTS`
- refuse a request whose `Sec-Fetch-Site` header is present and is not `same-origin`
  or `none`
- accept only `Content-Type: application/json`
- stop reading a body at 20,000 bytes
- cut a task to 2,000 characters; a draft sends the task with `AGENTS.md`,
  `BUSINESS.md`, `knowledge/business.md`, `TEAM.md` and `HOW-TO-OPERATE.md`, cut to
  12,000 characters
- wait up to 60 seconds for the model
- cap the reply at 8,000 tokens, and report a reply cut off at the cap as an error
- allow 30 model calls in 10 minutes, counted in memory for the whole server

Without a model the routes still answer: `tailor` returns the offline plan and `draft`
returns a worksheet that says no model wrote it.

## Tests

`npm test` runs Node's test runner through `tsx`. No key is needed and no model is
called.

| File | Checks |
| --- | --- |
| `src/lib/workforce/generate.test.ts` | Every preset generates, and names only roles that exist |
| `src/lib/workforce/readme.test.ts` | The README names every role, workflow and skill |
| `src/lib/workforce/skills.test.ts` | Skill files, the generated module and the role pages agree |
| `src/lib/workforce/plan.test.ts` | Planning a brief from business details |
| `src/lib/workforce/form.test.ts` | What the web form generates, typed or edited |
| `src/lib/workforce/form-state.test.ts` | Late or failed drafts, and switching preset |
| `src/lib/llm/work.test.ts` | The offline plan and worksheet |
| `src/lib/llm/client.test.ts` | The request sent to a model, against a stand-in |
| `src/lib/llm/config.test.ts` | Which key goes to which address |
| `src/lib/http/guard.test.ts` | Which requests the model routes refuse |
