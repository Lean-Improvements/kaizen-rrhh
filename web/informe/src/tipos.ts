// Forma de los datos que inyecta el servidor (servidor/src/informe.ts).

export type EstadoProceso = "ok" | "error" | "revision" | "pendiente";

export interface Elemento {
  id: string;
  orden: number; // orden de llegada, empieza en 1
  llegada: string; // ISO 8601
  fichero: string;
  nombre: string;
  pii: string[]; // valores originales seudonimizados: se tachan en modo ciego
  cv: string; // documento original completo
  estado_proceso: EstadoProceso;
  motivo: string;
  salida: Record<string, unknown> | null;
  alertas?: string[]; // posibles instrucciones ocultas dirigidas a la IA (el documento se lee igualmente)
  cotizacion?: RevisionCotizacion | null; // solo nóminas: cálculo del código frente a la nómina
}

// --- revisión de cotizaciones (servidor/src/revision-cotizacion.ts) ---------------------------
export type EstadoFila = "cuadra" | "revisar" | "no_calculable" | "no_figura";

export interface FilaComparacion {
  concepto: string;
  parte: "trabajador" | "empresa";
  calculado: number | null;
  nomina: number | null;
  diferencia: number | null; // nómina − calculado
  estado: EstadoFila;
  nota: string;
}

export interface LineaCalculo {
  concepto: string;
  estado: "calculado" | "no_calculable";
  base?: number;
  tipo_empresa?: number;
  tipo_trabajador?: number;
  articulo?: string;
  motivo?: string;
}

export interface FuenteCotizacion {
  norma: string;
  boe: string;
  url: string;
  revisada: boolean;
  redondeo: string;
}

export interface RevisionCotizacion {
  estado: "calculado" | "no_calculable";
  motivo: string;
  filas: FilaComparacion[];
  calculo: { lineas: LineaCalculo[]; avisos?: string[]; fuente: FuenteCotizacion } | null;
  notas: string[];
  resumen: Record<EstadoFila, number>;
}

export interface Faceta {
  ruta: string;
  etiqueta: string;
}

export interface Vista {
  titulo?: string;
  eyebrow?: string;
  elemento?: string;
  estado_positivo?: string;
  secciones?: [string, string][];
  facetas?: Faceta[];
  subtitulo?: string;
}

export interface Informe {
  id: string;
  titulo: string;
  eyebrow: string;
  generado: string;
  receta: string;
  modelo: string;
  lote: string;
  modo: "piloto" | "lote";
  anonimizacion: string;
  avisos: string[];
}

export interface Datos {
  informe: Informe;
  vista: Vista;
  elementos: Elemento[];
}

/** Lo que decide la persona de RRHH. Nunca lo rellena el modelo. */
export type EstadoManual = "" | "pendiente" | "entrevistar" | "revisado";

export interface Revision {
  estado: EstadoManual;
  nota: string;
}

export interface EstadoLocal {
  ciego: boolean;
  revisiones: Record<string, Revision>;
}

export interface Filtros {
  q: string;
  facetas: Record<string, string[]>;
  estado: EstadoManual | "*";
}
