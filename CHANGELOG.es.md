# Registro de cambios

[English](CHANGELOG.md) · **Español**

Formato basado en [Keep a Changelog](https://keepachangelog.com/es-ES/1.1.0/). Versionado [SemVer](https://semver.org/lang/es/).

## 0.4.0 - nombre nuevo y más seguridad

### Seguridad
- El nombre de la persona se oculta también cuando aparece sin tildes («GARCIA LOPEZ, MARIA»). También el DNI sin letra, más formas de pasaporte, y las direcciones y los correos escritos de otras maneras.
- Un documento preparado para ello ya no puede dejar el servidor bloqueado o sin memoria: hay límites de tamaño, páginas, texto y descompresión, y lo que los supera queda para lectura manual.
- Instrucciones ocultas: se detectan en más idiomas, partidas en líneas, con letras separadas o cirílicas, en texto oculto de Word y en más caracteres invisibles, que ya no llegan a Claude. La oferta se revisa siempre, también si se carga con el botón.
- También se ocultan la nacionalidad, el sexo, el estado civil, los hijos y el lugar de nacimiento, para que no influyan en la lectura, y el nombre de quien firma.
- «Comprobar» avisa en todas las tareas, no solo con CV, si no encuentra el nombre de la persona o no está claro.
- La conversación principal de Claude ya no recibe texto de los documentos ni la oferta sin delimitar.
- Los elogios («candidata ideal») se rechazan al guardar, igual que el lenguaje de descarte.
- El informe lleva una política de seguridad (CSP): el navegador no ejecuta código ajeno ni hace peticiones.
- En modo ciego, los avisos del informe ya no enseñan el nombre de los ficheros.
- Los avisos de «Comprobar» que recibe Claude, cuando se trabaja sin panel, ya no llevan el nombre de los ficheros.
- En Windows, abrir una carpeta con «&» en el nombre ya no puede ejecutar otra orden.
- La carpeta de un proceso no puede ser la propia carpeta de entrada ni un enlace que lleve fuera, y las copias de los documentos solo las puede leer la persona usuaria.
- Aviso si la carpeta de trabajo parece sincronizada con la nube.
- Herramientas de desarrollo actualizadas (pnpm, Vitest, Tailwind) y Dependabot.

### Corregido
- Los documentos largos (desde unas 20 páginas) no llegaban al lector y se quedaban pendientes. Ahora se leen por partes, y el servidor no acepta un resultado sin haberlas entregado todas.
- El nombre se detecta en más formatos: con el puesto al lado, «Currículum de…», en dos líneas o en tabla, a dos columnas, y en catalán, gallego y euskera.
- Un documento con el nombre muy largo o que empieza por punto ya no se rechaza ni desaparece.
- Las subcarpetas y los documentos ocultos, que no se leen, ahora se avisan. El informe ya no ofrece ver el texto de un documento que no se pudo leer.
- Un fichero de proceso dañado no impide ver los demás.

### Cambiado
- El plugin pasa a llamarse `kaizen-rrhh` (antes `rrhh`) y se instala con `kaizen-rrhh@kaizen-rrhh`. El panel se sigue abriendo con `/rrhh`. Quien ya lo tenía instalado pasa al nombre nuevo al actualizar el marketplace y reiniciar Claude Code.
- El plugin lleva su propio README, licencia e icono, para el directorio de Anthropic.
- Las recetas se cargan una sola vez, y los PDF leídos ya no se quedan en memoria.

## 0.3.1 - primera versión pública

### Cambiado
- El proyecto pasa a llamarse **Kaizen RRHH** (antes `lean-rrhh`). El plugin se instala con `rrhh@kaizen-rrhh` y la carpeta de trabajo es `Documentos/kaizen-rrhh`.
- La licencia pasa de Apache-2.0 a **AGPL-3.0-only**. Cada informe enlaza al código fuente.
- La documentación está en inglés y en español.

### Añadido
- Receta «Revisar cotizaciones» (régimen general, 2026), con el cálculo en código.
- Defensa frente a instrucciones ocultas en los documentos y en la oferta (ADR 0007).
- Arrastrar los CV y la oferta al chat con el panel abierto: se guardan en el proceso y el mensaje no llega a Claude.
- Avisos de licencias de terceros en el paquete y en el informe, y CI en Linux y Windows.
- El informe muestra las categorías de datos sensibles de cada documento y los otros datos profesionales del CV.

### Corregido
- La anonimización reconoce más formatos (documentos de identidad, teléfonos, fechas, direcciones, IBAN, afiliación, partes del nombre) y no se bloquea con textos preparados para ello.
- Con el panel abierto, un documento arrastrado no llega a Claude aunque falle el guardado o lleve texto al lado. Antes el filtro no actuaba en las versiones de Claude Code que marcan el origen de cada mensaje.
- En la terminal vuelven a verse los títulos del panel y de cada tarea.
- Dos documentos con el mismo nombre ya no se pisan al importarlos.
- Los ficheros ilegibles o no soportados salen en el informe para lectura manual.
- Un documento no puede leer ni cambiar el de otra persona: identificadores no adivinables y lecturas guardadas que no se retiran.
- «Todo cuadra» solo aparece si están todas las cuotas de la persona trabajadora y no hay avisos.
- Una fecha como «05/10/2025» ya no se confunde con una nota sobre 10.
- Formación en alternancia y tiempo parcial: se avisa en lugar de calcular con reglas que no les corresponden.
- Ficheros y carpetas nuevos con permisos solo para la persona usuaria.

## 0.3.0 - versión interna

### Cambiado
- La interfaz es el panel `/rrhh` (mod del plugin) junto al chat: cinco pasos, los botones llaman al servidor directamente y Claude se pone a leer sin pasar por la caja de mensajes. Cabecera, cifras y progreso dibujados en SVG.
- Añadir documentos desde el panel con el selector de archivos del sistema (o abriendo la carpeta del proceso) y cargar la oferta desde un fichero; un fichero `oferta.*` en la carpeta se usa como oferta.
- Herramientas nuevas: `listar_carpetas` (para todos), `crear_carpeta`, `importar_documentos`, `leer_oferta_de_fichero`. Se retiran `abrir_lanzador`, `abrir_informe` y `datos_informe`.
- Se retira el lanzador MCP App. Skills y lector responden siempre en español.

## 0.2.0 - versión interna

### Cambiado
- Todo dentro de Claude: sin API key, Docker ni Postgres. Claude lee los documentos con el plan de la persona usuaria, repartidos entre subagentes `lector-rrhh`.
- Servidor MCP local en TypeScript, empaquetado como MCPB dentro del plugin; datos en `Documentos/kaizen-rrhh`.
- Lanzador de cinco pasos con prueba, confirmación y seguimiento que permite continuar si Claude se detiene.
- El informe también se abre como MCP App dentro de la conversación (`abrir_informe`).
- Skill `procesar` y subagente `lector-rrhh`; recetas con resumen y posición en el lanzador.
- Se retira el servidor Python con la Batches API.

## 0.1.0 - versión interna

### Añadido

- Estructura del repositorio, licencia Apache-2.0 y documentación base.
- Plugin `rrhh` con los comandos `/rrhh:empezar`, `/rrhh:cv`, `/rrhh:extraer` y `/rrhh:documentos`.
- Servidor MCP con recetas, anonimización, motor de lotes, piloto, estimación de coste e informes HTML.
- MCP App «Lanzador de lotes» (`abrir_lanzador`): elegir, comprobar, probar, confirmar el coste y seguimiento dentro de la conversación.
- Interfaz del informe en React + TypeScript + Tailwind (pnpm, Vite), compilada a un único HTML; build multi-etapa en Docker.
- Tests de principios: esquemas sin valoración, lenguaje de descarte, orden de llegada y MCP sin ordenación.
- Datos sintéticos: una oferta y 5 CV.
