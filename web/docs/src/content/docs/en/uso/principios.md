---
title: "Principles of Kaizen RRHH"
description: "The ethical contract of the project and how each principle is checked in code."
---

This document is the ethical contract of the project. No recipe, tool or change gets into the repository if it breaks any of these principles. Principles 1, 3, 4 and 5 have automatic checks in `servidor/test/`; 2 and 6 also depend on the review of each change.

## 1. The AI never rejects a CV

There are no scores, rankings, "suitable / not suitable", "meets / does not meet" or automatic filters.

**How the code guarantees it**
- The JSON schemas of the recipes cannot have score, ranking or verdict fields (`servidor/test/principios.test.ts`).
- Every result goes through `guardar_resultado`, which refuses rejection language ("not suitable", "discard", "not recommended"…). If it still fails after several attempts, it does not reach the report: the document is left for manual reading.

## 2. Rescue, do not evaluate

The AI reads the CV with the job in mind and brings out what is relevant and transferable. The rest of the CV is always visible: the report links to the full CV in every application.

**How it is guaranteed**: the `enfocar-cv` recipe only has rescue sections (`relevante`, `transferible`, `suele_pasarse_por_alto`). There is no section for shortcomings.

## 3. A person always decides

The tool speeds up the review; it does not replace it. The states ("pending", "interview", "reviewed") and the notes are set by the HR person, never by the model.

**How it is guaranteed**
- The MCP server offers no tools to sort or filter applications.
- Applications appear in order of arrival. `servidor/test/principios.test.ts` checks both.
- The filters in the report are based on facts ("mentions FastAPI") and always say how many applications they hide.

## 4. The model interprets and the code calculates

Amounts are calculated by deterministic code with versioned tables in `datos/normativa/`, never by the model. Today that means Social Security contributions only; severance and settlements are not calculated.

## 5. Always evidence

Every statement carries the literal quote from the source document. The server checks that the quote really appears in it (`servidor/src/citas.ts`). If it does not, the report marks it as an unverified quote.

## 6. Open source and privacy by design

- No real data in the repository: only synthetic data (`datos/sinteticos/`).
- The documents, processes and reports stay on the user's computer. The only thing that leaves it is the pseudonymised text that Claude (Anthropic) reads.
- Identifying data is hidden by patterns before Claude reads a document of the process (`servidor/src/anonimizacion.ts`). Something can slip through: that is why the "Check" step exists.
- Reports are local files, without external requests, with a confidentiality and deletion notice.

## Notice

Kaizen RRHH is not legal advice. Recruitment is a high-risk area under the EU AI Act: read [EU AI Act and employment law](/kaizen-rrhh/en/uso/reglamento-ia/) and [Privacy and GDPR](/kaizen-rrhh/en/uso/privacidad-rgpd/) before using it in production.
