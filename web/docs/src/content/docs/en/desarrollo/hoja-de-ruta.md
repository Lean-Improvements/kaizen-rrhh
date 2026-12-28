---
title: "Roadmap"
description: "Product phases, agent architecture and pending stages."
---

Last updated: 27 December 2026.

Kaizen RRHH is a platform of AI modules for HR. All of them share the same engine (hide data, share out the reading, validate and generate the report), the same `/rrhh` panel and the same [principles](/kaizen-rrhh/en/uso/principios/). Each module adds recipes and, where there are amounts, deterministic code with tables from `datos/normativa/`.

## Product phases

| Phase | Module | What it adds | Status |
|---|---|---|---|
| 1 | Recruitment and documents | Review applications, turn CVs into data, analyse documents | Done (v0.3.1, tested on Linux) |
| 2 | Contributions | Spanish Social Security calculations with official tables, versioned by year | In testing: general scheme, 2026 table |
| 3 | Specialised documents | Contracts, payslips, sick notes and certificates in depth | Pending |
| 4 | Labour relations | Collective agreements, settlements and severance | Pending |

## Agent architecture (goal)

Each module has its **orchestrator** (a skill, such as `procesar`) and its own **specialised agents**, one per task. If the task is to analyse, its agents only analyse; if it is contributions, its agents extract the data and code does the calculation, never the AI. They all have a single task, only the tools they need, a result validated by the server and an isolated context.

Two modules follow this pattern today: phase 1, with `procesar` and `lector-rrhh`, and phase 2, with `cotizaciones` and `lector-nominas`. The next step is one agent per recipe.

## Stages, in order

### Stage 1 - Publication on GitHub
- `Lean-Improvements/kaizen-rrhh` repository with CI on Linux and Windows.
- Done when `claude plugin marketplace add Lean-Improvements/kaizen-rrhh` installs the plugin on a clean machine.

### Stage 2 - Before using it with real data
- Legal review: role of each organisation, impact assessment and information to the people affected.
- Full deletion of a process from the panel.
- Measure bias: the same CV with different names, ages and genders has to give the same result.
- Review of the 2026 contribution table by a person (`revisado_por`).
- Locking between two Claude windows open at once.
- Test CV in PDF with hidden instructions. The current defence is in [ADR 0007](/kaizen-rrhh/en/desarrollo/adr/0007-defensa-prompt-injection/).

### Stage 3 - Windows and macOS
- Starting the server without Node installed, file picker, documents folder in OneDrive and accents in paths.
- Done when an HR person installs it and completes a process without help.

### Stage 4 - Contributions: extend
- 2027 table, part-time work, work-study training contracts, occupational contingencies and reductions.

### Stage 5 - Phase 3: specialised documents
- Specific recipes per type of document, based on `analizar-documento`, with quoted fields and key dates.

### Stage 6 - Phase 4: labour relations
- Collective agreements (tables in `datos/normativa/convenios/`), settlements and severance calculated by code.

### Later
- Web and mobile version as a remote connector.

## Rules for any new module
- It follows the principles and passes `servidor/test/principios.test.ts`.
- Only synthetic data in the repository.
- Amounts always by code, with versioned tables and their official source.
- Every document goes through the defence in ADR 0007.
