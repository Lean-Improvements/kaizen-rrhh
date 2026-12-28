---
title: "Privacy and GDPR"
description: "What data leaves your computer, which Claude plan to use and what your organisation has to do."
---

> This is not legal advice. Review it with your data protection officer or your advisers before using Kaizen RRHH with real data.
> Sources last checked: 27 December 2026.

## What leaves your computer

- **These stay on your computer**: the original documents, the map that links each marker to the hidden data, the processes and the reports (`kaizen-rrhh`, inside your documents folder or your home folder).
- **This is sent to Anthropic**: the text of each document with the identifying data replaced by markers, the job title and the job offer. Claude processes it with the account of whoever uses it.

That text is **pseudonymised, not anonymous**: it is still personal data and the GDPR applies. Hiding works by patterns and can fail. Always review the "Check" step and the trial.

## Which Claude plan to use

| | Consumer plans (Free, Pro, Max) | Commercial plans (Team, Enterprise, API) |
|---|---|---|
| Training | Yes, if the setting is on | No, unless the organisation chooses to |
| Retention | 5 years with the setting on; otherwise 30 days | 30 days as standard |
| Processing agreement | Not intended for processing data on behalf of a company | [DPA](https://www.anthropic.com/legal/data-processing-addendum) with standard contractual clauses |

For applicant or employee data, use a **commercial plan** with its processing agreement (art. 28 GDPR), and review international transfers. Source: [data usage in Claude Code](https://code.claude.com/docs/en/data-usage.md). Check it before deciding: terms change.

## Copies on your computer

- `kaizen-rrhh/entrada`, `kaizen-rrhh/informes` and `kaizen-rrhh/.procesos` (a hidden folder).
- The **Claude Code transcripts** in `~/.claude/projects/`, in plain text, 30 days by default. Those of the desktop app may not have that limit. They contain the pseudonymised text.
- The notes and states you write in a report, in your browser's storage.
- The CSV files you export.

None of this is encrypted: turn on disk encryption.

## Specially protected data (art. 9)

A sick note, trade union membership or a disability are special categories. Kaizen RRHH **does not hide them**: Claude reads that text. Do not process those documents without an applicable exception under art. 9.2 and without having assessed it in the impact assessment.

## Automated decisions (art. 22)

Kaizen RRHH does not decide, score or sort. But it is not enough for a person to appear in the process: their involvement has to be **effective**, with the ability and the time to depart from what the tool points out ([note from the AEPD, the Spanish data protection authority](https://www.aepd.es/guias/Nota-RD-723-2026-AI-00009-2026.pdf), in Spanish). Read the full document, not only the highlights.

## What each organisation has to do

- Set the legal basis and inform the people affected, including about the use of AI (arts. 6, 13 and 14).
- Carry out an impact assessment ([AEPD list](https://www.aepd.es/documento/listas-dpia-es-35-4.pdf)) and add it to the record of processing activities.
- Handle the rights of access, rectification, erasure, objection and restriction. Each process is in a JSON file and in its folder: look for them by the name of the document.
- Inform employees and their representatives: see [Spanish employment law](/kaizen-rrhh/en/uso/reglamento-ia/#spanish-employment-law).

## Retention and deletion

Set separate periods before you start:

1. **Documents and reports**: the period in your recruitment or personnel policy.
2. **Blocking** (art. 32 of the Spanish data protection act, LOPDGDD): when data is erased, it stays blocked for as long as liability can be claimed. Ask how to apply it; simply deleting may not be correct.
3. **Logs of the AI system**: at least 6 months once the high-risk obligations apply (art. 26.6 of the AI Act).

Today a process has to be deleted **by hand**: its folder in `entrada`, its files in `informes`, its JSON in `.procesos`, the Claude Code transcripts and the CSV files. There is no button for it yet.
