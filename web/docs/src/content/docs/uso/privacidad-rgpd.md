---
title: "Privacidad y RGPD"
description: "Qué datos salen de tu ordenador, qué plan de Claude usar y qué tiene que hacer tu organización."
---

> Esto no es asesoramiento legal. Revísalo con tu DPO o tu asesoría antes de usar Kaizen RRHH con datos reales.
> Última revisión de las fuentes: 27-12-2026.

## Qué sale de tu ordenador

- **Se quedan en tu ordenador** los documentos originales, el mapa que relaciona cada marcador con el dato oculto, los procesos y los informes (`kaizen-rrhh`, dentro de Documentos o de tu carpeta personal).
- **Se envía a Anthropic** el texto de cada documento con los datos identificativos sustituidos por marcadores, el puesto y la oferta. Lo procesa Claude con la cuenta de quien lo usa.

Ese texto es **seudonimizado, no anónimo**: sigue siendo dato personal y el RGPD se aplica. La ocultación funciona por patrones y puede fallar. Revisa siempre el paso «Comprobar» y la prueba.

## Qué plan de Claude usar

| | Planes de consumo (Free, Pro, Max) | Planes comerciales (Team, Enterprise, API) |
|---|---|---|
| Entrenamiento | Sí, si el ajuste está activado | No, salvo que la organización lo elija |
| Conservación | 5 años con el ajuste activado; si no, 30 días | 30 días de forma estándar |
| Contrato de encargo | No es el previsto para tratar datos por cuenta de una empresa | [DPA](https://www.anthropic.com/legal/data-processing-addendum) con cláusulas contractuales tipo |

Para datos de candidaturas o de plantilla usa un **plan comercial** con su contrato de encargo (art. 28 RGPD), y revisa las transferencias internacionales. Fuente: [uso de datos en Claude Code](https://code.claude.com/docs/en/data-usage.md). Compruébalo antes de decidir: las condiciones cambian.

## Copias en tu ordenador

- `kaizen-rrhh/entrada`, `kaizen-rrhh/informes` y `kaizen-rrhh/.procesos` (carpeta oculta).
- Las **transcripciones de Claude Code** en `~/.claude/projects/`, en texto plano, 30 días por defecto. Las de la app de escritorio pueden no tener ese límite. Contienen el texto seudonimizado.
- Las notas y estados que escribes en un informe, en el almacenamiento de tu navegador.
- Los CSV que exportes.

Nada de esto se cifra: activa el cifrado de disco.

## Datos especialmente protegidos (art. 9)

Un parte de baja, una afiliación sindical o una discapacidad son categorías especiales. Kaizen RRHH **no las oculta**: Claude lee ese texto. No proceses esos documentos sin una excepción del art. 9.2 aplicable y sin haberlo valorado en la evaluación de impacto.

## Decisiones automatizadas (art. 22)

Kaizen RRHH no decide, puntúa ni ordena. Pero no basta con que una persona figure en el proceso: su intervención tiene que ser **efectiva**, con capacidad y tiempo para apartarse de lo que señala la herramienta ([nota de la AEPD](https://www.aepd.es/guias/Nota-RD-723-2026-AI-00009-2026.pdf)). Lee el documento completo, no solo lo destacado.

## Lo que tiene que hacer cada organización

- Fijar la base jurídica e informar a las personas afectadas, también del uso de IA (arts. 6, 13 y 14).
- Hacer una evaluación de impacto ([lista de la AEPD](https://www.aepd.es/documento/listas-dpia-es-35-4.pdf)) e incluirlo en el registro de actividades.
- Atender los derechos de acceso, rectificación, supresión, oposición y limitación. Cada proceso está en un fichero JSON y en su carpeta: búscalos por el nombre del documento.
- Informar a la plantilla y a su representación: ver [Normativa laboral española](/kaizen-rrhh/uso/reglamento-ia/#normativa-laboral-española).

## Conservación y borrado

Fija plazos por separado antes de empezar:

1. **Documentos e informes**: el plazo de tu política de selección o de personal.
2. **Bloqueo** (art. 32 LOPDGDD): al suprimir, los datos quedan bloqueados mientras puedan exigirse responsabilidades. Consulta cómo aplicarlo; borrar sin más puede no ser correcto.
3. **Registros del sistema de IA**: al menos 6 meses cuando se apliquen las obligaciones de alto riesgo (art. 26.6 del Reglamento de IA).

Para borrar un proceso hoy hay que hacerlo **a mano**: su carpeta en `entrada`, sus ficheros en `informes`, su JSON en `.procesos`, las transcripciones de Claude Code y los CSV. No hay todavía un botón que lo haga.
