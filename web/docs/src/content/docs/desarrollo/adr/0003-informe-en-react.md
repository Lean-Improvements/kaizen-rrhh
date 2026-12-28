---
title: "ADR 0003: la interfaz del informe es una app React compilada a un único HTML"
sidebar:
  label: "0003 · La interfaz del informe es una app React compilada a un único HTML"
---

- Estado: aceptada (despliegue sustituido por la ADR 0005)
- Fecha: 2026-12-05

## Contexto

El informe necesita interacción (modo ciego, filtros, estados, notas, visor del documento) y debe seguir siendo un único fichero que funcione sin conexión y sin peticiones externas. El stack de frontend del equipo es React + pnpm + Docker, con el design system de Lean Improvements.

## Decisión

- `web/informe/`: React 19, TypeScript y Tailwind 4 con los tokens del design system; pnpm como gestor.
- Vite + `vite-plugin-singlefile` compilan todo (JS, CSS, iconos) dentro de `index.html`.
- El servidor Python no renderiza HTML: prepara los datos y los inyecta, escapados, en `<script id="datos" type="application/json">`. Sigue siendo determinista y sin LLM.
- La imagen Docker compila la interfaz en una etapa `node:22-alpine` y la copia a `server/app/informes/plantillas/informe.html`. Para desarrollar hay un servicio `informe-dev` (perfil `dev`).

## Consecuencias

- El HTML compilado no se versiona: lo generan `pnpm build` o Docker. Los tests del servidor usan una plantilla mínima si no está compilado; los que comprueban la interfaz real se saltan con un aviso.
- Sustituye a las plantillas Jinja2 (`base.html.j2`, `plantilla.html.j2`) de la primera versión.
