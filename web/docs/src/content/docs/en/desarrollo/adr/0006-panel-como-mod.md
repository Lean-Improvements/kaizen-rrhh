---
title: "ADR 0006: the interface is a panel (mod) next to the chat"
sidebar:
  label: "0006 · The interface is a panel (mod) next to the chat"
---

- Status: accepted
- Date: 2026-12-05
- Supersedes: 0004 (launcher as an MCP App)

## Context

The goal is for any company or person to install it on their computer with two commands and use it in Claude Code. We tried the launcher as an MCP App: the documentation says that Claude Code does not draw MCP Apps, and in the Code tab the interface could not call its server ("IPC not available") or send messages without the person pressing Enter.

## Decision

- The interface is a **mod** of the plugin itself: a panel next to the chat that opens with `/rrhh` (`plugin/hooks/register.tsx`).
- The panel calls the local server with `$.mcp.call` and asks Claude to read with `$.prompt.submit`: the buttons move things forward on their own.
- The visual parts (header with the steps, figures, progress bar) are drawn in SVG; the terminal shows the equivalent text.
- Documents are added from the panel with the system file picker; if there is none, the process folder opens so they can be dragged in.
- The report is still the HTML in `web/informe`, which the panel opens in the browser.
- The MCP App launcher is removed from the repository.

## Consequences

- It works in the terminal, in the Code tab of the desktop app and in VS Code. Not in Cowork, claude.ai or on mobile: for that, in the future, a remote connector + MCP App.
- In organisations with restrictive mod policies, the administrator will have to approve the plugin as an organisation mod.
