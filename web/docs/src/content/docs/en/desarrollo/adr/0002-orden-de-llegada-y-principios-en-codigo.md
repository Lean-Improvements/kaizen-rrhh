---
title: "ADR 0002: the principles are checked in code"
sidebar:
  label: "0002 · The principles are checked in code"
---

- Status: accepted
- Date: 2026-12-03

## Decision

- Recipe schemas cannot have assessment fields: the loader rejects them.
- Every model output goes through `guardar_resultado`. If it contains rejection language, it is kept out of the report and the application is marked for manual reading; it never disappears.
- Applications are shown in order of arrival (the modification date of the file), and results are matched by the document identifier.
- The MCP server has no tools or parameters to sort, score or filter people.
- Quotes are checked against the pseudonymised document.

## Consequences

A pull request that breaks a principle breaks the tests in `servidor/test/principios.test.ts`.
