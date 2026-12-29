<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/assets/logo-dark.svg">
    <img alt="Kaizen RRHH" src="docs/assets/logo-light.svg" width="420">
  </picture>
</p>

<p align="center">
  <b>Read a hundred CVs with Claude. Score none of them. The decision stays yours.</b>
</p>

<p align="center">
  <a href="https://github.com/Lean-Improvements/kaizen-rrhh/actions/workflows/ci.yml"><img alt="CI" src="https://github.com/Lean-Improvements/kaizen-rrhh/actions/workflows/ci.yml/badge.svg"></a>
  <a href="LICENSE"><img alt="License: AGPL-3.0" src="https://img.shields.io/badge/license-AGPL--3.0-blue"></a>
  <a href="CHANGELOG.md"><img alt="Version 0.3.1" src="https://img.shields.io/badge/version-0.3.1-informational"></a>
  <img alt="Plugin for Claude Code" src="https://img.shields.io/badge/plugin-Claude%20Code-f54e00">
  <img alt="Interface in Spanish" src="https://img.shields.io/badge/UI-ES-lightgrey">
</p>

<p align="center">
  <b>English</b> · <a href="README.es.md">Español</a>
</p>

Kaizen RRHH is a Claude Code plugin for HR teams (*RRHH* is Spanish for HR). It opens a panel next to
the chat, hides identifying data on your computer, asks Claude to read each document, and gives you a
report where **every statement carries the exact quote it comes from**.

It never scores, ranks or rejects anyone. That is not just a promise: it is
[checked by tests](#principles-enforced-in-code), and a change that breaks it does not get in.

> [!WARNING]
> **Early version: do not use it with real people's data yet.** It has had no legal review and no
> conformity assessment under the EU AI Act. Try it with the made-up documents in
> [`datos/sinteticos/`](datos/sinteticos/). See
> [before using it with real data](#before-using-it-with-real-data).

## What you get

| Applications, in order of arrival | Payslips, checked by code |
|---|---|
| ![Report on five applications: relevant, transferable and easily missed points, each with its quote](docs/assets/informe-candidaturas.png) | ![Payslip review: what the payslip says against what the code calculates, with the legal article](docs/assets/informe-cotizaciones.png) |

<sub>Reports generated from the synthetic data in this repository. No person or company in them exists.</sub>

## What it does

| Task | What you receive |
|---|---|
| **Review applications** | What is relevant for the job, what is transferable and what a quick read tends to miss, for each CV |
| **Turn CVs into data** | Experience, education, languages and technologies, ready for your ATS |
| **Analyse documents** | Contracts, payslips, sick notes, certificates: type, key fields and dates |
| **Check payslip contributions** *(in testing)* | Each Spanish Social Security contribution against the official 2026 table, general scheme |

- **No API key and no extra bill.** Claude reads with the plan you already have.
- **A trial run first.** Claude reads five documents, you check the result, and only then the rest.
- **Blind mode by default.** The report hides name, age and contact details on screen.
- **Nothing disappears.** A document that cannot be read appears in the report for manual reading.
- **One HTML file.** The report works offline and makes no external requests.

## Quick start

You need [Claude Code](https://code.claude.com/docs) with a Claude plan, and Node 20 or later. It has
only been tested on Linux; Windows and macOS are [on the roadmap](docs/en/roadmap.md).

```bash
claude plugin marketplace add Lean-Improvements/kaizen-rrhh
claude plugin install kaizen-rrhh@kaizen-rrhh
```

Start a new conversation and type **`/rrhh`**. Then:

1. **Choose** a task, and add the documents with **«Añadir documentos…»** (*Add documents*) or by
   dragging them into the chat.
2. **Check** what will be hidden, before Claude reads anything.
3. **Try** it with five documents and open the trial report.
4. **Confirm**, and follow the progress. When it ends, press **«Abrir informe»** (*Open report*).

> [!IMPORTANT]
> Open the panel and choose a task **before** dragging files. With the panel closed, Claude receives
> the file as it is, with all its personal data.

The interface is in Spanish. The [user guide](docs/en/user-guide.md) explains every step in English.

<details>
<summary>Try it with the synthetic documents</summary>

Clone the repository and copy a ready-made process into your working folder:

```bash
git clone https://github.com/Lean-Improvements/kaizen-rrhh.git
mkdir -p ~/Documents/kaizen-rrhh/entrada
cp -r kaizen-rrhh/datos/sinteticos/procesos/comercial-b2b ~/Documents/kaizen-rrhh/entrada/
```

If your system is in Spanish, the folder is `~/Documentos`. `backend-con-trampas` contains CVs with
hidden instructions for the AI, and `nominas` contains payslips with deliberate errors.
</details>

## How it works

```mermaid
flowchart LR
    A[Your documents] --> B[Local server<br/>hides identifying data]
    B -->|text with markers| C[Claude<br/>one reader per document]
    C -->|JSON with quotes| D[Local server<br/>validates and calculates]
    D --> E[HTML report<br/>in order of arrival]
    D -.->|rejected: try again| C
```

The files, the reports and the table that links each marker to its real value stay on your computer.
**What leaves it is the text with markers**, which Anthropic processes through your Claude account.

That text is pseudonymised, not anonymous. Detection works by patterns and **can miss something**, and
a job history alone may identify a person. More in [privacy and GDPR](docs/en/privacy-gdpr.md).

## Principles enforced in code

| Principle | How it is enforced |
|---|---|
| The AI never rejects a CV | Recipes cannot have score, ranking or verdict fields, and rejection language is refused when saving |
| It rescues, it does not evaluate | There is no "weaknesses" section, and the full document is always one click away |
| A person decides | No tool sorts or filters people. Applications appear in order of arrival |
| The model interprets, the code calculates | Contributions come from versioned official tables, never from the AI |
| Always evidence | The server looks for each quote in the document and marks the ones it cannot find |

The full text is in [PRINCIPLES.md](PRINCIPLES.md), and the tests are in
[`servidor/test/principios.test.ts`](servidor/test/principios.test.ts).

## Before using it with real data

Software for recruiting people is **high risk** under the EU AI Act, and being open source does not
exempt it. This project has no conformity assessment and no CE marking. Before using it for real:

- Have your legal advisers and your data protection officer review it.
- Use a commercial Claude plan with a data processing agreement.
- Inform the people affected and, where required, the workers' representatives.
- Turn on disk encryption: the plugin does not encrypt the files.

Read [AI Act and employment law](docs/en/ai-act.md), [privacy and GDPR](docs/en/privacy-gdpr.md) and
[SECURITY.md](SECURITY.md). None of this is legal advice.

## Documentation

It is also on the website, split into usage, contributing and development:
**[lean-improvements.github.io/kaizen-rrhh](https://lean-improvements.github.io/kaizen-rrhh/en/)**.

| | English | Español |
|---|---|---|
| User guide | [user-guide](docs/en/user-guide.md) | [guia-usuario-rrhh](docs/es/guia-usuario-rrhh.md) |
| Architecture | [architecture](docs/en/architecture.md) | [arquitectura](docs/es/arquitectura.md) |
| Create a recipe | [create-a-recipe](docs/en/create-a-recipe.md) | [crear-una-receta](docs/es/crear-una-receta.md) |
| Privacy and GDPR | [privacy-gdpr](docs/en/privacy-gdpr.md) | [privacidad-rgpd](docs/es/privacidad-rgpd.md) |
| AI Act and employment law | [ai-act](docs/en/ai-act.md) | [ai-act](docs/es/ai-act.md) |
| Roadmap | [roadmap](docs/en/roadmap.md) | [hoja-de-ruta](docs/es/hoja-de-ruta.md) |
| Decisions (ADR) | [adr](docs/en/adr/) | [adr](docs/es/adr/) |

## Development

```
plugin/       the panel (/rrhh), the skills and the reader agents
servidor/     local MCP server in TypeScript: hides, validates, calculates, writes the report
web/informe/  the report: React compiled into a single HTML file
web/docs/     the documentation website (Astro Starlight, GitHub Pages)
recetas/      one folder per task: configuration, prompt and output schema
datos/        official contribution tables and synthetic data
```

You need Node 20+ and pnpm:

```bash
pnpm install
pnpm build     # compiles the report and packages plugin/servidor/kaizen-rrhh.mcpb
pnpm test      # principles, server and report
claude plugin validate plugin && claude plugin test plugin     # the panel
```

<details>
<summary>Without Node on your machine</summary>

```bash
docker run --rm -v "$PWD":/app -w /app -e COREPACK_ENABLE_DOWNLOAD_PROMPT=0 node:22-alpine \
  sh -c "corepack enable && pnpm install && pnpm build && pnpm test"
```
</details>

## Contributing

Contributions are welcome, from a typo to a new recipe, in **English or Spanish**. Start with
[CONTRIBUTING.md](CONTRIBUTING.md): commits are signed off (DCO), there is no CLA, and you keep the
copyright on what you write. **Never upload real data, not even anonymised.**

Report vulnerabilities [privately](SECURITY.md), never in a public issue. Everyone taking part follows
the [code of conduct](CODE_OF_CONDUCT.md).

## License

Copyright (C) 2026 [Lean Improvements](https://leanimprovements.es).

Kaizen RRHH is free software under the **[GNU Affero General Public License v3.0](LICENSE)**
(AGPL-3.0-only), without any warranty. You may use it, study it, change it and share it, **including
commercially**. In return:

- If you distribute it, modified or not, you pass on the source code under the same licence.
- If you modify it and offer it **over a network**, you offer your modified source to its users.

Using it inside your company does not oblige you to publish anything, and **your documents and the
content of your reports are yours**. Each report contains the app that displays it, so it links to the
source code. If you distribute a modified version, change that link to your repository
(`CODIGO_FUENTE` in [`App.tsx`](web/informe/src/App.tsx)).

The licence covers the code, not the Kaizen RRHH and Lean Improvements names and logos: please do not
present a modified version as the official one. Third-party notices are in [NOTICE](NOTICE). This is a
summary; the [LICENSE](LICENSE) is what applies.
