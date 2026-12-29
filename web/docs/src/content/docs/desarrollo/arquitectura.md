---
title: "Arquitectura"
description: "Las piezas del plugin, la carpeta de trabajo y el flujo de un proceso."
---

Kaizen RRHH es un plugin de Claude. No necesita API key, servidores ni Docker: el servidor corre en el ordenador de la persona usuaria y la lectura la hace Claude, con su plan, sobre texto seudonimizado.

```
plugin/
  .claude-plugin/plugin.json   →  "mcpServers": "./servidor/kaizen-rrhh.mcpb"
  hooks/register.tsx            →  panel /rrhh (mod) junto al chat
  skills/                       →  empezar, cv, extraer, documentos, procesar, cotizaciones
  agents/                       →  lector-rrhh y lector-nominas: cada uno lee UN documento
  servidor/kaizen-rrhh.mcpb       →  servidor MCP local (Node), con recetas e interfaces dentro
```

## Piezas

| Pieza | Dónde | Qué hace |
|---|---|---|
| Servidor MCP local | `servidor/` (TypeScript) | Lee la carpeta, anonimiza, guarda procesos en JSON, valida resultados y genera informes. Se empaqueta como MCPB con `pnpm build`. |
| Panel `/rrhh` | `plugin/hooks/register.tsx` (mod) | Panel de cinco pasos junto al chat. Llama al servidor con `$.mcp.call`, añade documentos con el selector del sistema y pide a Claude que lea con `$.prompt.submit`. |
| Informe | `web/informe/` (React) | Fichero HTML autocontenido (`generar_informe`) que el panel abre en el navegador. |
| Recetas | `recetas/` | `receta.yaml` + `prompt.md` + `schema.json`. Van dentro del paquete MCPB. |
| Skills y subagente | `plugin/` | `procesar` reparte los documentos entre subagentes `lector-rrhh` en paralelo. |

## Carpeta de trabajo

Por defecto `Documentos/kaizen-rrhh`, o `kaizen-rrhh` en la carpeta personal si Documentos no existe o se sincroniza con OneDrive (configurable al instalar):

```
kaizen-rrhh/
  LEEME.txt
  entrada/<proceso>/   ← la persona deja aquí los documentos
  informes/            ← informes HTML guardados
  .procesos/           ← estado de cada proceso (JSON)
```

## Flujo de un proceso

1. **Elegir**: `crear_carpeta` + selector del sistema + `importar_documentos`; la oferta, con `leer_oferta_de_fichero` o un fichero `oferta.*` en la carpeta.
2. **Comprobar** (`validar_entrada`): lee la carpeta, anonimiza y enseña qué se oculta. No usa IA.
3. **Prueba** (`crear_proceso` modo `prueba`): el panel le pide a Claude «Lee el proceso … con la skill kaizen-rrhh:procesar» y sigue el progreso con `estado_proceso`.
4. **Lectura** (skill `procesar`): Claude pide los `pendientes` y lanza un subagente `lector-rrhh` por documento, varios en paralelo. Cada subagente llama a `leer_documento` (instrucciones + esquema + texto anonimizado) y a `guardar_resultado`.
5. **Validación** (`guardar_resultado`): esquema JSON (Ajv), lenguaje de descarte y citas. Si falla, el subagente corrige; tras 3 intentos el documento queda para lectura manual, nunca desaparece.
6. **Confirmar y proceso completo**: reutiliza lo leído en la prueba.
7. **Informe**: en orden de llegada, con los datos personales restaurados solo en local.

Si Claude se detiene (por ejemplo, por el límite de uso), el panel lo detecta y permite continuar donde se quedó.

## Garantías en código

- Esquemas sin campos de valoración y estrictos (`servidor/src/recetas.ts`).
- Lenguaje de descarte rechazado al guardar (`servidor/src/principios.ts`).
- Citas comprobadas contra el documento (`servidor/src/citas.ts`).
- Claude recibe los documentos del proceso con los datos identificativos ocultos por patrones (`servidor/src/anonimizacion.ts`, `leer_documento`).
- Ninguna herramienta ordena, puntúa ni filtra personas (`servidor/test/principios.test.ts`).

Los motivos de cada decisión están en las [ADR](/kaizen-rrhh/desarrollo/adr/).
