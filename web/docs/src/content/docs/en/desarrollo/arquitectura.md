---
title: "Architecture"
description: "The pieces of the plugin, the working folder and the flow of a process."
---

Kaizen RRHH is a Claude Code plugin. It needs no API key, servers or Docker: the server runs on the user's computer, and Claude does the reading, with the user's plan, over pseudonymised text.

```
plugin/
  .claude-plugin/plugin.json   →  "mcpServers": "./servidor/kaizen-rrhh.mcpb"
  hooks/register.tsx           →  /rrhh panel (mod) next to the chat
  skills/                      →  empezar, cv, extraer, documentos, procesar, cotizaciones
  agents/                      →  lector-rrhh and lector-nominas: each one reads ONE document
  servidor/kaizen-rrhh.mcpb    →  local MCP server (Node), with recipes and interface inside
```

## Pieces

| Piece | Where | What it does |
|---|---|---|
| Local MCP server | `servidor/` (TypeScript) | Reads the folder, hides identifying data, stores processes as JSON, validates results and generates reports. `pnpm build` packages it as an MCPB. |
| `/rrhh` panel | `plugin/hooks/register.tsx` (mod) | Five-step panel next to the chat. It calls the server with `$.mcp.call`, adds documents with the system file picker and asks Claude to read with `$.prompt.submit`. |
| Report | `web/informe/` (React) | Self-contained HTML file (`generar_informe`) that the panel opens in the browser. |
| Recipes | `recetas/` | `receta.yaml` + `prompt.md` + `schema.json`. They travel inside the MCPB. |
| Skills and agents | `plugin/` | `procesar` and `cotizaciones` share the documents among reader subagents, in parallel. |

## Working folder

By default `Documentos/kaizen-rrhh` (or its equivalent, such as `Documents`). If that folder does not exist, or it is synchronised with OneDrive, `kaizen-rrhh` in the home folder. It can be changed when installing:

```
kaizen-rrhh/
  LEEME.txt
  entrada/<process>/   ← documents go here
  informes/            ← saved HTML reports
  .procesos/           ← state of each process (JSON)
```

## Flow of a process

1. **Choose**: `crear_carpeta` + system picker + `importar_documentos`; the job offer, with `leer_oferta_de_fichero` or an `oferta.*` file in the folder.
2. **Check** (`validar_entrada`): reads the folder, hides data and shows what is hidden. It does not use AI.
3. **Trial** (`crear_proceso` in `prueba` mode): the panel asks Claude to read the process with the skill for that recipe, and follows the progress with `estado_proceso`.
4. **Reading**: Claude asks for the `pendientes` and launches one reader subagent per document, several in parallel. Each one calls `leer_documento` (instructions, schema and pseudonymised text) and `guardar_resultado`.
5. **Validation** (`guardar_resultado`): JSON schema (Ajv), rejection language and quotes. If it fails, the subagent corrects it; after 3 attempts the document is left for manual reading and never disappears.
6. **Confirm and full process**: it reuses what was read in the trial.
7. **Report**: in order of arrival, with the personal data restored only locally.

If Claude stops (for example, because of a usage limit), the panel detects it and lets the user continue where it left off.

## Guarantees in code

- Strict schemas without assessment fields (`servidor/src/recetas.ts`).
- Rejection language refused when saving (`servidor/src/principios.ts`).
- Quotes checked against the document (`servidor/src/citas.ts`).
- Claude receives the documents of the process with identifying data hidden by patterns (`servidor/src/anonimizacion.ts`, `leer_documento`).
- No tool sorts, scores or filters people (`servidor/test/principios.test.ts`).

The reasons behind each decision are in the [ADRs](/kaizen-rrhh/en/desarrollo/adr/).
