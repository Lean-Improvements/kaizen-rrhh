---
title: "ADR 0002: los principios se comprueban en el código"
sidebar:
  label: "0002 · Los principios se comprueban en el código"
---

- Estado: aceptada
- Fecha: 2026-12-03

## Decisión

- Los esquemas de las recetas no pueden tener campos de valoración: el cargador los rechaza.
- Toda salida del modelo pasa por `guardar_resultado`. Si contiene lenguaje de descarte, se retira del informe y la candidatura queda marcada para lectura manual; nunca desaparece.
- Las candidaturas se presentan en orden de llegada (fecha de modificación del fichero) y los resultados se emparejan por el identificador del documento.
- El servidor MCP no tiene herramientas ni parámetros para ordenar, puntuar o filtrar personas.
- Las citas se verifican contra el documento seudonimizado.

## Consecuencias

Un PR que rompa un principio rompe los tests de `servidor/test/principios.test.ts`.
