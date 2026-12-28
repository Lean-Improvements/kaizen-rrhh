---
title: "ADR 0006: la interfaz es un panel (mod) junto al chat"
sidebar:
  label: "0006 · La interfaz es un panel (mod) junto al chat"
---

- Estado: aceptada
- Fecha: 2026-12-05
- Sustituye a: 0004 (lanzador como MCP App)

## Contexto

El objetivo es que cualquier empresa o persona lo instale en su ordenador con dos comandos y lo use en Claude Code. Probamos el lanzador como MCP App: la documentación dice que Claude Code no dibuja MCP Apps, y en la pestaña Code la interfaz no podía llamar a su servidor («IPC not available») ni enviar mensajes sin que la persona pulsara Enter.

## Decisión

- La interfaz es un **mod** del propio plugin: un panel junto al chat que se abre con `/rrhh` (`plugin/hooks/register.tsx`).
- El panel llama al servidor local con `$.mcp.call` y le pide a Claude que lea con `$.prompt.submit`: los botones avanzan solos.
- Lo visual (cabecera con los pasos, cifras, barra de progreso) se dibuja en SVG; la terminal muestra el texto equivalente.
- Los documentos se añaden desde el panel con el selector de archivos del sistema; si no hay selector, se abre la carpeta del proceso para arrastrarlos.
- El informe sigue siendo el HTML de `web/informe`, que el panel abre en el navegador.
- El lanzador MCP App se retira del repositorio.

## Consecuencias

- Funciona en la terminal, en la pestaña Code de la app de escritorio y en VS Code. No en Cowork, claude.ai ni el móvil: para eso, en el futuro, conector remoto + MCP App.
- En organizaciones con políticas de mods restrictivas, el administrador tendrá que aprobar el plugin como mod de la organización.
