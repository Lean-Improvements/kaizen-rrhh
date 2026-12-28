---
title: Setting up
description: Repository layout, how to build and test the plugin, and how this website works.
---

## The repository

```
plugin/       the panel (/rrhh), the skills and the reader agents
servidor/     local MCP server in TypeScript: hides, validates, calculates, writes the report
web/informe/  the report: React compiled into a single HTML file
web/docs/     this documentation website (Astro Starlight)
recetas/      one folder per task: configuration, prompt and output schema
datos/        official contribution tables and synthetic data
docs/         the documentation read in the repository itself
```

How the pieces fit together: [Architecture](/kaizen-rrhh/en/desarrollo/arquitectura/).

## Build and test

You need Node 20+ and pnpm:

```bash
pnpm install
pnpm build
pnpm test
claude plugin validate plugin && claude plugin test plugin
```

- `pnpm build` compiles the report and packages `plugin/servidor/kaizen-rrhh.mcpb`.
- `pnpm test` runs the principle, server and report tests.
- The last line checks the panel.

Without Node on your machine, with Docker:

```bash
docker run --rm -v "$PWD":/app -w /app -e COREPACK_ENABLE_DOWNLOAD_PROMPT=0 node:22-alpine \
  sh -c "corepack enable && pnpm install && pnpm build && pnpm test"
```

To try the panel, install the plugin from your copy: `claude plugin marketplace add "$PWD"`.

## The `.mcpb` package

`plugin/servidor/kaizen-rrhh.mcpb` is what gets installed, so it lives in the repository. If you change
the server, the report, a recipe or the official tables, run `pnpm build` and commit the rebuilt
`.mcpb`. CI (Linux and Windows) builds it again and fails if the committed package does not match the
code.

## The documentation website

This website lives in `web/docs/` and is a project of its own: it has its own `package.json` and its
own `pnpm-lock.yaml`, outside the plugin's workspace, so the plugin's CI does not install Astro. It
needs Node 22.

```bash
cd web/docs
pnpm install
pnpm dev
```

It serves the website on `http://localhost:4321/kaizen-rrhh/` with hot reload. `pnpm build` writes it to
`web/docs/dist/` and fails if an internal link points to a page or heading that does not exist.

Spanish is served at the root and English under `/en/`, with the same page names. Every page exists in
both languages: if you change one, change the other too. Internal links include the base
(`/kaizen-rrhh/...`).

The documentation in `docs/` and this website are read in different places and may say the same
thing. If you change one, check whether the other has to change too.

Every push to `main` that touches `web/docs/` publishes the website to GitHub Pages
(`.github/workflows/docs.yml`). A pull request that touches it only builds it.
