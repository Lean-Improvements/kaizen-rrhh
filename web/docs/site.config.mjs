// Dónde se publica la web y dónde vive su código.
//
// Es el ÚNICO fichero que hay que tocar si la web se mueve, por ejemplo de GitHub Pages a un dominio
// propio. GitHub Pages sirve un sitio de proyecto bajo `/<repositorio>/`, de ahí `BASE`; un dominio
// propio servido en la raíz usa '/'.
//
// Los enlaces internos de las páginas llevan la base (`/kaizen-rrhh/...`) porque es lo que necesita
// el navegador. Después de cambiar `BASE`, compila: starlight-links-validator falla y lista cada
// enlace que queda por actualizar.

/** Origen de la web publicada, sin barra final. */
export const SITE = 'https://lean-improvements.github.io';

/** Ruta bajo la que se sirve la web: el nombre del repositorio en GitHub Pages. */
export const BASE = '/kaizen-rrhh';

/** Repositorio enlazado desde la cabecera («GitHub») y desde «Editar esta página». */
export const REPO_URL = 'https://github.com/Lean-Improvements/kaizen-rrhh';

/** Rama que abre «Editar esta página». Los pull requests van contra `main` (CONTRIBUTING). */
export const EDIT_BRANCH = 'main';
