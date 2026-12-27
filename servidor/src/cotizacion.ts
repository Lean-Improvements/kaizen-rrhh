/**
 * Calculadora determinista de cotizaciones a la Seguridad Social (régimen general).
 *
 * Principio 4: el modelo interpreta y el código calcula. La IA extrae de la nómina los datos de entrada
 * con su cita; aquí se calculan las cuotas con la tabla oficial del año (datos/normativa/cotizacion/<año>.yaml)
 * y se comparan con lo que dice la nómina. Las diferencias son un aviso para revisar, nunca una conclusión.
 *
 * Todo es puro salvo `cargarTablaCotizacion`, que solo lee el YAML.
 * Los importes se calculan en céntimos enteros para que no haya errores de coma flotante.
 */
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { parse } from "yaml";
import { z } from "zod";

// --- tabla oficial --------------------------------------------------------------------------
const Tipo = z.object({ empresa: z.number(), trabajador: z.number(), total: z.number(), articulo: z.string() });
const Grupo = z.object({ descripcion: z.string(), unidad: z.enum(["mes", "dia"]), minima: z.number(), maxima: z.number() });
const Tramo = z.object({ desde: z.number(), hasta: z.number().nullable(), empresa: z.number(), trabajador: z.number(), total: z.number() });

const TablaCotizacion = z.object({
  norma: z.string(),
  boe: z.string(),
  url: z.string(),
  publicacion: z.string(),
  vigencia: z.object({ desde: z.string(), hasta: z.string() }),
  revision: z.object({ revisado_por: z.string().nullable(), fecha_revision: z.string().nullable() }).passthrough(),
  bases: z.object({
    tope_maximo_mensual: z.number(),
    tope_minimo_at_ep_mensual: z.number(),
    grupos: z.record(z.string(), Grupo),
    tiempo_parcial_minima_hora: z.record(z.string(), z.number()),
  }).passthrough(),
  tipos: z.object({
    contingencias_comunes: Tipo,
    mei: Tipo,
    desempleo: z.object({ indefinido: Tipo, duracion_determinada: Tipo }).passthrough(),
    fogasa: Tipo,
    formacion_profesional: Tipo,
    horas_extraordinarias: z.object({ fuerza_mayor: Tipo, resto: Tipo }),
  }),
  solidaridad: z.object({ articulo: z.string(), tramos: z.array(Tramo) }),
  redondeo: z.object({ en_la_orden: z.boolean(), regla_kaizen_rrhh: z.string(), validada: z.boolean() }),
}).passthrough();

export type TablaCotizacion = z.infer<typeof TablaCotizacion>;

/** Valida una tabla ya leída. Falla con un mensaje claro si al YAML le falta algo. */
export function validarTabla(datos: unknown): TablaCotizacion {
  const r = TablaCotizacion.safeParse(datos);
  if (!r.success) throw new Error(`Tabla de cotización no válida: ${r.error.issues.map((i) => `${i.path.join(".")} ${i.message}`).join("; ")}`);
  const t = r.data.tipos;
  const tipos = {
    contingencias_comunes: t.contingencias_comunes, mei: t.mei, fogasa: t.fogasa, formacion_profesional: t.formacion_profesional,
    desempleo_indefinido: t.desempleo.indefinido, desempleo_duracion_determinada: t.desempleo.duracion_determinada,
    horas_extra_fuerza_mayor: t.horas_extraordinarias.fuerza_mayor, horas_extra_resto: t.horas_extraordinarias.resto,
  };
  for (const [nombre, x] of [...Object.entries(tipos), ...r.data.solidaridad.tramos.map((x, i) => [`solidaridad tramo ${i + 1}`, x] as const)])
    if (aCentimos(x.empresa + x.trabajador) !== aCentimos(x.total)) throw new Error(`Tabla de cotización no válida: en ${nombre}, empresa + trabajador ≠ total`);
  return r.data;
}

/** Tabla del año del periodo (AAAA-MM). Error si no existe o si el periodo cae fuera de su vigencia. */
export function cargarTablaCotizacion(carpetaNormativa: string, periodo: string): TablaCotizacion {
  const ejercicio = periodo.slice(0, 4);
  const ruta = join(carpetaNormativa, "cotizacion", `${ejercicio}.yaml`);
  if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(periodo)) throw new Error(`Periodo no válido: «${periodo}» (se espera AAAA-MM)`);
  if (!existsSync(ruta)) throw new Error(`No hay tabla de cotización para ${ejercicio}`);
  const tabla = validarTabla(parse(readFileSync(ruta, "utf8")));
  if (`${periodo}-01` < tabla.vigencia.desde || `${periodo}-01` > tabla.vigencia.hasta)
    throw new Error(`El periodo ${periodo} queda fuera de la vigencia de ${tabla.norma}`);
  return tabla;
}

// --- datos de entrada (los extrae la IA de la nómina, con su cita) ----------------------------
export type Contrato = "indefinido" | "duracion_determinada";

export interface DatosNomina {
  periodo: string; // AAAA-MM
  grupo: number | null; // grupo de cotización, 1 a 11
  dias: number | null; // días cotizados en el periodo
  base_cc: number | null; // base de contingencias comunes que figura en la nómina
  base_cp: number | null; // base de contingencias profesionales (AT/EP), que es también la de desempleo, FOGASA y FP
  contrato: string | null; // tipo de contrato tal como lo dice la nómina
  horas_extra_fuerza_mayor?: number | null; // importe
  horas_extra_resto?: number | null; // importe
  retribucion_total?: number | null; // solo hace falta para la cotización de solidaridad
}

// --- resultado ------------------------------------------------------------------------------
export type Concepto =
  | "contingencias_comunes" | "mei" | "desempleo" | "fogasa" | "formacion_profesional"
  | "horas_extra_fuerza_mayor" | "horas_extra_resto"
  | "solidaridad_tramo_1" | "solidaridad_tramo_2" | "solidaridad_tramo_3";

export const ETIQUETAS: Record<Concepto, string> = {
  contingencias_comunes: "Contingencias comunes",
  mei: "Mecanismo de equidad intergeneracional (MEI)",
  desempleo: "Desempleo",
  fogasa: "FOGASA",
  formacion_profesional: "Formación profesional",
  horas_extra_fuerza_mayor: "Horas extraordinarias de fuerza mayor",
  horas_extra_resto: "Resto de horas extraordinarias",
  solidaridad_tramo_1: "Solidaridad, tramo 1",
  solidaridad_tramo_2: "Solidaridad, tramo 2",
  solidaridad_tramo_3: "Solidaridad, tramo 3",
};

export type LineaCalculo =
  | { concepto: Concepto; estado: "calculado"; base: number; tipo_empresa: number; tipo_trabajador: number; cuota_empresa: number; cuota_trabajador: number; articulo: string }
  | { concepto: Concepto; estado: "no_calculable"; motivo: string };

export interface Calculo {
  lineas: LineaCalculo[];
  total_empresa: number; // solo de las líneas calculadas
  total_trabajador: number;
  completo: boolean; // false si alguna línea obligatoria no se ha podido calcular
  avisos: string[]; // bases fuera de la banda del grupo, limitaciones del cálculo
  fuente: { norma: string; boe: string; url: string; revisada: boolean; redondeo: string };
}

// --- utilidades de importe ------------------------------------------------------------------
/** Euros a céntimos enteros (1837.45 → 183745). */
function aCentimos(euros: number): number {
  return Math.round(euros * 100);
}

/**
 * Cuota = base × tipo / 100, redondeada a céntimos con la mitad hacia arriba.
 * Se trabaja con enteros: base en céntimos × tipo en centésimas de punto (23,60 % → 2360).
 */
export function cuota(base: number, tipoPorcentaje: number): number {
  const producto = aCentimos(base) * Math.round(tipoPorcentaje * 100); // céntimos × 10 000
  return Math.floor((producto + 5000) / 10000) / 100;
}

/** 1989.3 → «1.989,30». A mano: el formato es-ES de Intl no separa los miles con cuatro cifras. */
function euros(n: number): string {
  const [entera, decimales] = Math.abs(n).toFixed(2).split(".");
  return `${n < 0 ? "−" : ""}${entera.replace(/\B(?=(\d{3})+(?!\d))/g, ".")},${decimales}`;
}

// --- tipo de contrato -----------------------------------------------------------------------
const plegar = (t: string) => t.normalize("NFD").replace(/[\u0300-\u036F]/g, "").toLowerCase();

/**
 * Tipo de desempleo según el contrato que figura en la nómina (art. 33.2.a de la orden).
 * Relevo, sustitución, interinidad, prácticas, formación y fijos discontinuos llevan el tipo de indefinido.
 * Si el texto no deja claro el tipo, devuelve null: mejor «no calculable» que adivinar.
 */
export function clasificarContrato(texto: string | null): Contrato | null {
  if (!texto?.trim()) return null;
  const t = plegar(texto);
  if (/\b(?:transformacion|conversion)\b[^.]{0,40}\ben\s+indefinid/.test(t)) return "indefinido"; // «de temporal en indefinido»
  if (/\b(relevo|sustitucion|interin\w*|practica\w*|formativ\w*|formacion\s+en\s+alternancia|aprendizaje|fijo[s]?\s+discontinuo\w*)\b/.test(t)) return "indefinido";
  if (/\b(temporal\w*|duracion\s+determinada|eventual\w*|circunstancias\s+de\s+la\s+produccion|obra\s+[oy]\s+servicio)\b/.test(t)) return "duracion_determinada";
  if (/\b(indefinid\w*|fij[oa]s?)\b/.test(t)) return "indefinido";
  return null;
}

export const esFormacionEnAlternancia = (contrato: string | null) =>
  /\b(?:formacion\s+en\s+alternancia|formacion\s+y\s+(?:el\s+)?aprendizaje|aprendizaje)\b/.test(plegar(contrato ?? ""));

// --- cálculo --------------------------------------------------------------------------------
const falta = (concepto: Concepto, motivo: string): LineaCalculo => ({ concepto, estado: "no_calculable", motivo });

function linea(concepto: Concepto, base: number, tipo: { empresa: number; trabajador: number; articulo: string }): LineaCalculo {
  return {
    concepto, estado: "calculado", base,
    tipo_empresa: tipo.empresa, tipo_trabajador: tipo.trabajador,
    cuota_empresa: cuota(base, tipo.empresa), cuota_trabajador: cuota(base, tipo.trabajador),
    articulo: tipo.articulo,
  };
}

/** Comprueba la base de contingencias comunes contra la banda del grupo. Solo avisa: nunca corrige la base. */
function comprobarBanda(d: DatosNomina, tabla: TablaCotizacion, avisos: string[]) {
  if (d.base_cc === null || d.grupo === null) return;
  const parcial = /\bparcial\b/.test(plegar(d.contrato ?? ""));
  if (parcial) avisos.push("Contrato a tiempo parcial: no se comprueba la base mínima, que depende de las horas trabajadas (art. 39).");
  const g = tabla.bases.grupos[String(d.grupo)];
  if (!g) return;
  let minima: number, maxima: number;
  if (g.unidad === "dia") {
    if (d.dias === null) {
      avisos.push(`No se comprueba la banda de la base: el grupo ${d.grupo} cotiza por días y no consta cuántos.`);
      return;
    }
    minima = aCentimos(g.minima) * d.dias / 100;
    maxima = aCentimos(g.maxima) * d.dias / 100;
  } else {
    if (d.dias !== null && d.dias < 30) {
      avisos.push(`No se comprueba la banda de la base: el periodo tiene ${d.dias} días cotizados y la orden fija bases mensuales.`);
      return;
    }
    minima = g.minima;
    maxima = g.maxima;
  }
  if (!parcial && aCentimos(d.base_cc) < aCentimos(minima))
    avisos.push(`La base de contingencias comunes (${euros(d.base_cc)} €) está por debajo de la mínima del grupo ${d.grupo} (${euros(minima)} €, art. 3).`);
  if (aCentimos(d.base_cc) > aCentimos(maxima))
    avisos.push(`La base de contingencias comunes (${euros(d.base_cc)} €) está por encima de la máxima del grupo ${d.grupo} (${euros(maxima)} €, art. 3).`);
  if (d.base_cp !== null && aCentimos(d.base_cp) > aCentimos(tabla.bases.tope_maximo_mensual))
    avisos.push(`La base de contingencias profesionales (${euros(d.base_cp)} €) supera el tope máximo (${euros(tabla.bases.tope_maximo_mensual)} €, art. 2.1).`);
}

/** Cotización adicional de solidaridad por tramos (art. 17). Solo con mes completo y la retribución total. */
function solidaridad(d: DatosNomina, tabla: TablaCotizacion, avisos: string[]): LineaCalculo[] {
  const ret = d.retribucion_total;
  const tope = tabla.bases.tope_maximo_mensual;
  if (ret === null || ret === undefined || aCentimos(ret) <= aCentimos(tope)) return [];
  if (d.dias !== null && d.dias < 30) {
    avisos.push("La retribución supera la base máxima, pero con un mes incompleto la solidaridad va en proporción a los días de alta (art. 17.2): no se calcula.");
    return [falta("solidaridad_tramo_1", "Mes incompleto: la proporción por días no está implementada")];
  }
  const lineas: LineaCalculo[] = [];
  let anterior = tope; // cada tramo empieza donde acaba el anterior (5.101,20 → 5.611,32 → 7.651,80)
  tabla.solidaridad.tramos.forEach((t, i) => {
    const hasta = t.hasta === null ? ret : Math.min(ret, t.hasta);
    const parte = (aCentimos(hasta) - aCentimos(anterior)) / 100;
    if (parte > 0) lineas.push(linea(`solidaridad_tramo_${i + 1}` as Concepto, parte, { ...t, articulo: `${tabla.solidaridad.articulo}.1` }));
    if (t.hasta !== null) anterior = t.hasta;
  });
  return lineas;
}

/** Cuotas de empresa y trabajador por concepto, con la tabla oficial. Una línea por concepto, calculada o «no calculable» con su motivo. */
export function calcularCotizacion(d: DatosNomina, tabla: TablaCotizacion): Calculo {
  const avisos: string[] = [];
  const lineas: LineaCalculo[] = [];
  const t = tabla.tipos;

  if (d.grupo !== null && !tabla.bases.grupos[String(d.grupo)]) avisos.push(`El grupo de cotización ${d.grupo} no existe en la tabla (grupos 1 a 11).`);
  comprobarBanda(d, tabla, avisos);

  // Contingencias comunes y MEI: sobre la base de contingencias comunes (arts. 4.a y 16).
  if (d.base_cc === null) {
    lineas.push(falta("contingencias_comunes", "Falta la base de contingencias comunes"), falta("mei", "Falta la base de contingencias comunes"));
  } else {
    lineas.push(linea("contingencias_comunes", d.base_cc, t.contingencias_comunes), linea("mei", d.base_cc, t.mei));
  }

  // Desempleo, FOGASA y FP: sobre la base de contingencias profesionales (art. 33.1).
  const contrato = clasificarContrato(d.contrato);
  if (d.base_cp === null) {
    for (const c of ["desempleo", "fogasa", "formacion_profesional"] as const) lineas.push(falta(c, "Falta la base de contingencias profesionales"));
  } else {
    lineas.push(contrato
      ? linea("desempleo", d.base_cp, t.desempleo[contrato])
      : falta("desempleo", d.contrato ? `No se puede saber el tipo de desempleo con el contrato «${d.contrato}»` : "Falta el tipo de contrato"));
    lineas.push(linea("fogasa", d.base_cp, t.fogasa), linea("formacion_profesional", d.base_cp, t.formacion_profesional));
  }

  // Horas extraordinarias: cotización adicional sobre su importe (art. 5).
  if (d.horas_extra_fuerza_mayor) lineas.push(linea("horas_extra_fuerza_mayor", d.horas_extra_fuerza_mayor, t.horas_extraordinarias.fuerza_mayor));
  if (d.horas_extra_resto) lineas.push(linea("horas_extra_resto", d.horas_extra_resto, t.horas_extraordinarias.resto));

  lineas.push(...solidaridad(d, tabla, avisos));

  const calculadas = lineas.filter((l): l is Extract<LineaCalculo, { estado: "calculado" }> => l.estado === "calculado");
  const suma = (k: "cuota_empresa" | "cuota_trabajador") => calculadas.reduce((s, l) => s + aCentimos(l[k]), 0) / 100;
  return {
    lineas,
    total_empresa: suma("cuota_empresa"),
    total_trabajador: suma("cuota_trabajador"),
    completo: lineas.every((l) => l.estado === "calculado"),
    avisos,
    fuente: {
      norma: tabla.norma, boe: tabla.boe, url: tabla.url,
      revisada: tabla.revision.revisado_por !== null,
      redondeo: `${tabla.redondeo.regla_kaizen_rrhh}${tabla.redondeo.validada ? "" : " (regla de Kaizen RRHH pendiente de validar: la orden no fija redondeo)"}`,
    },
  };
}

// --- comparación con la nómina ------------------------------------------------------------------
export type Parte = "empresa" | "trabajador";
export type CuotasNomina = Partial<Record<Concepto, Partial<Record<Parte, number | null>>>>;

export interface FilaComparacion {
  concepto: Concepto | "solidaridad";
  parte: Parte;
  calculado: number | null;
  nomina: number | null;
  diferencia: number | null; // nómina − calculado
  estado: "cuadra" | "revisar" | "no_calculable" | "no_figura";
  nota: string;
}

/** Fila con lo calculado y lo que dice la nómina. «revisar» es un aviso, no una conclusión. */
export function filaComparada(concepto: FilaComparacion["concepto"], parte: Parte, calculado: number, nomina: number): FilaComparacion {
  const diferencia = (aCentimos(nomina) - aCentimos(calculado)) / 100;
  return {
    concepto, parte, calculado, nomina, diferencia,
    estado: diferencia === 0 ? "cuadra" : "revisar",
    nota: diferencia === 0 ? "" : Math.abs(diferencia) <= 0.01 ? "Diferencia de un céntimo: puede ser el redondeo" : "No coincide con el cálculo: revisar",
  };
}

/**
 * Compara lo calculado con lo que figura en la nómina, concepto a concepto.
 * «revisar» significa que no coincide: es un aviso para la persona, nunca una conclusión.
 */
export function compararConNomina(calculo: Calculo, nomina: CuotasNomina): FilaComparacion[] {
  const filas: FilaComparacion[] = [];
  for (const l of calculo.lineas)
    for (const parte of ["trabajador", "empresa"] as const) {
      const enNomina = nomina[l.concepto]?.[parte] ?? null;
      if (l.estado === "no_calculable") {
        filas.push({ concepto: l.concepto, parte, calculado: null, nomina: enNomina, diferencia: null, estado: "no_calculable", nota: l.motivo });
        continue;
      }
      const calculado = parte === "empresa" ? l.cuota_empresa : l.cuota_trabajador;
      if (calculado === 0 && enNomina === null) continue; // p. ej. FOGASA del trabajador: no existe
      if (enNomina === null) {
        filas.push({ concepto: l.concepto, parte, calculado, nomina: null, diferencia: null, estado: "no_figura", nota: "La nómina no muestra esta cuota" });
        continue;
      }
      filas.push(filaComparada(l.concepto, parte, calculado, enNomina));
    }
  return filas;
}
