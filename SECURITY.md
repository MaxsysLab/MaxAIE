# Security Policy

MaxAIE writes instructions that an AI assistant may act on, and its web app can spend
your model key. We want to hear about a weakness before anyone else does.

## Reporting a vulnerability

**Please do not report security vulnerabilities through public GitHub issues or pull
requests.**

Report privately through
[GitHub Private Vulnerability Reporting](https://github.com/MaxsysLab/MaxAIE/security/advisories/new)
(preferred), or by email to **security@maxsys.org**.

Please include a description of the issue, steps to reproduce or a proof of concept,
the affected version or commit, and any fix you would suggest. If you would like
credit, tell us how to name you.

## What counts as a vulnerability here

- A way for a browser or a visitor to read the server's key, or to change the address
  the server calls.
- A way for another website to make someone's browser call the model routes.
- A way for text in a brief to write files outside the output folder, or to run a
  command.
- A way for text in a brief to add instructions to the generated folder that a person
  reading the form would not expect.

## What does not need a private report

The web app has no sign-in. It listens on one computer unless whoever runs it says
otherwise, and anyone who can then reach it can use it, including its model calls up to
the rate limit. The README says so. The approval steps in a generated
folder are instructions to an assistant and are not enforced. Ideas for closing either
are welcome in the open.

## What to expect

- An **acknowledgement** within **7 days** of your report.
- An initial **severity assessment** and a triage decision shortly after.
- We work on a fix under a coordinated **embargo**. The standard disclosure window is
  **90 days** from your report, or sooner once a fix is released, whichever comes first.
- When the fix is out we publish a **GitHub Security Advisory**, request a CVE where
  warranted, and credit reporters who want it.

## Supported versions

| Version | Supported |
|---|---|
| the `main` branch | yes |
| anything older | best effort |

## Safe harbor

We will not pursue or support legal action against researchers who act in good faith,
follow this policy, avoid privacy violations and service disruption, and give us
reasonable time to respond before any public disclosure.
