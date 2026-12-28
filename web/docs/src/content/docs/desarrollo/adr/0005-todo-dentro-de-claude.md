---
title: "ADR 0005: todo dentro de Claude, sin API key ni Docker"
sidebar:
  label: "0005 · Todo dentro de Claude, sin API key ni Docker"
---

- Estado: aceptada
- Fecha: 2026-12-05
- Sustituye a: 0001 (servidor Starlette) y a la parte de despliegue de 0003 y 0004

## Contexto

La primera versión llamaba a la Message Batches API con una API key propia (facturación aparte de la suscripción de Claude) y se desplegaba con Docker y Postgres. La usuaria final es de RRHH, no programadora: crear una API key, cargar saldo o abrir una terminal es una barrera.

## Decisión

- La lectura la hace **Claude en la conversación**, con el plan de la persona usuaria. La skill `procesar` reparte los documentos entre subagentes `lector-rrhh` en paralelo.
- Un **servidor MCP local en TypeScript**, empaquetado como **MCPB dentro del plugin** (vía oficial para servidores locales), hace lo determinista: anonimizar, validar, guardar y generar el informe. Datos en JSON en `Documentos/kaizen-rrhh`.
- El lanzador y el informe son **MCP Apps**. El lanzador escribe en la conversación (`sendMessage`) para que Claude procese.
- El servidor Python con Batches API se retira del repositorio.

## Consecuencias

- Sin costes aparte ni instalación técnica. Se instala como cualquier plugin.
- Los volúmenes grandes consumen el uso del plan y pueden repartirse en varias sesiones; el lanzador permite continuar.
- Sin salida estructurada forzada por la API: la validación local (Ajv, principios, citas) y los reintentos lo compensan.
- Sin documentar: que el MCPB cargado desde un plugin use el Node que trae la app de Claude. Hay que probarlo en macOS, Windows y Linux, en la pestaña Code y en Cowork.
