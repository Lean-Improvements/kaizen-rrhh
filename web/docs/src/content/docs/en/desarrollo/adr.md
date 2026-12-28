---
title: "Decisions (ADR)"
description: "The architecture decisions of the project, with their context and consequences."
---

Each ADR records an architecture decision: the context, what was decided and its consequences. A superseded ADR is kept to explain why the project is the way it is.

| ADR | Status |
|---|---|
| [ADR 0001: MCP server on the Starlette app of the MCP SDK](/kaizen-rrhh/en/desarrollo/adr/0001-servidor-mcp-sobre-starlette/) | superseded by [ADR 0005](/kaizen-rrhh/en/desarrollo/adr/0005-todo-dentro-de-claude/) |
| [ADR 0002: the principles are checked in code](/kaizen-rrhh/en/desarrollo/adr/0002-orden-de-llegada-y-principios-en-codigo/) | accepted |
| [ADR 0003: the report interface is a React app compiled into a single HTML file](/kaizen-rrhh/en/desarrollo/adr/0003-informe-en-react/) | accepted (deployment superseded by [ADR 0005](/kaizen-rrhh/en/desarrollo/adr/0005-todo-dentro-de-claude/)) |
| [ADR 0004: the interface for HR is an MCP App, not a mod](/kaizen-rrhh/en/desarrollo/adr/0004-mcp-app-lanzador/) | superseded by [ADR 0006](/kaizen-rrhh/en/desarrollo/adr/0006-panel-como-mod/) |
| [ADR 0005: everything inside Claude, without an API key or Docker](/kaizen-rrhh/en/desarrollo/adr/0005-todo-dentro-de-claude/) | accepted (the launcher as an MCP App is superseded by [ADR 0006](/kaizen-rrhh/en/desarrollo/adr/0006-panel-como-mod/)) |
| [ADR 0006: the interface is a panel (mod) next to the chat](/kaizen-rrhh/en/desarrollo/adr/0006-panel-como-mod/) | accepted |
| [ADR 0007: defence against hidden instructions in documents](/kaizen-rrhh/en/desarrollo/adr/0007-defensa-prompt-injection/) | accepted |
