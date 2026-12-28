---
title: "EU AI Act and employment law"
description: "High-risk classification, dates, roles and Spanish employment law."
---

> This is not legal advice. Confirm the obligations and dates with your advisers.
> Sources last checked: 27 December 2026.

**Status: Kaizen RRHH has not passed a conformity assessment and has no CE marking.** Today it is a project to be evaluated with synthetic data.

## Classification

AI systems for recruiting or selecting people are on the **high-risk** list (Annex III, point 4.a, of [Regulation (EU) 2024/1689](https://eur-lex.europa.eu/eli/reg/2024/1689/oj)). We assume that classification for the application recipes:

- Art. 6.3 exempts some preparatory tasks, but we advise against relying on it. The [Commission's draft guidelines](https://digital-strategy.ec.europa.eu/en/library/draft-commission-guidelines-classification-high-risk-ai-systems) treat assessing whether experience fits a job offer as high risk, and "Review applications" does something very close.
- If there is profiling, the exemption never applies. Whoever relies on it has to document it and register (arts. 6.4 and 49.2).
- Being open source does not exempt a high-risk system (art. 2.12).

## Dates

| Obligation | From |
|---|---|
| Measures to support the team's AI literacy (art. 4) | 2 February 2025 |
| High-risk obligations of Annex III | **2 December 2027**, postponed by [Regulation (EU) 2026/1744](https://eur-lex.europa.eu/eli/reg/2026/1744/oj) |

## Who is who

| Role | Who it can be | What it involves |
|---|---|---|
| Provider | Whoever places the system on the market under their name. It may be Lean Improvements, or whoever modifies and offers it. **Pending legal analysis** | Risk management, documentation, conformity assessment, CE marking and registration (arts. 16, 43 and 47 to 49) |
| Deployer | The company that uses it in its recruitment | Oversight by competent people (26.2), logs for at least 6 months (26.6), information to employees and their representatives (26.7) and to applicants (26.11), and explanation of decisions (86) |

## Intended purpose

To help an HR person read documents, pointing out fragments with their literal quote. It is **not intended** to score, sort, filter or reject people, or to decide on contracts, pay or dismissals.

## What the design contributes

- No recipe can have score, ranking or verdict fields, and rejection language is refused (checked by tests).
- Applications appear in order of arrival and with the full document.
- Every statement carries a quote that the server looks for in the document.
- Each process records the recipe, version, person responsible and dates.

**Remaining risk:** highlighting more things in some CVs than in others also influences the reader. Bias between groups has not been measured yet.

## Spanish employment law

- **Art. 64.4.d of the [Workers' Statute](https://www.boe.es/buscar/act.php?id=BOE-A-2015-11430)**: inform the works council of the parameters, rules and instructions of algorithms that affect access to employment.
- **Art. 3.2.k of [Royal Decree 723/2026](https://www.boe.es/buscar/act.php?id=BOE-A-2026-19200)**, in force since 5 October 2026: inform each employee in writing about automated decision systems.
- **[Royal Decree-Law 39/2026](https://www.boe.es/boe/dias/2026/11/18/pdfs/BOE-A-2026-24121.pdf)**: equality and non-discrimination also when selecting with algorithmic systems. The job offer has to include the starting pay and the collective agreement.
