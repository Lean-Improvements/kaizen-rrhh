<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/assets/logo-dark.svg">
    <img alt="Kaizen RRHH" src="docs/assets/logo-light.svg" width="420">
  </picture>
</p>

<p align="center">
  <b>Lee cien CV con Claude. No puntúa ninguno. La decisión sigue siendo tuya.</b>
</p>

<p align="center">
  <a href="https://github.com/Lean-Improvements/kaizen-rrhh/actions/workflows/ci.yml"><img alt="CI" src="https://github.com/Lean-Improvements/kaizen-rrhh/actions/workflows/ci.yml/badge.svg"></a>
  <a href="LICENSE"><img alt="Licencia: AGPL-3.0" src="https://img.shields.io/badge/licencia-AGPL--3.0-blue"></a>
  <a href="CHANGELOG.es.md"><img alt="Versión 0.4.0" src="https://img.shields.io/badge/versi%C3%B3n-0.4.0-informational"></a>
  <img alt="Plugin de Claude Code" src="https://img.shields.io/badge/plugin-Claude%20Code-f54e00">
  <img alt="Interfaz en español" src="https://img.shields.io/badge/UI-ES-lightgrey">
</p>

<p align="center">
  <a href="README.md">English</a> · <b>Español</b>
</p>

Kaizen RRHH es un plugin de Claude Code para equipos de RRHH. Abre un panel junto al chat, oculta los
datos identificativos en tu ordenador, le pide a Claude que lea cada documento y te da un informe donde
**cada afirmación lleva la cita exacta de la que sale**.

Nunca puntúa, ordena ni descarta a nadie. No es una promesa de presentación: lo
[comprueban los tests](#principios-comprobados-en-el-código), y un cambio que lo rompa no entra.

> [!WARNING]
> **Versión en pruebas: no la uses todavía con datos de personas reales.** No ha pasado una revisión
> jurídica ni una evaluación de conformidad del Reglamento de IA. Pruébala con los documentos inventados
> de [`datos/sinteticos/`](datos/sinteticos/). Lee [antes de usarlo con datos reales](#antes-de-usarlo-con-datos-reales).

## Qué obtienes

| Candidaturas, en orden de llegada | Nóminas, comprobadas por código |
|---|---|
| ![Informe de cinco candidaturas: lo relevante, lo transferible y lo que suele pasarse por alto, con su cita](docs/assets/informe-candidaturas.png) | ![Revisión de nóminas: lo que dice la nómina frente a lo que calcula el código, con su artículo](docs/assets/informe-cotizaciones.png) |

<sub>Informes generados con los datos sintéticos de este repositorio. Ninguna persona ni empresa existe.</sub>

## Qué hace

| Tarea | Qué recibes |
|---|---|
| **Revisar candidaturas** | Lo relevante para el puesto, lo transferible y lo que una lectura rápida suele perder, en cada CV |
| **Pasar CV a datos** | Experiencia, formación, idiomas y tecnologías, listos para tu ATS |
| **Analizar documentos** | Contratos, nóminas, bajas, certificados: tipo, campos clave y fechas |
| **Revisar cotizaciones** *(en pruebas)* | Cada cuota de la nómina frente a la tabla oficial de 2026, régimen general |

- **Sin API key ni factura aparte.** Claude lee con el plan que ya tienes.
- **Primero, una prueba.** Claude lee cinco documentos, compruebas el resultado y solo entonces lee el resto.
- **Modo ciego por defecto.** El informe oculta en pantalla nombre, edad y contacto.
- **Nada desaparece.** Un documento que no se puede leer sale en el informe para lectura manual.
- **Un solo HTML.** El informe funciona sin conexión y no hace peticiones externas.

## Primeros pasos

Necesitas [Claude Code](https://code.claude.com/docs) con un plan de Claude, y Node 20 o posterior. Solo
se ha probado en Linux; Windows y macOS están [en la hoja de ruta](docs/es/hoja-de-ruta.md).

```bash
claude plugin marketplace add Lean-Improvements/kaizen-rrhh
claude plugin install kaizen-rrhh@kaizen-rrhh
```

Abre una conversación nueva y escribe **`/rrhh`**. Después:

1. **Elige** una tarea y añade los documentos con **«Añadir documentos…»** o arrastrándolos al chat.
2. **Comprueba** qué se va a ocultar, antes de que Claude lea nada.
3. **Prueba** con cinco documentos y abre el informe de prueba.
4. **Confirma** y sigue el progreso. Al terminar, pulsa **«Abrir informe»**.

> [!IMPORTANT]
> Abre el panel y elige una tarea **antes** de arrastrar archivos. Con el panel cerrado, Claude recibe
> el archivo tal cual, con todos sus datos personales.

La [guía para RRHH](docs/es/guia-usuario-rrhh.md) explica cada paso.

<details>
<summary>Pruébalo con los documentos sintéticos</summary>

Clona el repositorio y copia un proceso ya preparado a tu carpeta de trabajo:

```bash
git clone https://github.com/Lean-Improvements/kaizen-rrhh.git
mkdir -p ~/Documentos/kaizen-rrhh/entrada
cp -r kaizen-rrhh/datos/sinteticos/procesos/comercial-b2b ~/Documentos/kaizen-rrhh/entrada/
```

`backend-con-trampas` trae CV con instrucciones ocultas para la IA, y `nominas`, nóminas con errores
puestos a propósito.
</details>

## Cómo funciona

```mermaid
flowchart LR
    A[Tus documentos] --> B[Servidor local<br/>oculta lo identificativo]
    B -->|texto con marcadores| C[Claude<br/>un lector por documento]
    C -->|JSON con citas| D[Servidor local<br/>valida y calcula]
    D --> E[Informe HTML<br/>en orden de llegada]
    D -.->|rechazado: repite| C
```

Los ficheros, los informes y la tabla que une cada marcador con su dato real se quedan en tu ordenador.
**Lo que sale es el texto con marcadores**, que Anthropic procesa con tu cuenta de Claude.

Ese texto está seudonimizado, no es anónimo. La detección funciona por patrones y **puede escaparse
algo**, y una trayectoria laboral puede bastar para identificar a alguien. Más en
[privacidad y RGPD](docs/es/privacidad-rgpd.md).

## Principios comprobados en el código

| Principio | Cómo se garantiza |
|---|---|
| La IA nunca descarta un CV | Las recetas no pueden tener campos de nota, ranking o veredicto, y se rechaza el lenguaje de descarte al guardar |
| Rescata, no evalúa | No hay apartado de carencias y el documento completo está siempre a un clic |
| Decide una persona | Ninguna herramienta ordena ni filtra personas. Las candidaturas salen en orden de llegada |
| El modelo interpreta, el código calcula | Las cuotas salen de tablas oficiales versionadas, nunca de la IA |
| Evidencia siempre | El servidor busca cada cita en el documento y marca las que no encuentra |

El texto completo está en [PRINCIPIOS.md](PRINCIPIOS.md) y los tests, en
[`servidor/test/principios.test.ts`](servidor/test/principios.test.ts).

## Antes de usarlo con datos reales

El software para seleccionar personas es de **alto riesgo** según el Reglamento europeo de IA, y ser
código abierto no lo exime. Este proyecto no tiene evaluación de conformidad ni marcado CE. Antes de
usarlo de verdad:

- Haz que lo revisen tu asesoría jurídica y tu DPO.
- Usa un plan comercial de Claude con contrato de encargo de tratamiento.
- Informa a las personas afectadas y, cuando corresponda, a la representación de la plantilla.
- Activa el cifrado de disco: el plugin no cifra los ficheros.

Lee [Reglamento de IA y normativa laboral](docs/es/ai-act.md), [privacidad y RGPD](docs/es/privacidad-rgpd.md)
y [SECURITY.es.md](SECURITY.es.md). Nada de esto es asesoramiento legal.

## Documentación

También se lee en la web, por apartados de uso, contribución y desarrollo:
**[lean-improvements.github.io/kaizen-rrhh](https://lean-improvements.github.io/kaizen-rrhh/)**.

| | Español | English |
|---|---|---|
| Guía de uso | [guia-usuario-rrhh](docs/es/guia-usuario-rrhh.md) | [user-guide](docs/en/user-guide.md) |
| Arquitectura | [arquitectura](docs/es/arquitectura.md) | [architecture](docs/en/architecture.md) |
| Crear una receta | [crear-una-receta](docs/es/crear-una-receta.md) | [create-a-recipe](docs/en/create-a-recipe.md) |
| Privacidad y RGPD | [privacidad-rgpd](docs/es/privacidad-rgpd.md) | [privacy-gdpr](docs/en/privacy-gdpr.md) |
| Reglamento de IA y normativa laboral | [ai-act](docs/es/ai-act.md) | [ai-act](docs/en/ai-act.md) |
| Hoja de ruta | [hoja-de-ruta](docs/es/hoja-de-ruta.md) | [roadmap](docs/en/roadmap.md) |
| Decisiones (ADR) | [adr](docs/es/adr/) | [adr](docs/en/adr/) |

## Desarrollo

```
plugin/       el panel (/rrhh), las skills y los agentes lectores
servidor/     servidor MCP local en TypeScript: oculta, valida, calcula y genera el informe
web/informe/  el informe: React compilado a un único HTML
web/docs/     la web de documentación (Astro Starlight, GitHub Pages)
recetas/      una carpeta por tarea: configuración, prompt y esquema de salida
datos/        tablas oficiales de cotización y datos sintéticos
```

Necesitas Node 20+ y pnpm:

```bash
pnpm install
pnpm build     # compila el informe y empaqueta plugin/servidor/kaizen-rrhh.mcpb
pnpm test      # principios, servidor e informe
claude plugin validate plugin && claude plugin test plugin     # el panel
```

<details>
<summary>Sin Node en tu ordenador</summary>

```bash
docker run --rm -v "$PWD":/app -w /app -e COREPACK_ENABLE_DOWNLOAD_PROMPT=0 node:22-alpine \
  sh -c "corepack enable && pnpm install && pnpm build && pnpm test"
```
</details>

## Contribuir

Toda ayuda es bienvenida, desde una errata hasta una receta nueva, en **español o en inglés**. Empieza por
[CONTRIBUTING.es.md](CONTRIBUTING.es.md): los commits se firman (DCO), no hay CLA y conservas los derechos
de lo que escribes. **Nunca subas datos reales, ni anonimizados.**

Informa de las vulnerabilidades [en privado](SECURITY.es.md), nunca en un issue público. Quien participa
sigue el [código de conducta](CODE_OF_CONDUCT.es.md).

## Licencia

Copyright (C) 2026 [Lean Improvements](https://leanimprovements.es).

Kaizen RRHH es software libre con la **[GNU Affero General Public License v3.0](LICENSE)**
(AGPL-3.0-only), sin ninguna garantía. Puedes usarlo, estudiarlo, modificarlo y compartirlo, **también con
fines comerciales**. A cambio:

- Si lo distribuyes, modificado o no, entregas el código fuente con la misma licencia.
- Si lo modificas y lo ofreces **a través de una red**, ofreces tu código modificado a quien lo usa.

Usarlo dentro de tu empresa no te obliga a publicar nada, y **tus documentos y el contenido de tus informes
son tuyos**. Cada informe lleva dentro la aplicación que lo muestra, y por eso enlaza al código fuente. Si
distribuyes una versión modificada, cambia ese enlace por el de tu repositorio (`CODIGO_FUENTE` en
[`App.tsx`](web/informe/src/App.tsx)).

La licencia cubre el código, no los nombres ni los logotipos de Kaizen RRHH y Lean Improvements: no
presentes una versión modificada como la oficial. Los avisos de terceros están en [NOTICE](NOTICE). El texto
válido de la licencia es el [original en inglés](LICENSE); esto es solo un resumen.
