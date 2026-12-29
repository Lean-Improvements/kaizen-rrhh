import { expect, test } from 'claude-code/testing'

const PANE = {
  plugin: 'kaizen-rrhh',
  component: 'Pane',
  requestId: 'rrhh',
  props: {
    title: 'RRHH · Lean Improvements',
    isFocused: true,
    bodyColumns: 80,
    placement: 'dock',
    scroll: { offset: 0, bodyRows: 40 },
    view: {},
  },
} as const

const RECETAS = [
  { nombre: 'enfocar-cv', titulo: 'Revisar candidaturas', resumen: 'Lo relevante de cada CV.', parametros: [
    { nombre: 'puesto', descripcion: 'Nombre del puesto', obligatorio: true },
    { nombre: 'oferta', descripcion: 'Texto de la oferta', obligatorio: true },
  ] },
]
const CARPETAS = { carpeta_de_entrada: '/home/x/Documentos/kaizen-rrhh/entrada', carpetas: [{ nombre: 'prueba', documentos: 5 }] }

const respuesta = (valor: unknown) => ({
  value: {
    content: [{ type: 'text', text: JSON.stringify(valor) }],
    isError: false,
    structuredContent: Array.isArray(valor) ? { result: valor } : valor,
  },
})

test('el panel se dibuja en el menú de tareas, también antes de cargar los datos', async ($, on) => {
  on('command.register', () => ({ value: { command: 'rrhh' } }))
  on('ui.open', () => ({ value: { isPlaced: true } }))
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  on('mcp.call', (_, e: { tool?: string; args?: unknown[] }) => {
    const herramienta = e.tool ?? (e.args?.[1] as string)
    return respuesta(herramienta === 'listar_recetas' ? RECETAS : CARPETAS)
  })

  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })

  for (const surface of ['desktop', 'terminal'] as const) {
    const ui = await $.ui.mount({ ...PANE, surface })
    // En escritorio la pregunta va dibujada (Svg con su texto alternativo); en la terminal, como texto.
    const titulo = surface === 'desktop' ? (await ui.find({ type: 'Svg' }))?.props.alt : (await ui.find({ type: 'Text', text: /Qué quieres hacer/ }))?.text
    const dibujado = (await ui.findAll({})).map(x => `${x.type}: ${x.text ?? ''}`.slice(0, 80)).join(' | ')
    expect(titulo, `${surface} dibuja: ${dibujado || 'nada'}`).toBe('¿Qué quieres hacer?')
    await ui.unmount()
  }
})

test('el menú tiene una tarjeta por tarea y cada una abre su propia sección', async ($, on) => {
  // La primera carpeta es de CV: al entrar en nóminas se tiene que proponer la de nóminas.
  const CARPETAS_DEMO = { carpeta_de_entrada: '/home/x/Documentos/kaizen-rrhh/entrada', carpetas: [
    { nombre: 'administrativo-contable', documentos: 6 }, { nombre: 'nominas-marzo-2026', documentos: 6 }, { nombre: 'mi-proceso', documentos: 3 },
  ] }
  const TAREAS = [
    ...RECETAS,
    { nombre: 'revisar-cotizacion', titulo: 'Revisar cotizaciones (en pruebas)', resumen: 'Comprueba las cuotas de cada nómina.', parametros: [
      { nombre: 'descripcion', descripcion: 'Qué nóminas son', obligatorio: true },
    ] },
  ]
  on('command.register', () => ({ value: { command: 'rrhh' } }))
  on('ui.open', () => ({ value: { isPlaced: true } }))
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  on('mcp.call', (_, e: { tool?: string; args?: unknown[] }) => {
    const herramienta = e.tool ?? (e.args?.[1] as string)
    return respuesta(herramienta === 'listar_recetas' ? TAREAS : CARPETAS_DEMO)
  })

  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })
  await $.command.run({ command: 'rrhh' })
  const ui = await $.ui.mount({ ...PANE, surface: 'desktop' })
  // Las recetas se cargan en segundo plano al abrir el panel.
  const esperar = async (q: Parameters<typeof ui.find>[0]) => {
    for (let i = 0; i < 100; i++) {
      const x = await ui.find(q)
      if (x) return x
      await new Promise(r => setTimeout(r, 10))
    }
    return undefined
  }

  // Menú: una tarjeta con su botón por tarea, sin pasos todavía.
  expect(await esperar({ key: 'elegir-enfocar-cv' })).toBeTruthy()
  expect(await ui.find({ key: 'elegir-revisar-cotizacion' })).toBeTruthy()
  expect(await ui.find({ key: 'comprobar' })).toBeUndefined()

  // Sección de nóminas: sus propios textos.
  await ui.press({ key: 'elegir-revisar-cotizacion' })
  expect((await esperar({ type: 'Text', text: /LAS NÓMINAS$/ }))?.text).toBe('2 · LAS NÓMINAS')
  expect(await ui.find({ type: 'Text', text: /Claude solo copia los datos de cada nómina/ })).toBeTruthy()
  expect((await ui.find({ key: 'anadir' }))?.props.label).toBe('Añadir nóminas…')
  expect((await ui.find({ key: 'comprobar' }))?.props.label).toBe('Comprobar nóminas')
  expect((await ui.find({ key: 'carpeta' }))?.props.value).toBe('nominas-marzo-2026')

  // Volver al menú y entrar en candidaturas: textos de CV.
  await ui.press({ key: 'menu' })
  expect(await esperar({ key: 'elegir-enfocar-cv' })).toBeTruthy()
  await ui.press({ key: 'elegir-enfocar-cv' })
  expect((await esperar({ type: 'Text', text: /EL PUESTO$/ }))?.text).toBe('2 · EL PUESTO')
  expect((await ui.find({ key: 'anadir' }))?.props.label).toBe('Añadir CV…')
  expect((await ui.find({ key: 'carpeta' }))?.props.value).toBe('administrativo-contable')

  // Una carpeta propia se respeta al cambiar de tarea.
  await ui.select({ key: 'carpeta', value: 'mi-proceso' })
  await ui.press({ key: 'menu' })
  await ui.press({ key: (await esperar({ key: 'elegir-revisar-cotizacion' }))!.key! })
  expect((await esperar({ type: 'Text', text: /LAS NÓMINAS$/ }))?.text).toBe('2 · LAS NÓMINAS')
  expect((await ui.find({ key: 'carpeta' }))?.props.value).toBe('mi-proceso')
  await ui.unmount()
})

test('con el panel abierto, un documento arrastrado nunca sigue hacia Claude sin anonimizar', async ($, on) => {
  let fallaCarpeta = false
  const enviados: string[] = []
  on('command.register', () => ({ value: { command: 'rrhh' } }))
  on('ui.open', () => ({ value: { isPlaced: true } }))
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  on('mcp.call', (_, e) => {
    if (e.tool === 'crear_carpeta' && fallaCarpeta) return { value: { content: [{ type: 'text', text: 'disco lleno' }], isError: true } }
    return respuesta(e.tool === 'listar_recetas' ? RECETAS : e.tool === 'listar_carpetas' ? { ...CARPETAS, carpetas: [] } : { carpeta: 'proceso', ruta: '/x/proceso' })
  })
  // Hace de motor: lo que llega aquí es lo que vería Claude.
  on('prompt.submit', (_, e) => {
    enviados.push(e.text)
    return { text: e.text }
  })

  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })
  // Así llega un mensaje de verdad: con el origen que Claude Code pone al pulsar Enter.
  const origin = { kind: 'composer' }
  const enviar = (text: string) => $.prompt.submit({ text, wait: false, origin, attachments: [{ type: 'document', id: 'a1', filename: 'cv.pdf', mediaType: 'application/pdf' }] } as never)

  const ui = await $.ui.mount({ ...PANE, surface: 'desktop' })
  // Sin haber abierto el panel no se toca nada.
  await enviar('resume este PDF')
  expect(enviados.length).toBe(1)

  await $.command.run({ command: 'rrhh', args: '' } as never)
  for (let i = 0; i < 100 && !(await ui.find({ key: 'elegir-enfocar-cv' })); i++) await new Promise(r => setTimeout(r, 10))

  // En el menú, sin tarea elegida.
  expect((await enviar('')).drop).toMatch(/Elige antes una tarea/)
  await ui.press({ key: 'elegir-enfocar-cv' })
  for (let i = 0; i < 100 && !(await ui.find({ key: 'comprobar' })); i++) await new Promise(r => setTimeout(r, 10))

  // Con un texto largo al lado.
  expect((await enviar('Estos son los CV de la oferta de backend, revísalos cuando puedas, por favor')).drop).toMatch(/sin anonimizar/)
  // Si no se puede crear la carpeta.
  fallaCarpeta = true
  expect((await enviar('')).drop).toMatch(/no se pudo crear la carpeta/)
  expect(enviados.length).toBe(1)

  // La salida explícita y los mensajes normales sí llegan.
  await enviar('Para Claude: resume este PDF')
  await $.prompt.submit({ text: '¿Qué significa transferible?', wait: false, origin } as never)
  expect(enviados.length).toBe(3)
  // Un aviso de una tarea en segundo plano que nombra un fichero no es un arrastre.
  await $.prompt.submit({ text: 'Resultado en /tmp/salida.txt', wait: false, origin: { kind: 'task-notification' } } as never)
  expect(enviados.length).toBe(4)
  await ui.unmount()
})
