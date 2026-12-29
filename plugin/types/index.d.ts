export type Parametro = { nombre: string; descripcion: string; obligatorio: boolean }
export type Receta = { nombre: string; titulo: string; resumen: string; descripcion?: string; parametros: Parametro[] }
export type Carpeta = { nombre: string; documentos: number }
export type Validacion = {
  documentos: number
  parametros_que_faltan: string[]
  avisos: string[]
  datos_ocultados_antes_de_enviar: Record<string, number>
  ejemplo_texto_enviado: string
  lista_para_piloto: boolean
  oferta_desde_fichero?: string
}
export type Proceso = {
  proceso_id: string
  modo: 'prueba' | 'completo'
  total: number
  hechos: number
  revision: number
  error: number
  pendientes: number
  terminado: boolean
}
export type Panel = {
  paso: number
  recetas: Receta[]
  carpetas: Carpeta[]
  carpetaEntrada: string
  receta: string
  carpeta: string
  parametros: Record<string, string>
  responsable: string
  validacion: Validacion | null
  prueba: Proceso | null
  completo: Proceso | null
  acepto: boolean
  informe: string
  ultimoAvance: number
  parado: boolean
  ocupado: string
  error: string
}

declare module 'claude-code' {
  interface PluginState {
    'kaizen-rrhh': { panel: Shaped<Panel> }
  }
}
