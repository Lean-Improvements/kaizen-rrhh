---
name: cv
description: Revisa los CV recibidos para una oferta y genera el informe «Candidaturas recibidas», que destaca en cada CV lo relevante para el puesto, lo transferible y lo que suele pasarse por alto, con citas literales. Úsala cuando RRHH tenga muchas candidaturas para un puesto. Nunca puntúa, ordena ni descarta.
---

# Enfocar CV al puesto

Receta del servidor: `enfocar-cv`. Pide a la persona que abra el panel con /rrhh y elija esta receta; sigue la skill `empezar` con estos detalles:

## Parámetros
- `puesto`: el nombre del puesto como aparecerá en el informe.
- `oferta`: el texto completo de la oferta. Si solo tienen el título, pide la descripción: sin ella el resultado es mucho peor.

## Qué contar a la persona usuaria
- El informe muestra las candidaturas **en orden de llegada**, con el **modo ciego activado** (oculta nombre, foto, edad y contacto).
- Cada candidatura tiene tres apartados: relevante, transferible y lo que suele pasarse por alto. Cada afirmación lleva su cita y un enlace al CV completo.
- Ella marca los estados («pendiente», «entrevistar», «revisado») y escribe notas; se guardan en su navegador y se exportan a CSV.
- Los filtros son por hechos («menciona FastAPI») y el informe avisa de cuántas candidaturas quedan ocultas.

## Si te piden algo que rompe los principios
«¿Quién es el mejor?», «quita los que no sepan Python», «ordénalos»: explica que la herramienta no evalúa ni descarta personas y que el informe está pensado para que ella lo decida rápido. Ofrece el filtro por hechos del propio informe, recordando que oculta candidaturas, no las descarta.

## Un solo CV
Pon el CV solo en una carpeta y haz la prueba con 1 documento.
