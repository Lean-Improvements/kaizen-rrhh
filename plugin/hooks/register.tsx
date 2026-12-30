/**
 * Panel de Kaizen RRHH junto al chat. Empieza en un menú con una tarjeta por tarea (receta); al elegir una,
 * se entra en su sección, con sus propios textos, y en sus pasos: preparar, comprobar, probar, confirmar y seguimiento.
 *
 * - El panel llama directamente a las herramientas del servidor local del plugin con $.mcp.call.
 * - La lectura la hace Claude: el panel se la pide con $.prompt.submit (skill kaizen-rrhh:procesar, o la
 *   orquestadora del módulo, como kaizen-rrhh:cotizaciones para las nóminas),
 *   sin pasar por la caja de mensajes, y sigue el progreso consultando el servidor cada pocos segundos.
 * - Lo visual (cabecera, pasos, cifras, progreso) va en SVG: la app de escritorio lo dibuja como
 *   imagen y la terminal muestra el texto alternativo.
 * Se abre con /rrhh.
 */
import { atom, read, update } from 'claude-code'
import type { EngineInterface, McpContentBlock, Register } from 'claude-code'

import type { Carpeta, Panel, Proceso, Receta, Validacion } from '../types'

const PANE = 'rrhh'
const SERVIDOR = 'plugin:kaizen-rrhh:kaizen-rrhh'
const PASOS = ['Preparar', 'Comprobar', 'Probar', 'Confirmar', 'Seguimiento']
const DOCS_PRUEBA = 5
const CONSULTA_MS = 4000
const PARADO_MS = 120_000 // sin avances en 2 minutos: probablemente Claude se ha detenido

// Paleta de Kaizen RRHH: carbón cálido, amarillo para lo activo, naranja de marca.
const C = { fondo: '#1f1d18', superficie: '#2a2721', linea: '#454037', texto: '#f6f3eb', suave: '#aaa392', amarillo: '#ffc81e', naranja: '#f54e00', tinta: '#1f1d18', ok: '#5cc49a' }
const FUENTE = "font-family='Inter, Segoe UI, Helvetica Neue, Arial, sans-serif'"

const INICIAL: Panel = {
  paso: 0, recetas: [], carpetas: [], carpetaEntrada: '', receta: '', carpeta: '',
  parametros: {}, responsable: '', validacion: null, prueba: null, completo: null,
  acepto: false, informe: '', ultimoAvance: 0, parado: false, ocupado: '', error: '',
}
// Cambiar la etiqueta si cambian los campos: descarta lo guardado por una versión anterior.
// receta vacía = el panel está en el menú de tareas.
const panel = atom({ plugin: 'kaizen-rrhh', key: 'panel' } as const, INICIAL, { shape: 'panel-3' })

const NOMBRES_DATO: Record<string, string> = {
  CANDIDATURA: 'Nombre', NOMBRE: 'Nombre (otras formas)', IBAN: 'IBAN', NAF: 'Nº de afiliación', PASAPORTE: 'Pasaporte', EMAIL: 'Email', TELEFONO: 'Teléfono', DNI: 'DNI/NIE',
  FECHA_NACIMIENTO: 'Fecha de nacimiento', EDAD: 'Edad', DIRECCION: 'Dirección', URL: 'Enlaces', DATO_PERSONAL: 'Nacionalidad, sexo o familia',
}

/** Lo que cambia de una tarea a otra en el panel: qué documentos pide, cómo se llaman y qué hay que contar. */
type Modo = { icono: string; necesitas: string; documentos: string; arrastrar: string; seccion: string; nota?: string; ejemplos: string[] }
// Carpetas de demo de cada tarea (datos/sinteticos/procesos, copiadas a la carpeta de entrada con los generadores).
const CARPETAS_CV = ['backend-con-trampas', 'prueba', 'administrativo-contable', 'tecnico-rrhh', 'comercial-b2b', 'enfermeria-residencia']
const MODOS: Record<string, Modo> = {
  'enfocar-cv': {
    icono: '👥', necesitas: 'los CV y la oferta del puesto', documentos: 'CV', seccion: 'El puesto',
    arrastrar: 'Arrastra los CV (y la oferta) a la caja del chat y pulsa Enter.', ejemplos: CARPETAS_CV,
  },
  'extraer-cv': {
    icono: '🗂️', necesitas: 'los CV que quieras pasar a limpio', documentos: 'CV', seccion: 'El proceso',
    arrastrar: 'Arrastra los CV a la caja del chat y pulsa Enter.', ejemplos: CARPETAS_CV,
  },
  'analizar-documento': {
    icono: '📄', necesitas: 'contratos, nóminas, bajas o justificantes', documentos: 'documentos', seccion: 'Los documentos',
    arrastrar: 'Arrastra los documentos a la caja del chat y pulsa Enter.', ejemplos: ['documentos-varios'],
  },
  'revisar-cotizacion': {
    icono: '🧮', necesitas: 'las nóminas del mes (PDF, Word o texto)', documentos: 'nóminas', seccion: 'Las nóminas',
    arrastrar: 'Arrastra las nóminas a la caja del chat y pulsa Enter.', ejemplos: ['nominas', 'nominas-marzo-2026'],
    nota: 'Claude solo copia los datos de cada nómina, con su cita. Las cuotas las calcula el código con la orden de cotización del BOE y marca dónde no cuadran. Régimen general; sin IRPF.',
  },
}
const MODO_GENERAL: Modo = {
  icono: '📁', necesitas: 'los documentos que quieras revisar', documentos: 'documentos', seccion: 'Los datos',
  arrastrar: 'Arrastra los documentos a la caja del chat y pulsa Enter.', ejemplos: [],
}
const modo = (receta: string) => MODOS[receta] ?? MODO_GENERAL

type Motor = EngineInterface
type Temporizador = ReturnType<Motor['clock']['every']>

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
const mensaje = (e: unknown) => (e instanceof Error ? e.message : String(e))
const terminados = (p: Proceso) => p.hechos + p.revision + p.error

// ---------------------------------------------------------------- dibujos SVG

/** La cabeza de Kaizen, el gato de la marca: la misma rejilla de píxeles que web/docs/public/favicon.svg. */
const KAIZEN = `<g transform='translate(19 20) scale(2.5)' shape-rendering='crispEdges'>
<path fill='#ffdf58' d='M1 0h2v1h1v1h5v-1h1v-1h2v3h1v5h-1v1h-1v1h-9v-1h-1v-1h-1v-5h1z'/>
<path fill='#141210' d='M2 4h2v2h-2zM9 4h2v2h-2z'/>
<path fill='#ffffff' d='M2 4h1v1h-1zM9 4h1v1h-1z'/>
<path fill='#ff9f6b' d='M1 6h2v1h-2zM6 6h1v1h-1zM10 6h2v1h-2z'/>
</g>`

/** Cabecera: la marca y, dentro de una tarea, sus cinco pasos como indicador de progreso (en el menú, sin pasos). */
function cabeceraSvg(paso: number | null, tarea = ''): string {
  const ancho = 640
  if (paso === null)
    return `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 ${ancho} 66' width='${ancho}' height='66'>
<rect x='0' y='0' width='${ancho}' height='66' rx='14' fill='${C.fondo}'/>
${KAIZEN}
<text x='62' y='31' font-size='16' font-weight='600' fill='${C.texto}' ${FUENTE}>Lean Improvements</text>
<text x='62' y='47' font-size='10.5' font-weight='700' letter-spacing='2.4' fill='${C.suave}' ${FUENTE}>KAIZEN RRHH · ASISTENTE DE RRHH</text>
</svg>`
  const x0 = 36, x1 = ancho - 36, y = 92
  const xs = PASOS.map((_, i) => x0 + ((x1 - x0) * i) / (PASOS.length - 1))
  const tramo = (i: number) => `<line x1='${xs[i]}' y1='${y}' x2='${xs[i + 1]!}' y2='${y}' stroke='${i < paso ? C.amarillo : C.linea}' stroke-width='3'/>`
  const punto = (i: number) => {
    const activo = i === paso, hecho = i < paso
    const fill = activo ? C.amarillo : hecho ? C.texto : C.superficie
    const stroke = activo || hecho ? fill : C.linea
    const marca = hecho
      ? `<path d='M${xs[i]! - 5} ${y} l4 4 l7 -8' fill='none' stroke='${C.tinta}' stroke-width='2.4' stroke-linecap='round' stroke-linejoin='round'/>`
      : `<text x='${xs[i]}' y='${y + 4.5}' text-anchor='middle' font-size='13' font-weight='700' fill='${activo ? C.tinta : C.suave}' ${FUENTE}>${i + 1}</text>`
    const etiqueta = `<text x='${xs[i]}' y='${y + 30}' text-anchor='middle' font-size='12.5' font-weight='${activo ? 700 : 500}' fill='${activo ? C.texto : C.suave}' ${FUENTE}>${PASOS[i]}</text>`
    return `<circle cx='${xs[i]}' cy='${y}' r='13' fill='${fill}' stroke='${stroke}' stroke-width='2'/>${marca}${etiqueta}`
  }
  return `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 ${ancho} 138' width='${ancho}' height='138'>
<rect x='0' y='0' width='${ancho}' height='138' rx='14' fill='${C.fondo}'/>
${KAIZEN}
<text x='62' y='31' font-size='16' font-weight='600' fill='${C.texto}' ${FUENTE}>Lean Improvements</text>
<text x='62' y='47' font-size='10.5' font-weight='700' letter-spacing='2.4' fill='${C.suave}' ${FUENTE}>${esc(('KAIZEN RRHH · ' + (tarea || 'revisión de documentos')).toUpperCase())}</text>
${PASOS.slice(0, -1).map((_, i) => tramo(i)).join('')}
${PASOS.map((_, i) => punto(i)).join('')}
</svg>`
}

// Iconos de cada tarea (trazos sobre una rejilla de 24), dibujados en tinta sobre la ficha amarilla.
const ICONOS: Record<string, string> = {
  'enfocar-cv': "<circle cx='9' cy='8' r='3.2'/><path d='M3.5 19.5c.6-3.3 2.8-5.2 5.5-5.2s4.9 1.9 5.5 5.2'/><circle cx='16.8' cy='9.2' r='2.5'/><path d='M15.6 14.4c2.5-.2 4.4 1.4 5 4.4'/>",
  'extraer-cv': "<rect x='4' y='4' width='16' height='16' rx='2.5'/><path d='M4 9.5h16M4 14.5h16M10 9.5v10.5'/>",
  'analizar-documento': "<path d='M7 3h7.5L19 7.5V21H7z'/><path d='M14.5 3v4.5H19M9.8 12h6M9.8 15.5h6M9.8 19h3.5'/>",
  'revisar-cotizacion': "<rect x='5' y='3' width='14' height='18' rx='2.5'/><rect x='8' y='6' width='8' height='3.6' rx='.8'/><path d='M8.6 13.2h.01M12 13.2h.01M15.4 13.2h.01M8.6 17h.01M12 17h.01M15.4 17h.01' stroke-width='2.6'/>",
}
const ICONO_GENERAL = "<path d='M3.5 7.5a2 2 0 0 1 2-2h4l2 2h7a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2h-13a2 2 0 0 1-2-2z'/>"

/** Cabecera del menú: la marca y la pregunta, con el trazo de subrayador que es la seña de Kaizen RRHH. */
function menuSvg(): string {
  const ancho = 640, alto = 132
  return `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 ${ancho} ${alto}' width='${ancho}' height='${alto}'>
<rect x='0' y='0' width='${ancho}' height='${alto}' rx='14' fill='${C.fondo}'/>
${KAIZEN}
<text x='62' y='31' font-size='16' font-weight='600' fill='${C.texto}' ${FUENTE}>Lean Improvements</text>
<text x='62' y='47' font-size='10.5' font-weight='700' letter-spacing='2.4' fill='${C.suave}' ${FUENTE}>KAIZEN RRHH · ASISTENTE DE RRHH</text>
<path d='M20 89 L292 85 L294 99 L22 102 Z' fill='${C.amarillo}' opacity='0.42'/>
<text x='20' y='100' font-size='30' font-weight='700' letter-spacing='-1' fill='${C.texto}' ${FUENTE}>¿Qué quieres hacer?</text>
<text x='22' y='122' font-size='12.5' fill='${C.suave}' ${FUENTE}>Elige una tarea. Cada una tiene sus pasos y su informe; las decisiones son tuyas.</text>
</svg>`
}

/** Icono de una tarea del menú en su ficha amarilla: se ve igual en el tema claro y en el oscuro de la app. */
function iconoSvg(receta: string): string {
  return `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 48 48' width='48' height='48'>
<rect x='0' y='0' width='48' height='48' rx='12' fill='${C.amarillo}'/>
<g transform='translate(8 8) scale(1.33)' fill='none' stroke='${C.tinta}' stroke-width='1.8' stroke-linecap='round' stroke-linejoin='round'>${ICONOS[receta] ?? ICONO_GENERAL}</g>
</svg>`
}

/** Sello «en pruebas»: naranja de marca, legible sobre fondo claro y oscuro. */
const SELLO_EN_PRUEBAS = `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 20' width='100' height='20'>
<rect x='1' y='1' width='98' height='18' rx='9' fill='none' stroke='${C.naranja}'/><text x='50' y='13.5' text-anchor='middle' font-size='9.5' font-weight='700' letter-spacing='1.2' fill='${C.naranja}' ${FUENTE}>EN PRUEBAS</text>
</svg>`

/** Comprobación: cifra grande y los datos que se ocultan como etiquetas. */
function resumenSvg(v: Validacion): string {
  const ancho = 640
  const pills = Object.entries(v.datos_ocultados_antes_de_enviar).map(([t, n]) => `${NOMBRES_DATO[t] ?? t} · ${n}`)
  let x = 24, fila = 0
  const piezas = pills.map(p => {
    const w = 18 + p.length * 7.2
    if (x + w > ancho - 24) { x = 24; fila += 1 }
    const px = x, py = 108 + fila * 34
    x += w + 8
    return `<rect x='${px}' y='${py}' width='${w}' height='26' rx='13' fill='${C.superficie}' stroke='${C.linea}'/><text x='${px + w / 2}' y='${py + 17}' text-anchor='middle' font-size='12' fill='${C.texto}' ${FUENTE}>${esc(p)}</text>`
  })
  const alto = 108 + (fila + 1) * 34 + 16
  return `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 ${ancho} ${alto}' width='${ancho}' height='${alto}'>
<rect x='0' y='0' width='${ancho}' height='${alto}' rx='14' fill='${C.fondo}'/>
<text x='24' y='56' font-size='40' letter-spacing='-1.5' fill='${C.amarillo}' ${FUENTE}>${v.documentos}</text>
<text x='${36 + String(v.documentos).length * 24}' y='54' font-size='18' fill='${C.texto}' ${FUENTE}>${v.documentos === 1 ? 'documento listo' : 'documentos listos'} para revisar</text>
<text x='24' y='92' font-size='10.5' font-weight='700' letter-spacing='2.4' fill='${C.suave}' ${FUENTE}>SE OCULTARÁ ANTES DE QUE CLAUDE LEA NADA</text>
${piezas.join('')}
</svg>`
}

/** Progreso de un proceso: barra, cifra y estado. */
function progresoSvg(p: Proceso, titulo: string): string {
  const ancho = 640, alto = 150
  const hechos = terminados(p)
  const fr = p.total ? hechos / p.total : 0
  const barra = Math.max(fr * (ancho - 48), fr > 0 ? 12 : 0)
  const estado = p.terminado ? 'Terminado' : 'Claude está leyendo…'
  return `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 ${ancho} ${alto}' width='${ancho}' height='${alto}'>
<rect x='0' y='0' width='${ancho}' height='${alto}' rx='14' fill='${C.fondo}'/>
<text x='24' y='34' font-size='10.5' font-weight='700' letter-spacing='2.4' fill='${C.suave}' ${FUENTE}>${esc(titulo.toUpperCase())}</text>
<text x='${ancho - 24}' y='34' text-anchor='end' font-size='12.5' font-weight='600' fill='${p.terminado ? C.ok : C.amarillo}' ${FUENTE}>${estado}</text>
<text x='24' y='82' font-size='40' letter-spacing='-1.5' fill='${C.texto}' ${FUENTE}>${hechos}<tspan font-size='20' fill='${C.suave}'> / ${p.total} documentos</tspan></text>
<rect x='24' y='102' width='${ancho - 48}' height='12' rx='6' fill='${C.superficie}'/>
<rect x='24' y='102' width='${barra}' height='12' rx='6' fill='${p.terminado ? C.ok : C.amarillo}'/>
<text x='24' y='136' font-size='12' fill='${C.suave}' ${FUENTE}>${p.hechos} leídos · ${p.revision + p.error} para lectura manual · ${p.pendientes} pendientes</text>
</svg>`
}

// ---------------------------------------------------------------- servidor y Claude

/** Llama a una herramienta del servidor de Kaizen RRHH y devuelve su valor (structuredContent o el JSON del texto). */
async function llamar<T>($: Motor, herramienta: string, args: Record<string, unknown> = {}): Promise<T> {
  const r = await $.mcp.call(SERVIDOR, herramienta, args)
  const texto = r.content.map((b: McpContentBlock) => ('text' in b && typeof b.text === 'string' ? b.text : '')).join('\n')
  if (r.isError) throw new Error(texto || `El servidor no pudo hacer «${herramienta}»`)
  // El servidor de Kaizen RRHH escribe en el texto el JSON exacto del valor: es lo más fiable.
  let valor: unknown
  try {
    valor = JSON.parse(texto)
  } catch {
    valor = r.structuredContent
  }
  // Por si llega envuelto como { result: … } (así van las listas en structuredContent).
  if (valor && typeof valor === 'object' && !Array.isArray(valor) && Object.keys(valor).length === 1 && 'result' in valor)
    valor = (valor as { result: unknown }).result
  return valor as T
}

/** Ejecuta un paso mostrando «ocupado» y recogiendo el error en el panel. */
async function paso<T>($: Motor, etiqueta: string, f: () => Promise<T>): Promise<T | null> {
  await update($, panel, p => ({ ...p, ocupado: etiqueta, error: '' }))
  try {
    return await f()
  } catch (e) {
    await update($, panel, p => ({ ...p, error: mensaje(e) }))
    return null
  } finally {
    await update($, panel, p => ({ ...p, ocupado: '' }))
  }
}

/** Cada módulo tiene su orquestador. Las recetas que no están aquí usan kaizen-rrhh:procesar. */
const ORQUESTADOR: Record<string, string> = { 'revisar-cotizacion': 'kaizen-rrhh:cotizaciones' }
const skillDeLectura = (receta: string) => ORQUESTADOR[receta] ?? 'kaizen-rrhh:procesar'

/** Le pide a Claude que lea un proceso con el orquestador de su receta. Empieza en cuanto la sesión está libre. */
async function pedirLectura($: Motor, p: Proceso) {
  const { receta } = await read($, panel)
  void $.prompt.submit({
    text: `Lee el proceso ${p.modo === 'prueba' ? 'de prueba' : 'completo'} ${p.proceso_id} de Kaizen RRHH con la skill ${skillDeLectura(receta)}. El progreso se muestra en el panel /rrhh: al acabar, responde con una sola frase.`,
  })
}

// El temporizador vive en el módulo: se reinicia con cada recarga, el estado no.
let reloj: Temporizador | undefined

function seguir($: Motor, p: Proceso) {
  reloj?.cancel()
  reloj = $.clock.every(CONSULTA_MS, () => void consultar($, p.proceso_id, p.modo))
}

async function consultar($: Motor, id: string, modo: Proceso['modo']) {
  try {
    const e = await llamar<Proceso>($, 'estado_proceso', { proceso_id: id })
    const ahora = Date.now()
    await update($, panel, s => {
      const previo = modo === 'prueba' ? s.prueba : s.completo
      const avanzo = !previo || terminados(previo) !== terminados(e)
      const ultimo = avanzo ? ahora : s.ultimoAvance || ahora
      return { ...s, [modo === 'prueba' ? 'prueba' : 'completo']: e, ultimoAvance: ultimo, parado: !e.terminado && ahora - ultimo > PARADO_MS }
    })
    if (e.terminado) {
      reloj?.cancel()
      reloj = undefined
      $.ui.toast(modo === 'prueba' ? 'La prueba ha terminado: revisa el informe.' : 'Proceso terminado: el informe está listo.')
    }
  } catch (err) {
    await update($, panel, s => ({ ...s, error: mensaje(err) }))
  }
}

/**
 * Abre un fichero con la aplicación del sistema (navegador para el informe).
 * En Windows, sin pasar por cmd: interpretaría el «&» de un nombre de carpeta como otra orden.
 */
async function abrirFichero($: Motor, ruta: string): Promise<boolean> {
  for (const orden of [['xdg-open', ruta], ['open', ruta], ['rundll32', 'url.dll,FileProtocolHandler', ruta]]) {
    try {
      const r = await $.process.run(orden)
      if (r.exitCode === 0) return true
    } catch {
      /* siguiente opción */
    }
  }
  return false
}

// ---------------------------------------------------------------- selector de archivos del sistema

type Eleccion = { estado: 'elegidos'; rutas: string[] } | { estado: 'cancelado' } | { estado: 'sin-selector' }

/**
 * Abre el selector de archivos del sistema: zenity o kdialog (Linux), osascript (macOS) o PowerShell (Windows).
 * Si no hay ninguno, devuelve «sin-selector» y el panel abre la carpeta en el explorador.
 */
async function elegirFicheros($: Motor, titulo: string, varios: boolean): Promise<Eleccion> {
  const filtro = 'Documentos | *.pdf *.docx *.txt *.md'
  const mac = varios
    ? `set fs to choose file with prompt "${titulo}" with multiple selections allowed\nset out to ""\nrepeat with f in fs\nset out to out & POSIX path of f & linefeed\nend repeat\nreturn out`
    : `POSIX path of (choose file with prompt "${titulo}")`
  const win = `[Console]::OutputEncoding = [Text.Encoding]::UTF8; Add-Type -AssemblyName System.Windows.Forms; $d = New-Object System.Windows.Forms.OpenFileDialog; $d.Title = '${titulo}'; $d.Multiselect = $${varios}; $d.Filter = 'Documentos|*.pdf;*.docx;*.txt;*.md'; if ($d.ShowDialog() -eq 'OK') { $d.FileNames -join "\n" } else { exit 1 }`
  const opciones: string[][] = [
    ['zenity', '--file-selection', `--title=${titulo}`, `--file-filter=${filtro}`, ...(varios ? ['--multiple', '--separator=\n'] : [])],
    ['kdialog', '--title', titulo, '--getopenfilename', '.', '*.pdf *.docx *.txt *.md', ...(varios ? ['--multiple', '--separate-output'] : [])],
    ['osascript', '-e', mac],
    ['powershell', '-NoProfile', '-STA', '-Command', win],
  ]
  for (const orden of opciones) {
    let r
    try {
      r = await $.process.run(orden, { timeoutMs: 10 * 60_000 })
    } catch {
      continue // este selector no existe aquí: se prueba el siguiente
    }
    if (r.exitCode !== 0) return { estado: 'cancelado' }
    const rutas = r.stdout.split(/\r?\n/).map(x => x.trim()).filter(Boolean)
    return rutas.length ? { estado: 'elegidos', rutas } : { estado: 'cancelado' }
  }
  return { estado: 'sin-selector' }
}

/** Une la carpeta de entrada y la del proceso con el separador del sistema (\\ en Windows). */
const rutaDe = (entrada: string, carpeta: string) => `${entrada}${entrada.includes('\\') ? '\\' : '/'}${carpeta}`

const nombreProceso = (p: Panel) =>
  p.parametros.puesto?.trim() || p.parametros.proceso?.trim() || p.parametros.descripcion?.trim().slice(0, 40) || ''

/** Carpeta donde van los documentos: la elegida en el panel o, si no hay ninguna, una nueva con el nombre del puesto. */
async function carpetaDestino($: Motor): Promise<{ carpeta: string; ruta: string } | null> {
  const p = await read($, panel)
  if (p.carpeta) return { carpeta: p.carpeta, ruta: rutaDe(p.carpetaEntrada, p.carpeta) }
  return paso($, 'Creando la carpeta del proceso…', () =>
    llamar<{ carpeta: string; ruta: string }>($, 'crear_carpeta', { nombre: nombreProceso(p) || 'proceso' }),
  )
}

/** Empieza un proceso nuevo con su propia carpeta (vacía). */
async function nuevoProceso($: Motor) {
  const p = await read($, panel)
  const nueva = await paso($, 'Creando la carpeta del proceso…', () =>
    llamar<{ carpeta: string; ruta: string }>($, 'crear_carpeta', { nombre: nombreProceso(p) || 'proceso' }),
  )
  if (!nueva) return
  await update($, panel, x => ({ ...x, carpeta: nueva.carpeta, validacion: null }))
  await cargar($)
  $.ui.toast(`Carpeta «${nueva.carpeta}» creada. Arrastra los documentos a la caja del chat y pulsa Enter.`)
}

/** Deja elegir los documentos con el selector del sistema y los copia. Sin selector, abre la carpeta. */
async function anadirDocumentos($: Motor) {
  const nueva = await carpetaDestino($)
  if (!nueva) return
  const { receta } = await read($, panel)
  const eleccion = await elegirFicheros($, `Elige los ${modo(receta).documentos}`, true)
  if (eleccion.estado === 'elegidos') {
    const r = await paso($, 'Copiando documentos…', () =>
      llamar<{ copiados: number; omitidos: string[]; renombrados?: string[] }>($, 'importar_documentos', { carpeta: nueva.carpeta, rutas: eleccion.rutas }),
    )
    if (r) $.ui.toast(`${r.copiados} documento(s) añadidos${r.omitidos.length ? `; ${r.omitidos.length} omitido(s): ${r.omitidos.join('; ')}` : ''}${r.renombrados?.length ? `; con otro nombre para no pisar otro: ${r.renombrados.join(', ')}` : ''}.`)
  } else if (eleccion.estado === 'sin-selector') {
    await abrirFichero($, nueva.ruta)
    $.ui.toast('Arrastra los documentos a la caja del chat y pulsa Enter, o a la carpeta que se ha abierto y pulsa «Actualizar».')
  }
  await update($, panel, x => ({ ...x, carpeta: nueva.carpeta, validacion: null }))
  await cargar($)
}

async function abrirCarpeta($: Motor) {
  const p = await read($, panel)
  if (!p.carpeta) return
  const ruta = rutaDe(p.carpetaEntrada, p.carpeta)
  if (!(await abrirFichero($, ruta))) $.ui.toast(`La carpeta está en ${ruta}`)
}

async function cargarOferta($: Motor) {
  const eleccion = await elegirFicheros($, 'Elige el fichero de la oferta', false)
  if (eleccion.estado === 'sin-selector') {
    $.ui.toast('Deja un fichero oferta.pdf (o .docx, .md, .txt) en la carpeta del proceso y se usará solo.')
    return
  }
  if (eleccion.estado !== 'elegidos') return
  const r = await paso($, 'Leyendo la oferta…', () =>
    llamar<{ fichero: string; texto: string }>($, 'leer_oferta_de_fichero', { ruta: eleccion.rutas[0], para_panel: true }),
  )
  if (r) await update($, panel, x => ({ ...x, parametros: { ...x.parametros, oferta: r.texto }, validacion: null }))
}

// ---------------------------------------------------------------- archivos arrastrados al chat

// Rutas de documentos en el texto (lo que deja el chat al arrastrar un fichero, con o sin @ y comillas).
const RUTA = /(?<![\w:/\\])@?["']?((?:\/|[A-Za-z]:\\)[^\n"']*?\.(?:pdf|docx|txt|md))["']?(?=\s|$)/gi
const EXTENSION_DE: Record<string, string> = {
  'application/pdf': '.pdf', 'text/plain': '.txt', 'text/markdown': '.md',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document': '.docx',
}

type Adjunto = { type: string; id?: string; filename?: string; mediaType?: string }

/** Lee entero un adjunto del mensaje en curso (en trozos de base64). */
async function leerAdjunto($: Motor, id: string): Promise<string | null> {
  let base64 = ''
  let desde: number | undefined = 0
  while (desde !== undefined) {
    const trozo = await $.prompt.media({ id, offset: desde })
    if (!('base64' in trozo) || typeof trozo.base64 !== 'string') return null
    base64 += trozo.base64
    desde = trozo.next
  }
  return base64
}

// Para mandar un archivo a Claude a propósito con una tarea abierta: el mensaje empieza por estas palabras.
const PARA_CLAUDE = /^\s*para claude\s*[:,]/i
const MAX_TEXTO_CON_ARCHIVOS = 60

type Recogida = { guardados: number; omitidos: string[]; carpeta: string } | { bloqueado: string } | null

/**
 * Guarda en la carpeta del proceso los documentos de un mensaje que solo trae archivos.
 * - null: el mensaje no trae documentos para Kaizen RRHH y sigue su curso.
 * - bloqueado: trae documentos, pero no se han podido guardar. El mensaje se para igualmente: ante la
 *   duda, un CV nunca llega a Claude sin anonimizar.
 */
async function recogerArrastrados($: Motor, texto: string, adjuntos: readonly Adjunto[], enTarea: boolean): Promise<Recogida> {
  if (PARA_CLAUDE.test(texto)) return null
  const archivos = adjuntos.filter(a => a.type === 'document' || a.type === 'image')
  // Una ruta escrita no lleva el contenido del fichero: solo cuenta con una tarea abierta.
  const rutas = enTarea ? [...texto.matchAll(RUTA)].map(m => m[1]!) : []
  if (!archivos.length && !rutas.length) return null
  const salida = 'Si querías mandárselo a Claude tal cual, empieza el mensaje por «Para Claude:».'
  if (!enTarea) {
    if (!archivos.some(a => a.type === 'document')) return null // una captura con el panel en el menú no es un CV
    return { bloqueado: `No se ha enviado: el panel de RRHH está abierto y Claude vería los documentos sin anonimizar. Elige antes una tarea en el panel y vuelve a arrastrarlos. ${salida}` }
  }
  if (texto.replace(RUTA, '').trim().length > MAX_TEXTO_CON_ARCHIVOS)
    return { bloqueado: `No se ha enviado: Claude vería los documentos sin anonimizar. Arrastra solo los archivos, sin texto, y se guardarán en el proceso. ${salida}` }
  const destino = await carpetaDestino($)
  if (!destino) {
    const { error } = await read($, panel)
    return { bloqueado: `No se ha enviado ni guardado nada: no se pudo crear la carpeta del proceso${error ? ` (${error})` : ''}. Vuelve a intentarlo. ${salida}` }
  }
  let guardados = 0
  const omitidos: string[] = []
  for (const [i, a] of archivos.entries()) {
    if (a.type !== 'document' || !a.id) {
      omitidos.push(`${a.filename || `archivo ${i + 1}`}: usa PDF, Word, TXT o MD`)
      continue
    }
    const nombre = a.filename || `documento-${i + 1}${EXTENSION_DE[a.mediaType ?? ''] ?? '.pdf'}`
    try {
      const base64 = await leerAdjunto($, a.id)
      if (!base64) throw new Error('no se pudo leer')
      await llamar($, 'guardar_documento', { carpeta: destino.carpeta, nombre, base64 })
      guardados += 1
    } catch (e) {
      omitidos.push(`${nombre}: ${mensaje(e)}`)
    }
  }
  if (rutas.length) {
    try {
      const r = await llamar<{ copiados: number; omitidos: string[] }>($, 'importar_documentos', { carpeta: destino.carpeta, rutas })
      guardados += r.copiados
      omitidos.push(...r.omitidos)
    } catch (e) {
      omitidos.push(mensaje(e))
    }
  }
  return { guardados, omitidos, carpeta: destino.carpeta }
}

// ---------------------------------------------------------------- acciones de los botones

async function cargar($: Motor) {
  await paso($, 'Cargando recetas y carpetas…', async () => {
    const [recetas, d] = await Promise.all([
      llamar<Receta[]>($, 'listar_recetas'),
      llamar<{ carpeta_de_entrada: string; carpetas: Carpeta[] }>($, 'listar_carpetas'),
    ])
    if (!Array.isArray(recetas) || !Array.isArray(d?.carpetas)) throw new Error('Respuesta inesperada del servidor de Kaizen RRHH')
    await update($, panel, p => ({
      ...p, recetas, carpetas: d.carpetas, carpetaEntrada: d.carpeta_de_entrada,
      receta: recetas.some(r => r.nombre === p.receta) ? p.receta : '',
      carpeta: d.carpetas.some(c => c.nombre === p.carpeta) ? p.carpeta : d.carpetas[0]?.nombre || '',
    }))
  })
}

/** Entra en la sección de una tarea desde el menú. Si es otra tarea, empieza de cero (los datos no se mezclan). */
async function elegirTarea($: Motor, receta: string) {
  await update($, panel, x => {
    if (x.receta === receta) return { ...x, paso: 0 }
    // Se propone la carpeta de ejemplo de la tarea si la elegida no lo es (una carpeta de nóminas no sirve para CV).
    const { ejemplos } = modo(receta)
    const ejemplo = ejemplos.find(n => x.carpetas.some(c => c.nombre === n))
    const deOtraTarea = Object.values(MODOS).some(o => o.ejemplos.includes(x.carpeta)) && !ejemplos.includes(x.carpeta)
    const carpeta = ejemplo && (!x.carpeta || deOtraTarea) ? ejemplo : x.carpeta // una carpeta propia se respeta
    return { ...x, receta, carpeta, paso: 0, parametros: {}, validacion: null, prueba: null, completo: null, acepto: false, informe: '', error: '' }
  })
}

/** Vuelve al menú de tareas sin perder la carpeta ni el nombre. */
async function volverAlMenu($: Motor) {
  await update($, panel, x => ({ ...x, receta: '', paso: 0, validacion: null, error: '' }))
}

const entrada = (p: Panel) => ({ receta: p.receta, carpeta: p.carpeta, parametros: p.parametros, responsable: p.responsable })

async function comprobar($: Motor) {
  const p = await read($, panel)
  const v = await paso($, 'Comprobando documentos…', () => llamar<Validacion>($, 'validar_entrada', { ...entrada(p), para_panel: true }))
  if (v) await update($, panel, x => ({ ...x, validacion: v, paso: 1 }))
}

async function probar($: Motor) {
  const p = await read($, panel)
  const proc = await paso($, 'Preparando la prueba…', () =>
    llamar<Proceso>($, 'crear_proceso', { ...entrada(p), modo: 'prueba', documentos_prueba: DOCS_PRUEBA }),
  )
  if (!proc) return
  await update($, panel, x => ({ ...x, prueba: proc, completo: null, paso: 2, informe: '', ultimoAvance: Date.now(), parado: false }))
  void pedirLectura($, proc)
  seguir($, proc)
}

async function empezar($: Motor) {
  const p = await read($, panel)
  if (!p.acepto) return
  const proc = await paso($, 'Preparando el proceso completo…', () =>
    llamar<Proceso>($, 'crear_proceso', { ...entrada(p), modo: 'completo', reutilizar_prueba: p.prueba?.proceso_id }),
  )
  if (!proc) return
  await update($, panel, x => ({ ...x, completo: proc, paso: 4, informe: '', ultimoAvance: Date.now(), parado: false }))
  if (!proc.terminado) {
    void pedirLectura($, proc)
    seguir($, proc)
  }
}

async function continuar($: Motor, proc: Proceso) {
  await update($, panel, x => ({ ...x, parado: false, ultimoAvance: Date.now() }))
  void pedirLectura($, proc)
  seguir($, proc)
}

async function informe($: Motor, proc: Proceso) {
  const r = await paso($, 'Generando el informe…', () => llamar<{ fichero: string }>($, 'generar_informe', { proceso_id: proc.proceso_id }))
  if (!r) return
  await update($, panel, x => ({ ...x, informe: r.fichero }))
  const abierto = await abrirFichero($, r.fichero)
  $.ui.toast(abierto ? 'Informe abierto en el navegador.' : `Informe guardado en ${r.fichero}`)
}

// ---------------------------------------------------------------- registro

// Claude Code marca el origen de todos los mensajes, también los que escribe la persona («composer»).
// El resto (este plugin, avisos de tareas, otras sesiones) no trae archivos arrastrados y sigue su curso.
const DE_LA_PERSONA = ['composer', 'bridge', 'sdk', 'unclassified']

export const register: Register = on => {
  on('session.start', async ($, e, next) => {
    await $.command.register({ name: 'rrhh', description: 'Abre el panel de Kaizen RRHH (revisar CV y documentos)' })
    // Si quedó un proceso a medias, se retoma su seguimiento.
    const p = await read($, panel)
    const activo = p.paso === 4 ? p.completo : p.paso === 2 ? p.prueba : null
    if (activo && !activo.terminado) seguir($, activo)
    return next(e)
  })

  // Archivos arrastrados a la caja del chat con el panel abierto: se guardan para el proceso y el
  // mensaje no llega a Claude (los leerá después, anonimizados).
  on('prompt.submit', async ($, e, next) => {
    if (e.isMeta || (e.origin && !DE_LA_PERSONA.includes(e.origin.kind))) return next(e)
    if (e.command && !e.attachments?.length) return next(e) // un comando con una ruta no es un arrastre
    const p = await read($, panel)
    if (!Array.isArray(p.recetas) || !p.recetas.length) return next(e) // el panel no se ha abierto
    const r = await recogerArrastrados($, e.text, (e.attachments ?? []) as readonly Adjunto[], !!p.receta)
    if (!r) return next(e)
    if ('bloqueado' in r) return { drop: r.bloqueado }
    // Con una lectura en marcha no se cambia de paso: se perdería el seguimiento.
    const leyendo = (p.paso === 2 && p.prueba && !p.prueba.terminado) || (p.paso === 4 && p.completo && !p.completo.terminado)
    await update($, panel, x => (leyendo ? x : { ...x, carpeta: r.carpeta, validacion: null, paso: 0 }))
    void cargar($)
    const omitidos = r.omitidos.length ? ` No se pudieron añadir: ${r.omitidos.join('; ')}.` : ''
    return { drop: `${r.guardados} documento(s) guardados en «${r.carpeta}» para Kaizen RRHH. No se han enviado a Claude: los leerá anonimizados al procesarlos.${omitidos}` }
  }).catch(($, e, next) => {
    // Si el filtro falla, Claude Code dejaría pasar el mensaje: con documentos dentro, se para.
    if (next.called || !e.attachments?.some(a => a.type === 'document')) return next(e)
    return { drop: 'No se ha enviado: el panel de RRHH ha fallado al guardar los documentos y Claude los vería sin anonimizar. Vuelve a intentarlo o usa «Añadir documentos…».' }
  })

  on('command.run', { command: 'rrhh' }, async $ => {
    await $.ui.open({ id: PANE, title: 'RRHH · Lean Improvements', focus: true })
    const p = await read($, panel)
    if (!p.recetas.length) void cargar($)
    return { text: 'Panel de RRHH abierto.' }
  })

  on('ui.render', { component: 'Pane', requestId: PANE }, async ($, e) => {
    const el = $.ui.resolve(e)
    const { Box, Text, Button, Input, Select, Markdown } = el
    // Svg solo existe donde se puede dibujar (escritorio, VS Code); en la terminal se muestra el texto.
    // Se mira la superficie, no si existe `el.Svg`: en la terminal existe, pero no dibuja nada y los títulos desaparecían.
    const Svg = e.surface !== 'terminal' && 'Svg' in el ? el.Svg : undefined
    const grafico = (source: string, alt: string) => (Svg ? <Svg source={source} alt={alt} /> : <Text dimColor>{alt}</Text>)
    const leido = await read($, panel)
    const lista = <X,>(x: unknown): X[] => (Array.isArray(x) ? (x as X[]) : [])
    const p: Panel = { ...INICIAL, ...leido, recetas: lista<Receta>(leido.recetas), carpetas: lista<Carpeta>(leido.carpetas), parametros: leido.parametros ?? {} }
    const receta = p.recetas.find(r => r.nombre === p.receta)
    const m = modo(p.receta)
    const enMenu = !receta && p.paso === 0
    const faltan = (receta?.parametros ?? []).filter(x => x.obligatorio && x.nombre !== 'oferta' && !p.parametros[x.nombre]?.trim())
    const listo = !!p.receta && !!p.carpeta && !!p.responsable.trim() && !faltan.length && !p.ocupado

    const titulo = (t: string) => <Text size="heading" weight="semibold">{t}</Text>
    const etiqueta = (t: string) => <Text size="caption" weight="bold" dimColor>{t.toUpperCase()}</Text>
    const avisoInforme = p.informe ? <Text size="footnote" dimColor>{`Informe guardado en ${p.informe}. Contiene datos personales: bórralo al cerrar el proceso.`}</Text> : null

    // ---------------- menú: una tarjeta grande por tarea
    const menu = (
      <Box flexDirection="column" gap={1}>
        {Svg ? null : <Text dimColor>Elige una tarea. Cada una tiene sus propios pasos y su informe.</Text>}
        <Box flexDirection="row" flexWrap="wrap" gap={1}>
          {p.recetas.map((r, i) => {
            const t = modo(r.nombre)
            return (
              <Box key={`tarea-${r.nombre}`} flexDirection="column" gap={1} width="48%" minWidth={34} flexGrow={1} borderStyle="round" borderColor="promptBorder" paddingX={2} paddingY={1}>
                {/* Sin fondo ni colores fijos: la tarjeta sigue el tema de la app (texto oscuro sobre claro, o al revés). */}
                {Svg ? (
                  <Box flexDirection="row" columnGap={2} alignItems="center">
                    <Svg source={iconoSvg(r.nombre)} alt="" />
                    <Box flexDirection="column">
                      <Text size="heading" weight="semibold">{r.titulo.replace(/\s*\(en pruebas\)/i, '')}</Text>
                      {/\(en pruebas\)/i.test(r.titulo) ? <Svg source={SELLO_EN_PRUEBAS} alt="En pruebas" /> : null}
                    </Box>
                  </Box>
                ) : <Text size="heading" weight="semibold">{`${t.icono}  ${r.titulo}`}</Text>}
                <Text>{r.resumen}</Text>
                <Text size="footnote" dimColor>{`Necesitas ${t.necesitas}.`}</Text>
                <Box flexDirection="row">
                  <Button key={`elegir-${r.nombre}`} label="Empezar →" variant="primary" {...(i < 9 ? { hotkey: String(i + 1) } : {})} onPress={() => void elegirTarea($, r.nombre)} />
                </Box>
              </Box>
            )
          })}
        </Box>
        {!p.recetas.length && !p.ocupado ? <Button key="cargar-tareas" label="Cargar tareas" variant="primary" onPress={() => void cargar($)} /> : null}
      </Box>
    )

    // ---------------- paso 1: preparar (la sección de la tarea elegida)
    const elegir = (
      <Box flexDirection="column" gap={1}>
        <Box flexDirection="row" columnGap={2} alignItems="center">
          <Button key="menu" label="← Menú" variant="secondary" onPress={() => void volverAlMenu($)} />
          <Text size="heading" weight="semibold">{`${m.icono}  ${receta?.titulo ?? ''}`}</Text>
        </Box>
        {receta?.descripcion ? <Text dimColor>{receta.descripcion}</Text> : receta ? <Text dimColor>{receta.resumen}</Text> : null}
        {m.nota ? (
          <Box borderStyle="round" borderColor="warning" paddingX={1}>
            <Text color="warning">{m.nota}</Text>
          </Box>
        ) : null}
        <Box flexDirection="column" gap={1} borderStyle="round" borderColor="promptBorder" paddingX={1} paddingY={1}>
          {etiqueta(`1 · Tus ${m.documentos}`)}
          {p.carpetas.length > 0 ? (
            <Select
              key="carpeta"
              label="Carpeta"
              value={p.carpeta}
              options={p.carpetas.map(c => ({ value: c.nombre, label: `${c.nombre} · ${c.documentos} documentos` }))}
              onSelect={v => void update($, panel, x => ({ ...x, carpeta: v, validacion: null }))}
            />
          ) : (
            <Text dimColor>Todavía no hay carpetas.</Text>
          )}
          {m.ejemplos.some(n => p.carpetas.some(c => c.nombre === n)) ? (
            <Text size="footnote" dimColor>{`Ejemplos para esta tarea: ${m.ejemplos.filter(n => p.carpetas.some(c => c.nombre === n)).join(', ')}`}</Text>
          ) : null}
          <Box flexDirection="row" columnGap={2} alignItems="center">
            <Button key="anadir" label={`Añadir ${m.documentos}…`} variant="primary" hotkey="a" onPress={() => !p.ocupado && void anadirDocumentos($)} />
            <Button key="nuevo-proceso" label="Nuevo proceso" variant="secondary" onPress={() => !p.ocupado && void nuevoProceso($)} />
            {p.carpeta ? <Button key="abrir-carpeta" label="Abrir carpeta" variant="secondary" onPress={() => void abrirCarpeta($)} /> : null}
          </Box>
          <Text size="footnote" color="warning">{`Más fácil: ${m.arrastrar.charAt(0).toLowerCase()}${m.arrastrar.slice(1)} Se guardan aquí y Claude no los ve hasta leerlos anonimizados.`}</Text>
        </Box>
        {(receta?.parametros.length ?? 0) > 0 && (
          <Box flexDirection="column" gap={1} borderStyle="round" borderColor="promptBorder" paddingX={1} paddingY={1}>
            {etiqueta(`2 · ${m.seccion}`)}
            {receta!.parametros.map(x => (
              <Input
                key={`p-${x.nombre}`}
                label={x.descripcion}
                value={p.parametros[x.nombre] ?? ''}
                rows={x.nombre === 'oferta' || x.nombre === 'descripcion' ? 5 : 1}
                onInput={v => void update($, panel, s => ({ ...s, parametros: { ...s.parametros, [x.nombre]: v } }))}
                onSubmit={v => void update($, panel, s => ({ ...s, parametros: { ...s.parametros, [x.nombre]: v } }))}
              />
            ))}
            {receta!.parametros.some(x => x.nombre === 'oferta') && (
              <Box flexDirection="row" columnGap={2} alignItems="center">
                <Button key="oferta" label="Cargar oferta desde archivo…" variant="secondary" onPress={() => !p.ocupado && void cargarOferta($)} />
                <Text size="footnote" dimColor>o deja un fichero oferta.pdf en la carpeta del proceso</Text>
              </Box>
            )}
          </Box>
        )}
        <Box flexDirection="column" gap={1} borderStyle="round" borderColor="promptBorder" paddingX={1} paddingY={1}>
          {etiqueta(`${(receta?.parametros.length ?? 0) > 0 ? '3' : '2'} · Quién lo revisa`)}
          <Input
            key="responsable"
            label="Tu nombre"
            placeholder="Queda en el registro del proceso"
            value={p.responsable}
            onInput={v => void update($, panel, s => ({ ...s, responsable: v }))}
            onSubmit={v => void update($, panel, s => ({ ...s, responsable: v }))}
          />
        </Box>
        <Box flexDirection="row" columnGap={2} alignItems="center">
          <Button key="comprobar" label={`Comprobar ${m.documentos}`} variant="primary" hotkey="c" onPress={() => listo && void comprobar($)} />
          <Button key="actualizar" label="Actualizar" variant="secondary" onPress={() => void cargar($)} />
          {!listo && !p.ocupado && <Text size="footnote" dimColor>Elige la carpeta y rellena los datos</Text>}
        </Box>
      </Box>
    )

    // ---------------- paso 2: comprobar
    const v = p.validacion
    const comprobarVista = v && (
      <Box flexDirection="column" gap={1}>
        {grafico(resumenSvg(v), `${v.documentos} documentos listos. Se ocultan: ${Object.entries(v.datos_ocultados_antes_de_enviar).map(([t, n]) => `${NOMBRES_DATO[t] ?? t} ${n}`).join(', ')}`)}
        {v.oferta_desde_fichero ? <Text dimColor>{`Oferta tomada de ${v.oferta_desde_fichero}`}</Text> : null}
        {v.parametros_que_faltan.length > 0 && <Text color="error">{`Faltan datos: ${v.parametros_que_faltan.join(', ')}`}</Text>}
        {v.avisos.length > 0 && (
          <Box flexDirection="column" borderStyle="round" borderColor="warning" paddingX={1}>
            {etiqueta('Revisa estos a mano')}
            {v.avisos.map(a => <Text color="warning">{`• ${a}`}</Text>)}
          </Box>
        )}
        <Box flexDirection="column" borderStyle="round" borderColor="promptBorder" paddingX={1}>
          {etiqueta('Así lo verá Claude · primer documento')}
          {/* Sin ``` dentro: el documento no puede cerrar el bloque y colar enlaces o imágenes en el panel. */}
          <Markdown text={'```\n' + v.ejemplo_texto_enviado.slice(0, 700).replace(/`{3,}/g, "'''") + '\n```'} />
        </Box>
        <Box flexDirection="row" columnGap={2} alignItems="center">
          {v.lista_para_piloto && (
            <Button key="probar" label={`Probar con ${Math.min(DOCS_PRUEBA, v.documentos)} documentos`} variant="primary" hotkey="p" onPress={() => !p.ocupado && void probar($)} />
          )}
          <Button key="atras" label="Atrás" variant="secondary" onPress={() => void update($, panel, x => ({ ...x, paso: 0 }))} />
        </Box>
      </Box>
    )

    // ---------------- paso 3: probar
    const pr = p.prueba
    const probarVista = pr && (
      <Box flexDirection="column" gap={1}>
        {grafico(progresoSvg(pr, 'Prueba'), `Prueba: ${terminados(pr)} de ${pr.total} documentos${pr.terminado ? ', terminada' : ''}`)}
        {!pr.terminado && <Text dimColor>Claude lee cada documento con un subagente. Puedes seguir trabajando; esto se actualiza solo.</Text>}
        {p.parado && (
          <Box flexDirection="row" columnGap={2} alignItems="center">
            <Text color="warning">Hace un rato que no avanza.</Text>
            <Button key="continuar-prueba" label="Continuar donde se quedó" variant="secondary" onPress={() => void continuar($, pr)} />
          </Box>
        )}
        {pr.terminado && (
          <Box flexDirection="column" gap={1}>
            <Text>Revisa el informe de prueba: ¿falta algo importante? ¿Las citas son correctas?</Text>
            <Box flexDirection="row" columnGap={2} alignItems="center">
              <Button key="informe-prueba" label="Abrir informe de prueba" variant="primary" hotkey="i" onPress={() => void informe($, pr)} />
              <Button key="seguir" label="Se ve bien, seguir" variant="secondary" onPress={() => void update($, panel, x => ({ ...x, paso: 3, acepto: false }))} />
              <Button key="ajustar" label="Ajustar los datos" variant="secondary" onPress={() => void update($, panel, x => ({ ...x, paso: 0 }))} />
            </Box>
            {avisoInforme}
          </Box>
        )}
      </Box>
    )

    // ---------------- paso 4: confirmar
    const total = v?.documentos ?? 0
    const yaLeidos = pr?.hechos ?? 0
    const confirmarVista = (
      <Box flexDirection="column" gap={1}>
        {titulo(`Leer los ${total} documentos`)}
        <Text>{`Por leer: ${Math.max(0, total - yaLeidos)} · ya leídos en la prueba: ${yaLeidos}`}</Text>
        <Text dimColor>Claude los leerá con tu plan de Claude, varios a la vez: no hay costes aparte. Con muchos documentos puede tardar y consumir buena parte de tu uso; si se detiene, podrás continuar donde se quedó.</Text>
        <Button key="acepto" plain onPress={() => void update($, panel, x => ({ ...x, acepto: !x.acepto }))}>
          <Text color={p.acepto ? "success" : undefined}>{`${p.acepto ? '☑' : '☐'} He revisado la prueba y quiero leer los ${total} documentos`}</Text>
        </Button>
        <Box flexDirection="row" columnGap={2} alignItems="center">
          <Button key="empezar" label="Empezar" variant="primary" hotkey="e" dimColor={!p.acepto} onPress={() => !p.ocupado && void empezar($)} />
          <Button key="atras-confirmar" label="Atrás" variant="secondary" onPress={() => void update($, panel, x => ({ ...x, paso: 2 }))} />
          {!p.acepto && <Text size="footnote" dimColor>Marca la casilla para empezar</Text>}
        </Box>
      </Box>
    )

    // ---------------- paso 5: seguimiento
    const co = p.completo
    const seguimientoVista = co && (
      <Box flexDirection="column" gap={1}>
        {grafico(progresoSvg(co, 'Proceso completo'), `Proceso completo: ${terminados(co)} de ${co.total} documentos${co.terminado ? ', terminado' : ''}`)}
        {!co.terminado && <Text dimColor>Puedes seguir trabajando; esto se actualiza solo.</Text>}
        {p.parado && (
          <Box flexDirection="row" columnGap={2} alignItems="center">
            <Text color="warning">Hace un rato que no avanza (quizá por el límite de uso).</Text>
            <Button key="continuar" label="Continuar donde se quedó" variant="secondary" onPress={() => void continuar($, co)} />
          </Box>
        )}
        {co.terminado && (
          <Box flexDirection="column" gap={1}>
            {co.revision + co.error > 0 && <Text color="warning">{`${co.revision + co.error} documento(s) para lectura manual: salen en el informe con un aviso, en su orden de llegada.`}</Text>}
            <Box flexDirection="row" columnGap={2} alignItems="center">
              <Button key="informe" label="Abrir informe" variant="primary" hotkey="i" onPress={() => void informe($, co)} />
              <Button key="nuevo" label="Nuevo proceso" variant="secondary" onPress={() => void update($, panel, x => ({ ...INICIAL, recetas: x.recetas, carpetas: x.carpetas, carpetaEntrada: x.carpetaEntrada, responsable: x.responsable }))} />
            </Box>
            {avisoInforme}
          </Box>
        )}
      </Box>
    )

    const vistas = [elegir, comprobarVista, probarVista, confirmarVista, seguimientoVista]

    return (
      <Box flexDirection="column" gap={1} paddingX={1}>
        {enMenu
          ? grafico(menuSvg(), '¿Qué quieres hacer?')
          : grafico(cabeceraSvg(p.paso, receta?.titulo), `Lean Improvements · ${receta?.titulo ?? 'RRHH'}. Paso ${p.paso + 1} de 5: ${PASOS[p.paso]}`)}
        {enMenu ? menu : (vistas[p.paso] ?? elegir)}
        {p.ocupado ? <Text dimColor>{`⏳ ${p.ocupado}`}</Text> : null}
        {p.error ? <Text color="error">{p.error}</Text> : null}
        <Text size="footnote" dimColor>La IA no puntúa, no ordena y no filtra a nadie. Tú decides.</Text>
      </Box>
    )
  })
}
