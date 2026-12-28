---
title: "Contribuir a Kaizen RRHH"
description: "Cómo proponer un cambio: issues, ramas, tests, firma DCO y licencia."
---

Gracias por ayudar. Antes de nada, lee [los principios](/kaizen-rrhh/uso/principios/): es el contrato del proyecto. Puedes escribir issues y pull requests en español o en inglés.

## En resumen

1. Para algo que no sea pequeño, abre antes un issue y lo hablamos.
2. Haz un fork y crea una rama desde `main`.
3. Haz el cambio, con tests.
4. Firma los commits: `git commit -s`.
5. Abre un pull request contra `main` y explica qué cambia, por qué y cómo lo has comprobado.

## La regla que no se negocia

**Ningún cambio entra si viola los principios.** En particular:

- Nada de puntuaciones, rankings, veredictos («apto», «cumple») ni filtros automáticos de personas.
- Cada afirmación del modelo lleva una cita literal del documento de origen.
- Los importes los calcula código determinista, nunca el modelo.
- **Nunca subas datos reales, ni anonimizados**, tampoco en un issue o una captura. Solo datos inventados.

`servidor/test/principios.test.ts` comprueba buena parte. Un pull request con esos tests en rojo no se revisa.

## Preparar el entorno

Necesitas Node 20+ y pnpm, o Docker (el comando está en el [Desarrollo](/kaizen-rrhh/desarrollo/)).

```bash
pnpm install
pnpm build
pnpm test
claude plugin validate plugin && claude plugin test plugin
```

Si cambias el servidor, el informe, una receta o las tablas de normativa, incluye en el pull request el `plugin/servidor/kaizen-rrhh.mcpb` recompilado. Es lo que se instala, y la CI comprueba que corresponde al código.

Para probar el panel, instala el plugin desde tu copia: `claude plugin marketplace add "$PWD"`.

## Proponer una receta

1. Crea `recetas/<nombre>/` con `receta.yaml`, `prompt.md` y `schema.json`. La guía es [crear una receta](/kaizen-rrhh/contribuir/crear-una-receta/).
2. Añade datos sintéticos de prueba en `datos/sinteticos/`.
3. Ejecuta `pnpm build` y `pnpm test`.
4. Explica en el pull request qué tarea de RRHH resuelve y cómo respeta cada principio.

Toda receta nueva la revisa una persona mantenedora frente a los principios.

## Normativa

Las tablas de cotización y los convenios van en `datos/normativa/`, por año y con su fuente oficial en el propio fichero. Si cotejas una tabla con el BOE, dilo en el pull request: hoy la de 2026 está pendiente de esa revisión.

## Estilo

- TypeScript estricto y React. Funciones pequeñas.
- El código, los comentarios y la interfaz están en español. La documentación, en inglés y en español: **si cambias un idioma, cambia también el otro**. Si no dominas uno, dilo en el pull request y te ayudamos.
- Commits en imperativo.

## Firmar los commits (DCO)

Usamos el [Developer Certificate of Origin](https://developercertificate.org/). La opción `-s` añade una línea al commit:

```
Signed-off-by: Tu Nombre <tu.correo@ejemplo.com>
```

Con ella certificas que has escrito el código o que tienes derecho a aportarlo con la licencia del proyecto. Ese nombre y ese correo quedan públicos en el historial.

Para arreglar un commit sin firmar: `git commit --amend -s`. Para varios: `git rebase --signoff main`.

## Licencia

Tu contribución se publica con la [AGPL-3.0-only](https://github.com/Lean-Improvements/kaizen-rrhh/blob/main/LICENSE), como el resto del proyecto. **No hay CLA**: conservas los derechos sobre lo que escribes.

El enlace «Código fuente» al pie de cada informe permite cumplir la licencia. No lo quites.

## Errores y vulnerabilidades

Abre un issue con los pasos para reproducir el error, lo que esperabas y tu entorno, siempre con documentos inventados. Las vulnerabilidades van en privado: lee la [política de seguridad](/kaizen-rrhh/contribuir/seguridad/).
