# Changelog

All notable changes to MaxAIE are recorded here. The format follows
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and the project uses
[Semantic Versioning](https://semver.org/).

## [Unreleased]

The first lab version, 0.1.0. No release has been tagged yet.

- A web app and a command line that write a folder of roles, workflows and operating
  notes from a short brief.
- Six presets: local business, advisory practice, support desk, software delivery,
  internal operations and research desk.
- Optional drafting of the brief and of one task with a model you set up, and a
  worksheet when there is none.
- The README names every role and workflow, and a test keeps it that way.
- Six skill files: request intake, email reply, meeting notes, fact check, edit in your
  voice and research brief. A folder gets the ones its roles use, and pull requests scan
  them with SkillWarden.

### Fixed

- In the web app, "Generate workforce" now matches the business you typed, without
  "Draft the brief" first. Mission, audience and domains follow the business fields
  until you edit them, and the sample form gives the same folder as the example brief.
- "Draft the brief" keeps what you typed, ignores a reply that arrives after you have
  changed the form, and changes nothing but the message when it fails.
- Picking another preset on the sample form no longer puts the sample shop in that
  preset's folder.
- `AGENTS.md` tells the assistant to read `knowledge/business.md` before drafting.
  That file is in every folder, with places for your approved prices, hours and
  service area.
- The README shows a first job to give the folder, and says that the command line does
  not read `.env` and that generating again deletes no old files.
