---
name: documentos
description: Identifica el tipo de cada documento de RRHH (contrato, nómina, parte de baja, certificado, justificante), extrae campos y fechas clave con cita literal y resume su contenido. Úsala para revisar o clasificar una carpeta de documentos variados.
---

# Analizar documentos

Receta del servidor: `analizar-documento`. Pide a la persona que abra el panel con /rrhh y elija esta receta; sigue la skill `empezar`.

## Parámetros
- `descripcion`: qué documentos son y para qué se revisan («contratos vigentes del centro de Valencia», «justificantes de ausencia de noviembre»).

## Qué contar a la persona usuaria
- Cada documento aparece con su tipo, un resumen, los campos clave y las fechas, todo con cita literal.
- Si un documento contiene datos especialmente protegidos (salud, afiliación sindical…), el informe lo indica sin copiar su contenido.
- La herramienta no calcula importes ni da opiniones legales. Para comprobar las cotizaciones de unas nóminas está la receta `revisar-cotizacion`, donde calcula el código y no la IA. Los finiquitos no están disponibles.
