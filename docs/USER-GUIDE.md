# User guide

This guide is for a business owner, or the person who helps them. You do not need a
model API key to start.

MaxAIE writes a folder of instructions. The folder does not send email, post online or
call a model by itself. You open it in an AI assistant that can read markdown files,
and you approve anything that leaves the business.

## What you need

- A computer that can run the web app, or someone who can run it for you
- A short description of the business
- A place to save the downloaded folder

You do not need a paid model key, a developer on staff, or any customer records.

## Start in the web app

1. Open MaxAIE.
2. Keep the sample shop, or replace it with your business.
3. Fill in these fields in plain words:
   - **Business name**
   - **What the business does**
   - **Customers**
   - **Services**, separated by commas
   - **Tools already in use**, such as an inbox, a calendar or a spreadsheet
   - **Limits**, such as "Do not quote a price unless it is on the approved list"
   - **Tone**, such as "Plain, polite, and specific"
4. **Mission**, **Audience** and **Domains** fill in from what you typed. **Draft the
   brief** also picks a preset from your words, and rewrites them if a model is set
   up.
5. Read the mission and the preset. Change anything that is wrong. What you type in
   those fields is kept, also when a model drafts the brief. To take the model's
   wording for a field, empty it and draft again.
6. Click **Generate workforce**.
7. Open a few files. Start with `AGENTS.md`, `BUSINESS.md` and `FIRST-WEEK.md`.
8. Click **Download zip** and save the folder.
9. Under **Draft a task**, describe one real job, such as a customer question. Without
   a model you get a review worksheet, not a finished reply.
10. Approve the draft yourself before anyone outside the business sees it.

If a required field is empty, MaxAIE tells you which one.

## Fill in the folder

Open `knowledge/business.md` and add the facts a draft may use: the prices you have
approved, your hours and service area, and what the business will not promise. The
assistant is told to read it before it drafts. Do not put passwords, card numbers or
private customer files in the folder.

If you generate again, do not unzip the new download over your old folder: it would
replace your notes. Unzip it somewhere else and copy across what you need.

The `skills/` folder holds short pages on common tasks, such as a reply or meeting
notes. The role pages tell the assistant when to read them. Generating again replaces
them, so keep your own rules in `knowledge/business.md`.

## First week

1. Read `AGENTS.md` and `BUSINESS.md`.
2. Ask the assistant for one low-risk draft, such as a reply that asks for a model
   number.
3. Save the draft under `work/`.
4. Check names, prices, dates and promises against your own records.
5. Correct anything the draft invented.
6. Repeat with one customer reply, one internal note and one follow-up.

## Always approve these yourself

- Customer messages
- Quotes, prices, discounts and refunds
- Visit times and availability
- Public posts and review replies
- Anything legal, medical, financial or safety-related

The folder asks the assistant to wait for you. It cannot force it to. If your assistant
can send or post on its own, keep that turned off until you trust what it drafts.

## If something looks wrong

- The folder is a set of instructions, not a finished employee. Read every draft.
- If a draft invents a price or a date, delete that line and add the real rule to
  `knowledge/`.
- If the mission does not match the business, edit the form and generate again.
- If you are unsure, do not send the draft.

## Command line, if you prefer it

From the project folder:

```bash
npm ci
npm run cli -- plan --name "Neighborhood Shop" --offer "repairs household appliances" --customers "local households" --services "appliance repair, parts quotes" --tools "shared inbox, calendar" --constraints "Do not quote a price unless it is on the approved list." --out workforce.yaml
npm run cli -- generate --brief workforce.yaml --out ./neighborhood-shop
npm run cli -- draft --brief workforce.yaml --task "Draft a reply asking for the model number"
```

Open `neighborhood-shop/FIRST-WEEK.md` once the folder is written.
