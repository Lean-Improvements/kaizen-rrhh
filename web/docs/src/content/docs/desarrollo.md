---
title: Preparar el entorno
description: Estructura del repositorio, cómo compilar y probar el plugin, y cómo funciona esta web.
---

## El repositorio

```
plugin/       el panel (/rrhh), las skills y los agentes lectores
servidor/     servidor MCP local en TypeScript: oculta, valida, calcula y genera el informe
web/informe/  el informe: React compilado a un único HTML
web/docs/     esta web de documentación (Astro Starlight)
recetas/      una carpeta por tarea: configuración, prompt y esquema de salida
datos/        tablas oficiales de cotización y datos sintéticos
docs/         la documentación que se lee en el propio repositorio
```

Cómo encajan las piezas: [Arquitectura](/kaizen-rrhh/desarrollo/arquitectura/).

## Compilar y probar

Necesitas Node 20+ y pnpm:

```bash
pnpm install
pnpm build
pnpm test
claude plugin validate plugin && claude plugin test plugin
```

- `pnpm build` compila el informe y empaqueta `plugin/servidor/kaizen-rrhh.mcpb`.
- `pnpm test` ejecuta los tests de principios, del servidor y del informe.
- La última línea comprueba el panel.

Sin Node en tu ordenador, con Docker:

```bash
docker run --rm -v "$PWD":/app -w /app -e COREPACK_ENABLE_DOWNLOAD_PROMPT=0 node:22-alpine \
  sh -c "corepack enable && pnpm install && pnpm build && pnpm test"
```

Para probar el panel, instala el plugin desde tu copia: `claude plugin marketplace add "$PWD"`.

## El paquete `.mcpb`

`plugin/servidor/kaizen-rrhh.mcpb` es lo que se instala, así que va en el repositorio. Si cambias el
servidor, el informe, una receta o las tablas de normativa, ejecuta `pnpm build` y sube el `.mcpb`
recompilado. La CI (Linux y Windows) compila de nuevo y falla si el paquete subido no corresponde al
código.

## La web de documentación

Esta web vive en `web/docs/` y es un proyecto aparte: tiene su propio `package.json` y su propio
`pnpm-lock.yaml`, fuera del workspace del plugin, para que Astro no se instale en la CI del plugin.
Necesita Node 22.

```bash
cd web/docs
pnpm install
pnpm dev
```

Sirve la web en `http://localhost:4321/kaizen-rrhh/` con recarga en caliente. `pnpm build` la deja en
`web/docs/dist/` y falla si un enlace interno apunta a una página o un encabezado que no existe.

El español se sirve en la raíz y el inglés bajo `/en/`, con los mismos nombres de página. Cada página
está en los dos idiomas: si cambias uno, cambia también el otro. Los enlaces internos llevan la base
(`/kaizen-rrhh/...`).

La documentación de `docs/` y la de esta web se leen en sitios distintos y pueden decir lo mismo. Si
cambias una, revisa si la otra tiene que cambiar también.

Cada push a `main` que toca `web/docs/` publica la web en GitHub Pages
(`.github/workflows/docs.yml`). Un pull request que la toca solo la compila.
