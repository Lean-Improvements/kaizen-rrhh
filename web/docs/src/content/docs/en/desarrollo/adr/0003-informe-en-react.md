---
title: "ADR 0003: the report interface is a React app compiled into a single HTML file"
sidebar:
  label: "0003 · The report interface is a React app compiled into a single HTML file"
---

- Status: accepted (deployment superseded by [ADR 0005](/kaizen-rrhh/en/desarrollo/adr/0005-todo-dentro-de-claude/))
- Date: 2026-12-05

## Context

The report needs interaction (blind mode, filters, states, notes, document viewer) and has to remain a single file that works offline and without external requests. The team's frontend stack is React + pnpm + Docker, with the Lean Improvements design system.

## Decision

- `web/informe/`: React 19, TypeScript and Tailwind 4 with the design system tokens; pnpm as package manager.
- Vite + `vite-plugin-singlefile` compile everything (JS, CSS, icons) inside `index.html`.
- The Python server does not render HTML: it prepares the data and injects it, escaped, in `<script id="datos" type="application/json">`. It is still deterministic and without an LLM.
- The Docker image compiles the interface in a `node:22-alpine` stage and copies it to `server/app/informes/plantillas/informe.html`. For development there is an `informe-dev` service (`dev` profile).

## Consequences

- The compiled HTML is not versioned: `pnpm build` or Docker generate it. The server tests use a minimal template if it is not compiled; those that check the real interface are skipped with a notice.
- It replaces the Jinja2 templates (`base.html.j2`, `plantilla.html.j2`) of the first version.
