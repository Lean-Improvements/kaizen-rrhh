/** Informe HTML: determinista, sin IA, un único fichero autocontenido (la app React de web/informe). */
import { restaurar } from "./anonimizacion";
import { marcarCitas } from "./citas";
import { problemasEnSalida } from "./principios";
import type { Elemento, Proceso } from "./procesos";
import { rellenar, type Receta } from "./recetas";

export const MARCADOR = "__KAIZEN_RRHH_DATOS__";
const ESCAPES: Record<string, string> = { "<": "\\u003c", ">": "\\u003e", "&": "\\u0026", "\u2028": "\\u2028", "\u2029": "\\u2029" };

const restaurarTodo = (v: unknown, mapa: Record<string, string>): unknown =>
  typeof v === "string" ? restaurar(v, mapa)
  : Array.isArray(v) ? v.map((x) => restaurarTodo(x, mapa))
  : v && typeof v === "object" ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, restaurarTodo(x, mapa)]))
  : v;

/** Une cada documento con su resultado y aplica los principios. Ningún documento desaparece del informe. */
export function prepararElemento(e: Elemento, orden: number) {
  const base = {
    id: e.id, orden, llegada: e.llegada, fichero: e.fichero,
    nombre: e.mapa["[CANDIDATURA]"] ?? "",
    pii: [...new Set(Object.values(e.mapa))].sort((a, b) => b.length - a.length),
    cv: e.texto, estado_proceso: "pendiente" as string, motivo: "", salida: null as unknown,
    alertas: e.alertas ?? [], // se enseñan en cualquier estado: la persona decide qué hacer
    cotizacion: null as unknown, // solo nóminas leídas: cálculo del código frente a la nómina
  };
  if (e.estado === "pendiente") return { ...base, motivo: "Todavía no se ha leído este documento." };
  // Primero «revisión»: un documento retirado por no cumplir los principios ya no tiene resultado.
  if (e.estado === "revision" || (e.resultado && problemasEnSalida(e.resultado, e.texto_anonimizado).length))
    return { ...base, estado_proceso: "revision", motivo: "La lectura automática no cumplía los principios y se ha retirado. Revisa el documento completo." };
  if (e.estado === "error" || !e.resultado) return { ...base, estado_proceso: "error", motivo: e.motivo || "No se pudo leer automáticamente." };
  return {
    ...base, estado_proceso: "ok",
    salida: restaurarTodo(marcarCitas(e.resultado, e.texto_anonimizado), e.mapa),
    cotizacion: e.cotizacion ? restaurarTodo(e.cotizacion, e.mapa) : null,
  };
}

export function datosInforme(receta: Receta, proceso: Proceso) {
  const elementos = [...proceso.elementos].sort((a, b) => a.llegada.localeCompare(b.llegada) || a.id.localeCompare(b.id)); // orden de llegada
  const vista = receta.informe;
  const generado = new Date();
  return {
    informe: {
      id: proceso.id,
      titulo: rellenar(String(vista.titulo ?? receta.titulo), Object.fromEntries(receta.parametros.map((p) => [p.nombre, proceso.parametros[p.nombre] ?? ""]))),
      eyebrow: String(vista.eyebrow ?? receta.titulo),
      generado: generado.toLocaleString("es-ES", { dateStyle: "medium", timeStyle: "short" }),
      receta: `${receta.nombre} v${receta.version}`,
      modelo: "Claude (tu suscripción)",
      lote: `${proceso.carpeta} · ${proceso.modo === "prueba" ? "prueba" : "proceso completo"}`,
      modo: proceso.modo === "prueba" ? "piloto" : "lote",
      anonimizacion: "Por patrones, antes de que Claude lea nada (nombre, contacto, documentos de identidad, afiliación, IBAN, fecha de nacimiento, edad, dirección, enlaces). Puede escaparse algún dato",
      avisos: proceso.avisos,
    },
    vista,
    elementos: elementos.map((e, i) => prepararElemento(e, i + 1)),
  };
}

export function jsonParaScript(datos: unknown): string {
  return JSON.stringify(datos).replace(/[<>&\u2028\u2029]/g, (c) => ESCAPES[c]);
}

export function renderizar(plantilla: string, datos: unknown): string {
  if (!plantilla.includes(MARCADOR)) throw new Error(`La plantilla del informe no tiene el marcador ${MARCADOR}`);
  return plantilla.replace(MARCADOR, () => jsonParaScript(datos));
}

export function nombreFichero(receta: Receta, proceso: Proceso): string {
  const fecha = new Date().toISOString().slice(0, 19).replace(/[T:]/g, "-");
  const carpeta = proceso.carpeta.normalize("NFD").replace(/[^\w-]+/g, "-").replace(/^-|-$/g, "").toLowerCase();
  return `${receta.nombre}-${carpeta}${proceso.modo === "prueba" ? "-prueba" : ""}-${fecha}.html`;
}
