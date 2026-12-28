---
title: "Contributing to Kaizen RRHH"
description: "How to propose a change: issues, branches, tests, DCO sign-off and licence."
---

Thank you for helping. Before anything else, read [the principles](/kaizen-rrhh/en/uso/principios/): it is the contract of the project. You can write issues and pull requests in English or Spanish.

## The short version

1. For anything that is not small, open an issue first so we can discuss it.
2. Fork the repository and branch off `main`.
3. Make your change, with tests.
4. Sign off your commits: `git commit -s`.
5. Open a pull request against `main` saying what changes, why, and how you checked it.

## The rule that is not negotiable

**No change gets in if it breaks the principles.** In particular:

- No scores, rankings, verdicts ("suitable", "meets") or automatic filters of people.
- Every statement by the model carries a literal quote from the source document.
- Amounts are calculated by deterministic code, never by the model.
- **Never upload real data, not even anonymised**, and not in an issue or a screenshot either. Only made-up data.

`servidor/test/principios.test.ts` checks a good part of this. A pull request with those tests failing is not reviewed.

## Setting up

You need Node 20+ and pnpm, or Docker (the command is in the [Development](/kaizen-rrhh/en/desarrollo/)).

```bash
pnpm install
pnpm build
pnpm test
claude plugin validate plugin && claude plugin test plugin
```

If you change the server, the report, a recipe or the official tables, include the recompiled `plugin/servidor/kaizen-rrhh.mcpb` in your pull request. It is what people install, and CI checks that it matches the code.

To try the panel, install the plugin from your copy: `claude plugin marketplace add "$PWD"`.

## Proposing a recipe

1. Create `recetas/<name>/` with `receta.yaml`, `prompt.md` and `schema.json`. The guide is [create a recipe](/kaizen-rrhh/en/contribuir/crear-una-receta/).
2. Add synthetic test data in `datos/sinteticos/`.
3. Run `pnpm build` and `pnpm test`.
4. In the pull request, explain which HR task it solves and how it respects each principle.

A maintainer reviews every new recipe against the principles.

## Official tables

Contribution tables and collective agreements go in `datos/normativa/`, by year and with their official source in the file itself. If you check a table against the BOE (Spain's official gazette), say so in the pull request: the 2026 one is still waiting for that review.

## Style

- Strict TypeScript and React. Small functions.
- Code, comments and interface are in Spanish. Documentation is in English and Spanish: **if you change one language, change the other**. If you do not speak one of them, say so in the pull request and we will help.
- Commit messages in the imperative.

## Signing off your commits (DCO)

We use the [Developer Certificate of Origin](https://developercertificate.org/). The `-s` option adds a line to the commit:

```
Signed-off-by: Your Name <your.email@example.com>
```

It certifies that you wrote the code, or have the right to contribute it under the project's licence. That name and email become public in the history.

To fix a commit without it: `git commit --amend -s`. For several: `git rebase --signoff main`.

## Licence

Your contribution is published under the [AGPL-3.0-only](https://github.com/Lean-Improvements/kaizen-rrhh/blob/main/LICENSE), like the rest of the project. **There is no CLA**: you keep the copyright on what you write.

The "Código fuente" (source code) link at the foot of every report is there to comply with the licence. Do not remove it.

## Bugs and vulnerabilities

Open an issue with the steps to reproduce the bug, what you expected and your environment, always with made-up documents. Vulnerabilities are reported in private: read the [security policy](/kaizen-rrhh/en/contribuir/seguridad/).
