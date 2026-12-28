---
title: "ADR 0005: everything inside Claude, without an API key or Docker"
sidebar:
  label: "0005 · Everything inside Claude, without an API key or Docker"
---

- Status: accepted (the launcher as an MCP App is superseded by [ADR 0006](/kaizen-rrhh/en/desarrollo/adr/0006-panel-como-mod/))
- Date: 2026-12-05
- Supersedes: 0001 (Starlette server) and the deployment part of 0003 and 0004

## Context

The first version called the Message Batches API with its own API key (billed separately from the Claude subscription) and was deployed with Docker and Postgres. The end user works in HR and is not a programmer: creating an API key, topping up a balance or opening a terminal is a barrier.

## Decision

- **Claude does the reading in the conversation**, with the user's plan. The `procesar` skill shares the documents among `lector-rrhh` subagents in parallel.
- A **local MCP server in TypeScript**, packaged as an **MCPB inside the plugin** (the official way for local servers), does the deterministic part: hide data, validate, save and generate the report. Data in JSON in `Documentos/kaizen-rrhh`.
- The launcher and the report are **MCP Apps**. The launcher writes in the conversation (`sendMessage`) so that Claude processes.
- The Python server with the Batches API is removed from the repository.

## Consequences

- No separate costs and no technical installation. It is installed like any plugin.
- Large volumes consume the plan's usage and may be spread over several sessions; the launcher allows continuing.
- There is no structured output enforced by the API: local validation (Ajv, principles, quotes) and retries make up for it.
- Undocumented: whether an MCPB loaded from a plugin uses the Node that ships with the Claude app. It has to be tested on macOS, Windows and Linux, in the Code tab and in Cowork.
