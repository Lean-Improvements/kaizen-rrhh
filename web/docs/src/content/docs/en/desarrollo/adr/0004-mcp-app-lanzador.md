---
title: "ADR 0004: the interface for HR is an MCP App, not a mod"
sidebar:
  label: "0004 · The interface for HR is an MCP App, not a mod"
---

- Status: superseded by [ADR 0006](/kaizen-rrhh/en/desarrollo/adr/0006-panel-como-mod/)
- Date: 2026-12-05

## Context

The users work in HR and are not Claude experts. They need to launch batches without typing commands or installing anything else. We considered two options: mods of the Claude desktop app (panels next to the chat) and MCP Apps (interfaces that the MCP server draws inside the conversation).

## Decision

An MCP App ("Batch launcher") with the standard extension `io.modelcontextprotocol/ui`:

- It travels with the server: whoever connects the plugin has it, in Cowork, claude.ai and the desktop app.
- It is an open standard, in line with an open-source project.
- It reuses the existing tools, so the principles are checked in a single place.

Mods are left for later, as an operations tool for the technical team (running batches, costs, errors).

## Consequences

- The interface is not visible in the terminal: there the flow stays in the conversation.
- There is a second React app (`web/lanzador`) that the Docker image compiles together with the report.
- Palette: light mode in white and yellow; dark mode in charcoal and orange (Lean Improvements preference, 2026-12-05).
