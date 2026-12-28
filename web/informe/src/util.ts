import type { Elemento, Faceta, FilaComparacion, Filtros, FuenteCotizacion, Revision, RevisionCotizacion } from "./tipos";

export const obtener = (o: unknown, ruta: string): unknown =>
  ruta.split(".").reduce<unknown>((a, k) => (a == null ? undefined : (a as Record<string, unknown>)[k]), o);

export const normalizar = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

export const dosCifras = (n: number) => String(n).padStart(2, "0");

export function fechaLegible(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return `${d.toLocaleDateString("es-ES", { day: "numeric", month: "short", year: "numeric" })} · ${d.toLocaleTimeString("es-ES", { hour: "2-digit", minute: "2-digit" })}`;
}

export const tono = (s: string) => [...s].reduce((h, c) => (h * 31 + c.charCodeAt(0)) % 360, 7);

export const iniciales = (s: string) =>
  s.split(/\s+/).filter(Boolean).slice(0, 2).map((p) => p[0]).join("").toUpperCase();

const escaparRegex = (s: string) => s.replace(/[.*+?^${}()|[\]\\/]/g, "\\$&");

export interface Segmento {
  texto: string;
  oculto?: boolean;
  marca?: boolean;
}

/** Parte un texto en segmentos y marca como ocultos los datos personales (modo ciego). */
export function ocultar(texto: string, pii: string[], activo: boolean, marca = false): Segmento[] {
  const valores = [...new Set(pii.filter((p) => p.trim().length > 1))].sort((a, b) => b.length - a.length);
  if (!activo || !valores.length) return [{ texto, marca }];
  // Palabras completas: ocultar «Ana» no debe tachar «Analista».
  const patron = new RegExp(`((?<![\\p{L}\\p{N}])(?:${valores.map(escaparRegex).join("|")})(?![\\p{L}\\p{N}]))`, "giu");
  return texto
    .split(patron)
    .filter((t) => t !== "")
    .map((t) => ({ texto: t, marca, oculto: valores.some((v) => v.toLowerCase() === t.toLowerCase()) }));
}

/** Busca la cita en el documento tolerando espacios, saltos de línea, mayúsculas, comillas y guiones distintos (como servidor/src/citas.ts). */
export function rangoCita(documento: string, cita: string): [number, number] | null {
  const palabras = cita.trim().replace(/[.;,]+$/, "").split(/\s+/).filter(Boolean);
  if (!palabras.length) return null;
  const m = new RegExp(palabras.map((p) => escaparRegex(p).replace(/["“”«»]/g, '["“”«»]').replace(/[\'‘’]/g, "['‘’]").replace(/[–—-]/g, "[–—-]")).join("\\s+"), "i").exec(documento);
  return m ? [m.index, m.index + m[0].length] : null;
}

export function segmentosDocumento(documento: string, cita: string | null, pii: string[], ciego: boolean): Segmento[] {
  const rango = cita ? rangoCita(documento, cita) : null;
  if (!rango) return ocultar(documento, pii, ciego);
  const [a, b] = rango;
  return [
    ...ocultar(documento.slice(0, a), pii, ciego),
    ...ocultar(documento.slice(a, b), pii, ciego, true),
    ...ocultar(documento.slice(b), pii, ciego),
  ];
}

export function valoresFaceta(elementos: Elemento[], ruta: string): string[] {
  const s = new Set<string>();
  for (const e of elementos) {
    const v = obtener(e.salida, ruta);
    if (Array.isArray(v)) v.forEach((x) => typeof x === "string" && s.add(x));
  }
  return [...s].sort((a, b) => a.localeCompare(b, "es"));
}

/** Los avisos nombran ficheros, y un fichero suele llamarse como la persona: en modo ciego se nombran por su número. */
export function avisoVisible(aviso: string, elementos: Elemento[], etiqueta: string, ciego: boolean): string {
  if (!ciego) return aviso;
  const porFichero = new Map(elementos.map((e) => [e.fichero, `${etiqueta} ${dosCifras(e.orden)}`]));
  const nombres = [...porFichero.keys()].filter(Boolean).sort((a, b) => b.length - a.length);
  return nombres.length ? aviso.replace(new RegExp(nombres.map(escaparRegex).join("|"), "g"), (f) => porFichero.get(f) ?? f) : aviso;
}

const revisionVacia: Revision = { estado: "", nota: "" };

/**
 * Filtra por hechos sin cambiar nunca el orden de llegada (principio 3).
 * Solo oculta: el informe siempre dice cuántas quedan fuera.
 */
export function filtrar(
  elementos: Elemento[],
  filtros: Filtros,
  facetas: Faceta[],
  revisiones: Record<string, Revision>,
): Elemento[] {
  const q = normalizar(filtros.q.trim());
  return elementos.filter((e) => {
    const rev = revisiones[e.id] ?? revisionVacia;
    for (const f of facetas) {
      const elegidos = filtros.facetas[f.ruta] ?? [];
      const valores = obtener(e.salida, f.ruta);
      if (elegidos.some((v) => !(Array.isArray(valores) && valores.includes(v)))) return false;
    }
    if (filtros.estado !== "*" && rev.estado !== filtros.estado) return false;
    if (q && !normalizar(`${e.cv} ${rev.nota} ${JSON.stringify(e.salida ?? {})}`).includes(q)) return false;
    return true;
  });
}

export function csv(elementos: Elemento[], revisiones: Record<string, Revision>, ciego: boolean): string {
  // Un texto que empieza por = + - @ se ejecutaría como fórmula al abrir el CSV en Excel.
  const celda = (v: string) => `"${(/^[=+\-@\t\r]/.test(v) ? `'${v}` : v).replace(/"/g, '""')}"`;
  const conCotizacion = elementos.some((e) => e.cotizacion);
  const filas = [["llegada", "orden", "fichero", "nombre", "estado", "nota", ...(conCotizacion ? ["cotizacion"] : [])]];
  for (const e of elementos) {
    const r = revisiones[e.id] ?? revisionVacia;
    filas.push([e.llegada, dosCifras(e.orden), ciego ? "" : e.fichero, ciego ? "" : e.nombre, r.estado, r.nota, ...(conCotizacion ? [textoResumen(e.cotizacion)] : [])]);
  }
  return filas.map((f) => f.map(celda).join(";")).join("\r\n");
}

// --- revisión de cotizaciones ---------------------------------------------------------------------
export const ETIQUETAS_CONCEPTO: Record<string, string> = {
  contingencias_comunes: "Contingencias comunes",
  mei: "MEI (equidad intergeneracional)",
  desempleo: "Desempleo",
  fogasa: "FOGASA",
  formacion_profesional: "Formación profesional",
  horas_extra_fuerza_mayor: "Horas extra de fuerza mayor",
  horas_extra_resto: "Resto de horas extra",
  solidaridad: "Solidaridad",
};

/** Datos de entrada de la nómina, en el orden en que se enseñan. `euros` indica si es un importe. */
export const DATOS_NOMINA: [clave: string, etiqueta: string, euros: boolean][] = [
  ["periodo", "Periodo", false],
  ["grupo_cotizacion", "Grupo de cotización", false],
  ["dias_cotizados", "Días cotizados", false],
  ["tipo_contrato", "Contrato", false],
  ["base_contingencias_comunes", "Base de contingencias comunes", true],
  ["base_contingencias_profesionales", "Base de AT y EP (desempleo, FP y FOGASA)", true],
  ["horas_extra_fuerza_mayor", "Horas extra de fuerza mayor", true],
  ["horas_extra_resto", "Resto de horas extra", true],
  ["retribucion_total", "Total devengado", true],
];

const conMiles = (entera: string) => entera.replace(/\B(?=(\d{3})+(?!\d))/g, ".");

/** 1989.3 → «1.989,30 €»; null → «—». A mano: Intl en es-ES no separa los miles con cuatro cifras. */
export function euros(n: number | null | undefined): string {
  if (n == null) return "—";
  const [entera, decimales] = Math.abs(n).toFixed(2).split(".");
  return `${n < 0 ? "−" : ""}${conMiles(entera)},${decimales} €`;
}

/** 4.7 → «4,70 %». */
export const porcentaje = (n: number) => `${n.toFixed(2).replace(".", ",")} %`;

/** Diferencia con signo: «+1,00 €», «−0,01 €», «0,00 €». */
export const diferencia = (n: number | null) => (n == null ? "—" : `${n > 0 ? "+" : ""}${euros(n)}`);

/**
 * Filas que se enseñan. Una cuota de la persona trabajadora que falta se ve siempre. Las de la empresa, solo si la
 * nómina muestra alguna: muchas no llevan esa parte, y eso se dice en una línea en vez de con filas vacías.
 */
export function filasVisibles(c: RevisionCotizacion): FilaComparacion[] {
  const conEmpresa = c.filas.some((f) => f.parte === "empresa" && f.estado !== "no_figura");
  return c.filas.filter((f) => f.estado !== "no_figura" || f.parte === "trabajador" || conEmpresa);
}

/** La línea literal de la nómina de la que sale lo que «dice la nómina» en esta fila. */
export function citaDeFila(salida: unknown, fila: FilaComparacion): string | null {
  const lista = obtener(salida, `cuotas_${fila.parte}`);
  if (!Array.isArray(lista)) return null;
  const item = lista.find((x) => x && typeof x === "object" && (x as { concepto?: string }).concepto === fila.concepto) as { cita?: string } | undefined;
  return item?.cita ?? null;
}

/** Cómo ha calculado el código esta fila: «2.000,00 € × 4,70 % · art. 4.a». */
export function detalleCalculo(cotizacion: RevisionCotizacion, fila: FilaComparacion): string {
  if (fila.concepto === "solidaridad") return fila.calculado == null ? "" : "Suma de los tramos del art. 17";
  const l = cotizacion.calculo?.lineas.find((x) => x.concepto === fila.concepto);
  if (!l || l.estado !== "calculado" || l.base == null) return "";
  const tipo = fila.parte === "empresa" ? l.tipo_empresa : l.tipo_trabajador;
  return tipo == null ? "" : `${euros(l.base)} × ${porcentaje(tipo)}${l.articulo ? ` · art. ${l.articulo}` : ""}`;
}

/** Normas distintas de las que salen los tipos del informe (normalmente una). */
export function fuentesCotizacion(elementos: Elemento[]): FuenteCotizacion[] {
  const vistas = new Map<string, FuenteCotizacion>();
  for (const e of elementos) {
    const f = e.cotizacion?.calculo?.fuente;
    if (f && !vistas.has(f.boe)) vistas.set(f.boe, f);
  }
  return [...vistas.values()];
}

/** «4 cuadran · 1 para revisar»: para el CSV y la cabecera de cada nómina. */
export function textoResumen(c: RevisionCotizacion | null | undefined): string {
  if (!c) return "";
  if (c.estado === "no_calculable") return `No calculable: ${c.motivo}`;
  const r = c.resumen;
  return [
    r.cuadra && `${r.cuadra} ${r.cuadra === 1 ? "cuadra" : "cuadran"}`,
    r.revisar && `${r.revisar} para revisar`,
    r.no_calculable && `${r.no_calculable} sin calcular`,
    r.no_figura && `${r.no_figura} no ${r.no_figura === 1 ? "figura" : "figuran"} en la nómina`,
  ].filter(Boolean).join(" · ");
}

// --- estado de cada ficha y resumen del informe ---------------------------------------------------
/** Lo que se ve de un vistazo en cada ficha. Describe hechos del proceso, nunca valora a la persona. */
export type TonoFicha = "cuadra" | "revisar" | "aviso" | "manual" | "leido" | "pendiente";

export function estadoFicha(e: Elemento): { tono: TonoFicha; texto: string } {
  if (e.estado_proceso === "pendiente") return { tono: "pendiente", texto: "Sin leer todavía" };
  if (e.estado_proceso !== "ok") return { tono: "manual", texto: "Lectura manual" };
  const c = e.cotizacion;
  if (c) {
    if (c.estado === "no_calculable") return { tono: "manual", texto: "Sin calcular" };
    if (c.resumen.revisar) return { tono: "revisar", texto: `${c.resumen.revisar} ${c.resumen.revisar === 1 ? "concepto" : "conceptos"} para revisar` };
    if (c.resumen.no_calculable) return { tono: "aviso", texto: `${c.resumen.no_calculable} sin calcular` };
    // «Todo cuadra» solo si se ha comparado algo de la persona trabajadora, no falta ninguna cuota y el cálculo no trae avisos.
    const visibles = filasVisibles(c);
    if (!visibles.some((f) => f.parte === "trabajador" && f.estado === "cuadra")) return { tono: "aviso", texto: "Sin cuotas que comparar" };
    const faltan = visibles.filter((f) => f.estado === "no_figura").length;
    if (faltan) return { tono: "aviso", texto: faltan === 1 ? "Falta 1 cuota en la nómina" : `Faltan ${faltan} cuotas en la nómina` };
    if (c.calculo?.avisos?.length) return { tono: "aviso", texto: "Cuadra, con avisos" };
    return { tono: "cuadra", texto: "Todo cuadra" };
  }
  if (e.alertas?.length) return { tono: "aviso", texto: "Posible instrucción oculta" };
  return { tono: "leido", texto: "Leído" };
}

export interface ResumenInforme {
  total: number;
  leidos: number;
  manual: number;
  pendientes: number;
  nominas: number; // documentos con revisión de cotización
  paraRevisar: number;
  cuadran: number;
  sinConfirmar: number; // nóminas sin nada que corregir pero que tampoco se pueden dar por buenas
  conAviso: number;
}

export function resumenInforme(elementos: Elemento[]): ResumenInforme {
  const tonos = elementos.map(estadoFicha);
  const contar = (t: TonoFicha) => tonos.filter((x) => x.tono === t).length;
  return {
    total: elementos.length,
    leidos: elementos.filter((e) => e.estado_proceso === "ok").length,
    manual: elementos.filter((e) => e.estado_proceso === "error" || e.estado_proceso === "revision").length,
    pendientes: elementos.filter((e) => e.estado_proceso === "pendiente").length,
    nominas: elementos.filter((e) => e.cotizacion).length,
    paraRevisar: contar("revisar"),
    cuadran: contar("cuadra"),
    sinConfirmar: elementos.filter((e, i) => e.cotizacion && (tonos[i].tono === "aviso" || tonos[i].tono === "manual")).length,
    conAviso: elementos.filter((e) => e.alertas?.length).length,
  };
}
