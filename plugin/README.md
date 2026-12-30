# Kaizen RRHH

Plugin de Claude Code para equipos de RRHH. Abre un panel junto al chat, oculta los datos identificativos en tu ordenador, le pide a Claude que lea cada documento y genera un informe donde cada afirmación lleva la cita de la que sale. **Nunca puntúa, ordena ni descarta a nadie: decide siempre una persona.**

> **Versión en pruebas: no la uses todavía con datos de personas reales.** No ha pasado una revisión jurídica ni una evaluación de conformidad. El software para seleccionar personas es de alto riesgo según el Reglamento europeo de IA. Pruébalo con los [documentos inventados](https://github.com/Lean-Improvements/kaizen-rrhh/tree/main/datos/sinteticos) del repositorio y lee [Reglamento de IA y normativa laboral](https://github.com/Lean-Improvements/kaizen-rrhh/blob/main/docs/es/ai-act.md).

*In English: a Claude Code plugin that helps HR teams read CVs, payslips and other HR documents. It masks identifying data locally, never scores, ranks or rejects people, and quotes its source for every statement. The interface is in Spanish. It is a test version: do not use it with real personal data yet. [English documentation](https://github.com/Lean-Improvements/kaizen-rrhh#readme).*

## Cómo se usa

```
/plugin install kaizen-rrhh --marketplace Lean-Improvements/kaizen-rrhh
```

Necesitas Claude Code y Node 20 o posterior. Solo se ha probado en Linux. Escribe `/rrhh`, elige una tarea y **después** añade los documentos. Con el panel cerrado, un archivo arrastrado al chat llega a Claude con todos sus datos personales.

Ejemplos:

1. **Revisar candidaturas.** Pega la oferta y añade los CV. El informe muestra, en orden de llegada, lo relevante y lo transferible de cada uno.
2. **Analizar documentos.** Añade contratos, justificantes o certificados. Obtienes el tipo, los campos clave y las fechas.
3. **Revisar cotizaciones.** Añade nóminas de 2026 del régimen general. El código calcula cada cuota y la compara con la nómina.

También puedes pasar CV a datos estructurados para tu ATS.

## Qué ejecuta en tu ordenador

- **Un servidor MCP local** (`servidor/kaizen-rrhh.mcpb`), con Node. Lee los documentos, oculta los datos, valida lo que devuelve Claude y crea el informe. Se compila desde [`servidor/`](https://github.com/Lean-Improvements/kaizen-rrhh/tree/main/servidor), y la CI comprueba que el paquete corresponde a ese código.
- **Un panel** (`hooks/register.tsx`), que registra el comando `/rrhh` y, con el panel abierto, recoge los archivos que arrastras al chat.
- **Programas del sistema**, cuando pulsas un botón: el selector de archivos (`zenity`, `kdialog`, `osascript` o PowerShell) y la aplicación que abre el informe o la carpeta (`xdg-open`, `open` o `rundll32`).

## Qué datos salen y cuáles se quedan

- **Se envía a Anthropic**, con tu cuenta de Claude, el texto de cada documento con los datos identificativos sustituidos por marcadores, junto con el puesto y la oferta. Si trabajas sin el panel, en la conversación, Claude recibe también el nombre de la carpeta y el de la persona responsable del proceso.
- **Se quedan en tu ordenador**, en la carpeta `kaizen-rrhh` de Documentos o de tu carpeta personal, los originales, los informes y la tabla que une cada marcador con su dato. No se cifran ni se borran solos.
- **Claude Code guarda además sus transcripciones** en `~/.claude/projects/`, en texto plano y durante 30 días por defecto (la app de escritorio puede no tener ese límite). Contienen el texto seudonimizado.
- **No se envía nada a Lean Improvements** ni a otros servicios. No hay telemetría.

El texto está seudonimizado, no es anónimo, y la ocultación puede fallar: revisa siempre el paso «Comprobar». Los datos de salud, afiliación sindical o discapacidad **no se ocultan**. Más en [privacidad y RGPD](https://github.com/Lean-Improvements/kaizen-rrhh/blob/main/docs/es/privacidad-rgpd.md).

## Ayuda

- [Guía de uso](https://github.com/Lean-Improvements/kaizen-rrhh/blob/main/docs/es/guia-usuario-rrhh.md)
- [Errores y propuestas](https://github.com/Lean-Improvements/kaizen-rrhh/issues), siempre con documentos inventados
- [Vulnerabilidades, en privado](https://github.com/Lean-Improvements/kaizen-rrhh/blob/main/SECURITY.es.md)

Licencia [AGPL-3.0-only](LICENSE). Copyright (C) 2026 Lean Improvements.
