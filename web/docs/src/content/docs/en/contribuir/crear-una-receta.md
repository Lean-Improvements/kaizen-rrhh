---
title: "Create a recipe"
description: "The three files of a recipe and the rules the server checks."
---

A recipe is a folder in `recetas/<name>/` with three files. The keys are in Spanish because the code reads them that way.

## `receta.yaml`

```yaml
nombre: mi-receta           # identifier
version: 0.1.0
titulo: Título para RRHH    # title shown to HR
descripcion: Qué hace, en una o dos frases.
resumen: Una frase para la tarjeta del panel.
posicion: 4                 # order of the cards in the panel
estado: borrador            # draft: remove this line once a maintainer has reviewed it
parametros:                 # what the user has to fill in
  - nombre: puesto
    descripcion: Qué tiene que escribir la persona usuaria
informe:
  titulo: "Título del informe: {{ puesto }}"
  eyebrow: Texto pequeño sobre el título
  elemento: Candidatura     # what each document is called in the report
  secciones:                # paths in the output JSON and their titles
    - [relevante, Relevante para el puesto]
  facetas:                  # lists of texts to filter by
    - {ruta: hechos.tecnologias, etiqueta: "Menciona:"}
  subtitulo: hechos.ubicacion
```

## `prompt.md`

Instructions for the subagent that reads each document, with `{{ parameter }}` placeholders. The document arrives separately and pseudonymised, in the `documento` field, between random delimiters. The `oferta` parameter (the job offer) also arrives separately. The prompt must include the rules of the principles: do not assess, quote literally, do not infer personal data and respect the pseudonymisation markers.

## `schema.json`

JSON Schema of the output. The server validates every result with it before saving. The loader checks that:

- Every object has `additionalProperties: false` and all its properties in `required`.
- No field is named like an assessment (`puntuacion`, `ranking`, `apto`, `veredicto`, `encaje`…; full list in `servidor/src/principios.ts`).

Also, make each statement an object `{texto, cita}` (or `{nombre, valor, cita}`), so that the report can link the quote to the document.

## Report interface

You do not need a template: the shared interface (`web/informe/`, React) draws any recipe from the `informe` block in `receta.yaml`.

## Before the pull request

1. Add synthetic test data.
2. Get `pnpm build` and `pnpm test` passing (they include the principles tests).
3. Explain in the pull request how it respects each principle.

Recipes with `estado: borrador` cannot be used until a maintainer reviews them and removes that line.
