---
title: "Principios de Kaizen RRHH"
description: "El contrato ético del proyecto y cómo se comprueba cada principio en el código."
---

Este documento es el contrato ético del proyecto. Ninguna receta, herramienta o cambio entra en el repositorio si viola alguno de estos principios. Los principios 1, 3, 4 y 5 tienen comprobaciones automáticas en `servidor/test/`; el 2 y el 6 dependen también de la revisión de cada cambio.

## 1. La IA nunca descarta un CV

No hay puntuaciones, rankings, «apto / no apto», «cumple / no cumple» ni filtros automáticos.

**Cómo se garantiza en el código**
- Los esquemas JSON de las recetas no pueden tener campos de nota, ranking ni veredicto (`servidor/test/principios.test.ts`).
- Cada resultado pasa por `guardar_resultado`, que rechaza el lenguaje de descarte («no apto», «descartar», «no recomendado»…). Si tras varios intentos no cumple, no llega al informe: el documento queda para lectura manual.

## 2. Rescatar, no evaluar

La IA lee el CV con los ojos del puesto y saca a la luz lo relevante y lo transferible. El resto del CV siempre sigue visible: el informe enlaza el CV completo en cada candidatura.

**Cómo se garantiza**: la receta `enfocar-cv` solo tiene apartados de rescate (`relevante`, `transferible`, `suele_pasarse_por_alto`). No existe un apartado de carencias.

## 3. Siempre decide una persona

La herramienta acelera la revisión, no la sustituye. Los estados («pendiente», «entrevistar», «revisado») y las notas los pone la persona de RRHH, nunca el modelo.

**Cómo se garantiza**
- El servidor MCP no ofrece herramientas para ordenar ni filtrar candidaturas.
- Las candidaturas salen en orden de llegada. Ambas cosas las comprueba `servidor/test/principios.test.ts`.
- Los filtros del informe son por hechos («menciona FastAPI») y siempre avisan de cuántas candidaturas ocultan.

## 4. El modelo interpreta y el código calcula

Los importes los calcula código determinista con tablas versionadas en `datos/normativa/`, nunca el modelo. Hoy solo hay cotizaciones; no se calculan finiquitos ni indemnizaciones.

## 5. Evidencia siempre

Cada afirmación lleva la cita literal del documento de origen. El servidor comprueba que la cita aparece de verdad en el documento (`servidor/src/citas.ts`). Si no aparece, el informe la marca como «cita no verificada».

## 6. Código abierto y privacidad por diseño

- Sin datos reales en el repositorio: solo datos sintéticos (`datos/sinteticos/`).
- Los documentos, los procesos y los informes se quedan en el ordenador de quien lo usa. Lo único que sale es el texto seudonimizado que lee Claude (Anthropic).
- Los datos identificativos se ocultan por patrones antes de que Claude lea un documento del proceso (`servidor/src/anonimizacion.ts`). Puede escaparse alguno: por eso existe el paso «Comprobar».
- Los informes son ficheros locales, sin peticiones externas, con aviso de confidencialidad y de borrado.

## Aviso

Kaizen RRHH no es asesoramiento legal. La selección de personal es un ámbito de alto riesgo según el Reglamento Europeo de IA: revisa [Reglamento de IA y normativa laboral](/kaizen-rrhh/uso/reglamento-ia/) y [Privacidad y RGPD](/kaizen-rrhh/uso/privacidad-rgpd/) antes de usarlo en producción.
