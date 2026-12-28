---
title: "ADR 0001: servidor MCP sobre la app Starlette del SDK de MCP"
sidebar:
  label: "0001 · Servidor MCP sobre la app Starlette del SDK de MCP"
---

- Estado: sustituida por la ADR 0005
- Fecha: 2026-12-03

## Contexto

El brief proponía FastAPI + servidor MCP. El SDK oficial de MCP para Python (2.x) genera directamente una app Starlette (`MCPServer.streamable_http_app()`) que gestiona el ciclo de vida de las sesiones y admite rutas propias (`custom_route`). Montarla dentro de FastAPI obliga a reenganchar ese ciclo de vida a mano.

## Decisión

Usamos la app Starlette del SDK como aplicación principal, con rutas propias para `/salud` y `/informes`, y un middleware de token. FastAPI se añadirá si aparece una API REST propia (por ejemplo, para un panel web).

## Consecuencias

- Menos piezas y sin duplicar el ciclo de vida.
- Starlette es la base de FastAPI, así que migrar más adelante es sencillo.
