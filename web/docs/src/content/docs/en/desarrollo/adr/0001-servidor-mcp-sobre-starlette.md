---
title: "ADR 0001: MCP server on the Starlette app of the MCP SDK"
sidebar:
  label: "0001 · MCP server on the Starlette app of the MCP SDK"
---

- Status: superseded by [ADR 0005](/kaizen-rrhh/en/desarrollo/adr/0005-todo-dentro-de-claude/)
- Date: 2026-12-03

## Context

The brief proposed FastAPI plus an MCP server. The official MCP SDK for Python (2.x) directly generates a Starlette app (`MCPServer.streamable_http_app()`) that manages the session life cycle and accepts custom routes (`custom_route`). Mounting it inside FastAPI means wiring that life cycle again by hand.

## Decision

We use the SDK's Starlette app as the main application, with our own routes for `/salud` and `/informes`, and a token middleware. FastAPI will be added if we ever need our own REST API (for example, for a web panel).

## Consequences

- Fewer pieces, and the life cycle is not duplicated.
- Starlette is the base of FastAPI, so migrating later is simple.
