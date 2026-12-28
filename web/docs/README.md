# Web de documentación de Kaizen RRHH

La web pública de documentación, hecha con [Astro Starlight](https://starlight.astro.build) y publicada en
GitHub Pages por `.github/workflows/docs.yml`: https://lean-improvements.github.io/kaizen-rrhh/

El español se sirve en la raíz y el inglés bajo `/en/`.

## Ejecutarla

Es un proyecto aparte del plugin, con su propio `pnpm-lock.yaml`. Necesita **Node 22** y **pnpm**:

```bash
cd web/docs
pnpm install
pnpm dev
```

Sin Node en tu ordenador, desde la raíz del repositorio:

```bash
docker run --rm -it -p 4321:4321 -v "$PWD":/app -w /app/web/docs -e COREPACK_ENABLE_DOWNLOAD_PROMPT=0 node:22-alpine \
  sh -c "corepack enable && pnpm install && pnpm dev --host"
```

Starlight la sirve en http://localhost:4321/kaizen-rrhh/ con recarga en caliente. `pnpm build` la deja en
`dist/` y falla con un enlace interno roto; `pnpm preview` sirve ese build, que es la única forma de probar
el buscador.

## Dónde está cada cosa

| Ruta | Qué |
|---|---|
| `site.config.mjs` | URL, ruta base, repositorio y rama de «Editar esta página»: el único sitio donde cambiarlos |
| `astro.config.mjs` | Starlight: idiomas, menú, logo y plugins |
| `src/content/docs/` | páginas en español; `src/content/docs/en/` tiene el mismo árbol en inglés |
| `src/styles/theme.css` | colores, sacados de los del informe |
| `../../docs/assets/` | logo y capturas, compartidos con el README |

## Escribir una página

- Tres apartados: **uso** (quien usa el plugin en RRHH), **contribuir** y **desarrollo**.
- Cada página existe en los dos idiomas, con el mismo nombre de fichero. Si cambias una, cambia la otra
  en el mismo pull request.
- Los enlaces internos llevan la base y el idioma: `/kaizen-rrhh/uso/guia/`, o `/kaizen-rrhh/en/uso/guia/`
  desde una página en inglés. El build falla con un enlace a una página o un encabezado que no existe, o
  con una página que enlaza al otro idioma.
- Una página nueva se añade también al menú, en `astro.config.mjs`.
- La documentación de `docs/` y la de esta web se leen en sitios distintos y pueden decir lo mismo: si
  cambias una, revisa la otra.
- Solo datos inventados, como en el resto del repositorio.
