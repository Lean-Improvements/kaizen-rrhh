---
title: "ADR 0004: la interfaz para RRHH es una MCP App, no un mod"
sidebar:
  label: "0004 · La interfaz para RRHH es una MCP App, no un mod"
---

- Estado: sustituida por la ADR 0006
- Fecha: 2026-12-05

## Contexto

Las personas usuarias son de RRHH, no expertas en Claude. Necesitan lanzar lotes sin escribir comandos ni instalar nada más. Valoramos dos opciones: mods de la app de escritorio de Claude (paneles junto al chat) y MCP Apps (interfaces que el servidor MCP pinta dentro de la conversación).

## Decisión

Una MCP App («Lanzador de lotes») con la extensión estándar `io.modelcontextprotocol/ui`:

- Viaja con el servidor: quien conecta el plugin la tiene, en Cowork, claude.ai y la app de escritorio.
- Es un estándar abierto, coherente con un proyecto open-source.
- Reutiliza las herramientas existentes, así que los principios se comprueban en un solo sitio.

Los mods quedan para más adelante, como herramienta de operación para el equipo técnico (lotes en curso, costes, errores).

## Consecuencias

- La interfaz no se ve en la terminal: allí el flujo sigue en la conversación.
- Hay una segunda app React (`web/lanzador`) que la imagen Docker compila junto al informe.
- Paleta: modo claro blanco y amarillo; modo oscuro carbón y naranja (preferencia de Lean Improvements, 2026-12-05).
