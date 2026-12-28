---
title: "Crear una receta"
description: "Los tres ficheros de una receta y las reglas que comprueba el servidor."
---

Una receta es una carpeta en `recetas/<nombre>/` con tres ficheros.

## `receta.yaml`

```yaml
nombre: mi-receta
version: 0.1.0
titulo: Título para RRHH
descripcion: Qué hace, en una o dos frases.
resumen: Una frase para la tarjeta del panel.
posicion: 4                 # orden de las tarjetas en el panel
estado: borrador            # quita esta línea cuando la revise un técnico
parametros:
  - nombre: puesto
    descripcion: Qué tiene que escribir la persona usuaria
informe:
  titulo: "Título del informe: {{ puesto }}"
  eyebrow: Texto pequeño sobre el título
  elemento: Candidatura      # cómo se llama cada documento en el informe
  secciones:                 # rutas del JSON de salida y su título (máximo 3 columnas)
    - [relevante, Relevante para el puesto]
  facetas:                   # listas de textos por las que se puede filtrar
    - {ruta: hechos.tecnologias, etiqueta: "Menciona:"}
  subtitulo: hechos.ubicacion
```

## `prompt.md`

Instrucciones para el subagente que lee cada documento, con parámetros `{{ parametro }}`. El documento le llega aparte, anonimizado y en el campo `documento`, entre un delimitador aleatorio. El parámetro `oferta` también llega aparte. Debe incluir las reglas de los principios: no valorar, citar literalmente, no deducir datos personales y respetar los marcadores de seudonimización.

## `schema.json`

JSON Schema de la salida. El servidor valida con él cada resultado antes de guardarlo. Reglas que comprueba el cargador:

- Cada objeto tiene `additionalProperties: false` y todas sus propiedades en `required`.
- Ningún campo puede llamarse como una valoración (`puntuacion`, `ranking`, `apto`, `veredicto`, `encaje`…; lista completa en `servidor/src/principios.ts`).
- Cada afirmación es un objeto `{texto, cita}` (o `{nombre, valor, cita}`) para que el informe enlace la cita con el documento.

## Interfaz del informe

No hace falta plantilla: la interfaz común (`web/informe/`, React) pinta cualquier receta a partir del bloque `informe` de `receta.yaml`.

## Antes del PR

1. Añade datos sintéticos de prueba.
2. `pnpm test` en verde (incluye los tests de principios).
3. Explica en el PR cómo respeta cada principio.

Las recetas con `estado: borrador` no se pueden usar hasta que una persona mantenedora las revise y quite esa línea.
