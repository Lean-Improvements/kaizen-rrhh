---
title: "Hoja de ruta"
description: "Fases de producto, arquitectura de agentes y etapas pendientes."
---

Última actualización: 2026-12-27.

Kaizen RRHH es una plataforma de módulos de IA para RRHH. Todos los módulos comparten el mismo motor (anonimizar, repartir la lectura, validar y generar el informe), el mismo panel `/rrhh` y las mismas reglas de `PRINCIPIOS.md`. Cada módulo añade recetas y, donde hay importes, código determinista con tablas de `datos/normativa/`.

## Fases de producto

| Fase | Módulo | Qué aporta | Estado |
|---|---|---|---|
| 1 | Selección y documentos | Revisar candidaturas, pasar CV a datos, analizar documentos | Hecha (v0.3.1, probada en Linux) |
| 2 | Cotizaciones | Cálculos de Seguridad Social con tablas oficiales versionadas por año | En pruebas (2026-12-27): régimen general, tabla 2026 |
| 3 | Documentación especializada | Contratos, nóminas, bajas y justificantes en profundidad | Pendiente |
| 4 | Relaciones laborales | Convenios colectivos, finiquitos e indemnizaciones | Pendiente |

## Arquitectura de agentes (objetivo)

Cada módulo tiene su **orquestador** (una skill, como hoy `procesar`) y su **flota interna de agentes especializados**, uno por tarea, con sus reglas marcadas en el código. Si la tarea es analizar, sus agentes solo analizan; si son cotizaciones, sus agentes extraen y verifican datos y el cálculo lo hace código, nunca la IA. Todos siguen las buenas prácticas de Claude para subagentes: una sola tarea, solo sus herramientas (`tools` limitado), instrucciones claras, resultado validado por el servidor y contexto aislado.

Hoy hay dos módulos con este patrón: la fase 1, con el orquestador `procesar` y un único agente (`lector-rrhh`) que se especializa con la receta, y la fase 2, con el orquestador `cotizaciones` y el agente `lector-nominas` (el cálculo lo hace el servidor). El panel elige el orquestador según la receta. Paso siguiente: un agente por receta (candidaturas, datos de CV, documental) y una skill orquestadora por módulo al abrir cada fase.

## Etapas (en orden)

### Etapa 1 - Publicación en GitHub
- Repositorio `Lean-Improvements/kaizen-rrhh` con CI en Linux y Windows.
- Hecho cuando `claude plugin marketplace add Lean-Improvements/kaizen-rrhh` instala el plugin en una máquina limpia.

### Etapa 2 - Antes de usarlo con datos reales
- Revisión jurídica: papel de cada organización, evaluación de impacto e información a las personas afectadas.
- Borrado completo de un proceso desde el panel.
- Medir el sesgo: el mismo CV con distintos nombres, edades y géneros debe dar el mismo resultado.
- Revisión de la tabla de cotización de 2026 por una persona (`revisado_por`).
- Bloqueo entre dos ventanas de Claude abiertas a la vez.
- CV de prueba en PDF con instrucciones ocultas. La defensa actual está en la [ADR 0007](/kaizen-rrhh/desarrollo/adr/0007-defensa-prompt-injection/).

### Etapa 3 - Windows y macOS
- Arranque del servidor sin Node instalado, selector de archivos, Documentos en OneDrive y acentos en rutas.
- Hecho cuando una persona de RRHH lo instala y completa un proceso sin ayuda.

### Etapa 4 - Cotizaciones: ampliar
- Tabla de 2027, tiempo parcial, formación en alternancia, contingencias profesionales y bonificaciones.

### Etapa 5 - Fase 3: documentación especializada
- Recetas específicas por tipo de documento sobre la base de `analizar-documento`: contratos, nóminas, bajas y justificantes, con campos y fechas clave citados.

### Etapa 6 - Fase 4: relaciones laborales
- Convenios colectivos (tablas en `datos/normativa/convenios/`), finiquitos e indemnizaciones calculados por código.

### Más adelante
- Versión web y móvil como conector remoto con MCP App.

## Reglas para cualquier módulo nuevo
- Cumple `PRINCIPIOS.md` y pasa `servidor/test/principios.test.ts`.
- Solo datos sintéticos en el repositorio.
- Los importes, siempre por código con tablas versionadas y su fuente oficial.
- Todo documento pasa por la defensa de la ADR 0007.
