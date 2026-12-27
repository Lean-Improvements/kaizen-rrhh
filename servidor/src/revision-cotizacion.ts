/**
 * Receta «revisar-cotizacion»: une lo que extrae la IA de una nómina con la calculadora (cotizacion.ts).
 *
 * - `problemasDeExtraccion`: el servidor rechaza cualquier número que no aparezca escrito en su cita.
 *   Así la IA no puede «colar» un importe calculado por ella (principio 4).
 * - `aDatosNomina`: convierte el resultado validado en la entrada de la calculadora y en las cuotas
 *   que figuran en la nómina, para compararlas.
 */
import { citaEnDocumento } from "./citas";
import {
  calcularCotizacion, cargarTablaCotizacion, compararConNomina, esFormacionEnAlternancia, ETIQUETAS, filaComparada,
  type Calculo, type Concepto, type CuotasNomina, type DatosNomina, type FilaComparacion, type Parte,
} from "./cotizacion";

export const RECETA_COTIZACION = "revisar-cotizacion";

interface Dato<T> {
  valor: T | null;
  cita: string | null;
}

export interface CuotaEnNomina {
  concepto: Concepto | "solidaridad" | "otro";
  tipo_porcentaje: number | null;
  importe: number;
  cita: string;
}

export interface ResultadoNomina {
  datos: {
    periodo: Dato<string>;
    grupo_cotizacion: Dato<number>;
    dias_cotizados: Dato<number>;
    tipo_contrato: Dato<string>;
    base_contingencias_comunes: Dato<number>;
    base_contingencias_profesionales: Dato<number>;
    horas_extra_fuerza_mayor: Dato<number>;
    horas_extra_resto: Dato<number>;
    retribucion_total: Dato<number>;
  };
  cuotas_trabajador: CuotaEnNomina[];
  cuotas_empresa: CuotaEnNomina[];
  observaciones: string[];
}

// --- el número tiene que estar escrito en la cita ------------------------------------------------
const escapar = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const conMiles = (entera: string, separador: string) => entera.replace(/\B(?=(\d{3})+(?!\d))/g, separador);

/** Formas en que puede estar escrito un número en una nómina: 1.837,45 · 1837,45 · 1837.45 · 1,837.45 · 4,7 · 30. */
export function formasDeNumero(n: number): string[] {
  const [entera, decimales] = Math.abs(n).toFixed(2).split(".");
  const enteras = [...new Set([entera, conMiles(entera, ".")])];
  const formas = new Set<string>();
  for (const e of enteras) {
    formas.add(`${e},${decimales}`);
    if (decimales.endsWith("0")) formas.add(`${e},${decimales[0]}`);
    if (decimales === "00") formas.add(e);
  }
  formas.add(`${entera}.${decimales}`);
  formas.add(`${conMiles(entera, ",")}.${decimales}`);
  if (decimales.endsWith("0")) formas.add(`${entera}.${decimales[0]}`);
  return [...formas];
}

/** ¿Aparece el número en la cita, como número entero (no como trozo de otro)? Admite ceros a la izquierda («Grupo 05»). */
export function numeroEnCita(n: number, cita: string): boolean {
  // También se prueba sin espacios de miles («1 837,45» → «1837,45»), pero sin perder el texto original:
  // en «6,70 131,15» unir los espacios pegaría dos números distintos.
  const textos = [cita, cita.replace(/(\d)[ \u00A0\u202F](?=\d{3}\b)/g, "$1")];
  const signo = n < 0 ? "[-−]\\s*" : "";
  const patrones = formasDeNumero(n).map((f) => new RegExp(`(?<![\\d.,])${signo}0*${escapar(f)}(?!\\d|[.,]\\d)`));
  return textos.some((t) => patrones.some((p) => p.test(t)));
}

const recortar = (t: string) => (t.length > 80 ? `${t.slice(0, 79)}…` : t);

/** Citas que no están en la nómina. Sin esto, un importe inventado con su cita inventada llegaría al cálculo. */
export function citasInventadas(r: ResultadoNomina, documento: string): string[] {
  const citas: [string, string | null | undefined][] = [
    ...Object.entries(r.datos).map(([campo, d]) => [`datos.${campo}`, d.cita] as [string, string | null]),
    ...(["cuotas_trabajador", "cuotas_empresa"] as const).flatMap((p) => r[p].map((c, i) => [`${p}[${i}]`, c.cita] as [string, string])),
  ];
  return citas
    .filter(([, cita]) => cita?.trim() && !citaEnDocumento(cita, documento))
    .map(([ruta, cita]) => `${ruta}: la cita «${recortar(cita!)}» no aparece en el documento. Cópiala literalmente; si el dato no figura, no lo incluyas.`);
}

/** Errores que se devuelven a la IA para que corrija. Solo se llama con un resultado que ya cumple el esquema. */
export function problemasDeExtraccion(r: ResultadoNomina): string[] {
  const problemas: string[] = [];
  for (const [campo, d] of Object.entries(r.datos) as [string, Dato<unknown>][]) {
    if (d.valor === null) continue;
    if (!d.cita?.trim()) {
      problemas.push(`datos.${campo}: tiene valor pero falta la cita literal`);
      continue;
    }
    if (typeof d.valor === "number" && !numeroEnCita(d.valor, d.cita))
      problemas.push(`datos.${campo}: el número ${d.valor} no aparece en su cita «${recortar(d.cita)}». Copia el número tal como figura en la nómina; no lo calcules.`);
  }
  for (const parte of ["cuotas_trabajador", "cuotas_empresa"] as const)
    r[parte].forEach((c, i) => {
      if (!numeroEnCita(c.importe, c.cita))
        problemas.push(`${parte}[${i}].importe: ${c.importe} no aparece en su cita «${recortar(c.cita)}». Copia el importe que figura; no lo calcules.`);
      if (c.tipo_porcentaje !== null && !numeroEnCita(c.tipo_porcentaje, c.cita))
        problemas.push(`${parte}[${i}].tipo_porcentaje: ${c.tipo_porcentaje} no aparece en su cita. Si el porcentaje no figura en esa línea, pon null.`);
    });
  return problemas;
}

// --- del resultado a la calculadora -----------------------------------------------------------------
export interface EntradaCalculo {
  datos: DatosNomina | null; // null si falta el periodo: sin él no se sabe qué tabla aplicar
  cuotas: CuotasNomina; // lo que figura en la nómina, por concepto comparable
  solidaridad: Partial<Record<Parte, number>>; // la nómina suele dar la solidaridad en una línea; el cálculo va por tramos
  notas: string[];
}

const aCentimos = (n: number) => Math.round(n * 100);

export function aDatosNomina(r: ResultadoNomina): EntradaCalculo {
  const d = r.datos;
  const notas: string[] = [];
  const cuotas: CuotasNomina = {};
  const solidaridad: Partial<Record<Parte, number>> = {};
  for (const [lista, parte] of [[r.cuotas_trabajador, "trabajador"], [r.cuotas_empresa, "empresa"]] as const) {
    const vistas = new Map<string, number>();
    for (const c of lista) {
      if (c.concepto === "otro") {
        notas.push(`Cuota de ${parte} sin comparar (concepto no previsto): «${recortar(c.cita)}»`);
        continue;
      }
      vistas.set(c.concepto, (vistas.get(c.concepto) ?? 0) + 1);
      if (c.concepto === "solidaridad") {
        solidaridad[parte] = (aCentimos(solidaridad[parte] ?? 0) + aCentimos(c.importe)) / 100;
        continue;
      }
      const previo = cuotas[c.concepto]?.[parte] ?? 0;
      cuotas[c.concepto] = { ...cuotas[c.concepto], [parte]: (aCentimos(previo) + aCentimos(c.importe)) / 100 };
    }
    for (const [concepto, n] of vistas) if (n > 1) notas.push(`La nómina tiene ${n} líneas de ${concepto} (${parte}): se suman para comparar.`);
  }
  if (!d.periodo.valor) notas.push("No consta el periodo de la nómina: no se sabe qué tabla de cotización aplicar.");
  return {
    datos: d.periodo.valor
      ? {
        periodo: d.periodo.valor,
        grupo: d.grupo_cotizacion.valor,
        dias: d.dias_cotizados.valor,
        base_cc: d.base_contingencias_comunes.valor,
        base_cp: d.base_contingencias_profesionales.valor,
        contrato: d.tipo_contrato.valor,
        horas_extra_fuerza_mayor: d.horas_extra_fuerza_mayor.valor,
        horas_extra_resto: d.horas_extra_resto.valor,
        retribucion_total: d.retribucion_total.valor,
      }
      : null,
    cuotas,
    solidaridad,
    notas,
  };
}

// --- revisión completa de una nómina (se guarda junto al resultado) ---------------------------------
export interface RevisionCotizacion {
  estado: "calculado" | "no_calculable";
  motivo: string; // por qué no se ha podido calcular; vacío si se ha calculado
  filas: FilaComparacion[]; // por concepto y parte: lo que dice la nómina frente a lo que calcula el código
  calculo: Calculo | null;
  notas: string[]; // avisos del cálculo y de la extracción, para la persona de RRHH
  resumen: Record<FilaComparacion["estado"], number>;
}

const ETIQUETA_SOLIDARIDAD = "Cotización adicional de solidaridad";
export const etiquetaConcepto = (c: FilaComparacion["concepto"]) => (c === "solidaridad" ? ETIQUETA_SOLIDARIDAD : ETIQUETAS[c]);

function contar(filas: FilaComparacion[]): RevisionCotizacion["resumen"] {
  const r = { cuadra: 0, revisar: 0, no_calculable: 0, no_figura: 0 };
  for (const f of filas) r[f.estado]++;
  return r;
}

const sinCalculo = (motivo: string, notas: string[]): RevisionCotizacion =>
  ({ estado: "no_calculable", motivo, filas: [], calculo: null, notas, resumen: contar([]) });

/** La solidaridad se calcula por tramos y la nómina la da en una línea: se comparan las sumas. */
function filasSolidaridad(calculo: Calculo, enNomina: EntradaCalculo["solidaridad"]): FilaComparacion[] {
  const tramos = calculo.lineas.filter((l) => l.concepto.startsWith("solidaridad_tramo"));
  const filas: FilaComparacion[] = [];
  for (const parte of ["trabajador", "empresa"] as const) {
    const nomina = enNomina[parte] ?? null;
    const pendiente = tramos.find((l) => l.estado === "no_calculable");
    if (pendiente && pendiente.estado === "no_calculable") {
      filas.push({ concepto: "solidaridad", parte, calculado: null, nomina, diferencia: null, estado: "no_calculable", nota: pendiente.motivo });
      continue;
    }
    const calculado = tramos.reduce((s, l) => s + (l.estado === "calculado" ? aCentimos(parte === "empresa" ? l.cuota_empresa : l.cuota_trabajador) : 0), 0) / 100;
    if (nomina === null) {
      if (calculado > 0) filas.push({ concepto: "solidaridad", parte, calculado, nomina: null, diferencia: null, estado: "no_figura", nota: "La nómina no muestra esta cuota" });
      continue;
    }
    filas.push(filaComparada("solidaridad", parte, calculado, nomina));
  }
  return filas;
}

/**
 * Calcula la cotización de una nómina con la tabla oficial de su periodo y la compara con lo que dice la nómina.
 * Nunca lanza: si algo falta, la revisión queda «no calculable» y dice por qué.
 */
export function revisarCotizacion(resultado: ResultadoNomina, carpetaNormativa: string): RevisionCotizacion {
  const entrada = aDatosNomina(resultado);
  const notas = [...entrada.notas];
  if (!entrada.datos) return sinCalculo("No consta el periodo de la nómina.", notas);
  // Las cuotas de estos contratos son únicas mensuales (art. 46 de la orden), no porcentajes: calcularlas así daría avisos falsos.
  if (esFormacionEnAlternancia(entrada.datos.contrato))
    return sinCalculo("Los contratos de formación en alternancia cotizan con cuotas únicas (art. 46), que todavía no se calculan.", notas);
  let calculo: Calculo;
  try {
    calculo = calcularCotizacion(entrada.datos, cargarTablaCotizacion(carpetaNormativa, entrada.datos.periodo));
  } catch (e) {
    return sinCalculo(e instanceof Error ? e.message : String(e), notas);
  }
  notas.push(...calculo.avisos);
  if (!calculo.fuente.revisada) notas.push(`Las cifras de la tabla (${calculo.fuente.norma}) están pendientes de revisión por una persona.`);
  notas.push(`Redondeo: ${calculo.fuente.redondeo}.`);

  const sinTramos: Calculo = { ...calculo, lineas: calculo.lineas.filter((l) => !l.concepto.startsWith("solidaridad_tramo")) };
  const filas = [...compararConNomina(sinTramos, entrada.cuotas), ...filasSolidaridad(calculo, entrada.solidaridad)];

  // Cuotas que la nómina muestra pero el código no ha podido calcular (p. ej. horas extra sin su importe).
  const calculados = new Set<string>(sinTramos.lineas.map((l) => l.concepto));
  for (const [concepto, partes] of Object.entries(entrada.cuotas) as [Concepto, Partial<Record<Parte, number | null>>][])
    if (!calculados.has(concepto))
      for (const parte of ["trabajador", "empresa"] as const)
        if (partes[parte] != null)
          filas.push({ concepto, parte, calculado: null, nomina: partes[parte]!, diferencia: null, estado: "no_calculable", nota: "La nómina muestra esta cuota, pero falta el dato para calcularla (por ejemplo, el importe de las horas extra)" });

  return { estado: "calculado", motivo: "", filas, calculo, notas, resumen: contar(filas) };
}
