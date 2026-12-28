/** Los principios de PRINCIPIOS.md expresados como código. */
import { citaEnDocumento } from "./citas";

/** Nombres de campo que ningún esquema de receta puede tener (principio 1). */
export const CAMPOS_PROHIBIDOS = new Set([
  "puntuacion", "puntaje", "score", "scoring", "nota", "calificacion", "valoracion",
  "ranking", "rank", "posicion", "orden", "prioridad",
  "apto", "veredicto", "decision", "recomendacion", "recomendado", "descartar", "descarte",
  "cumple", "encaje", "porcentaje_encaje", "match", "fit", "idoneidad", "adecuacion",
]);

/** Lenguaje de descarte o de evaluación de personas (principios 1 y 2). */
export const PATRONES_DESCARTE = [
  String.raw`\bno\s+apt[oa]s?\b`, String.raw`\bapt[oa]s?\s+para\b`, String.raw`\bdescart\w*`, String.raw`\bno\s+recomendad[oa]s?\b`,
  String.raw`\bno\s+recomiend\w*`, String.raw`\bno\s+cumple\w*`, String.raw`\brechaz\w*`, String.raw`\bno\s+encaja\w*`,
  String.raw`\bno\s+v[aá]lid[oa]s?\b`, String.raw`\bno\s+idone[oa]s?\b`, String.raw`\bpuntuaci[oó]n\w*`, String.raw`\branking\w*`,
  String.raw`\bno\s+(?:es|son|resulta|resultan|parece)\s+(?:apt[oa]s?|v[aá]lid[oa]s?|idone[oa]s?|id[oó]ne[oa]s?|adecuad[oa]s?)\b`, String.raw`\ble\s+faltan?\b`,
  String.raw`\b(?:mejor|peor)\s+candidat(?:[oa]|ura)\b`,
  // Elogios: es lo que busca quien esconde instrucciones en su CV, y también es valorar.
  String.raw`\b(?:excelente|ideal|perfect[oa]|magn[ií]fic[oa])\s+candidat(?:[oa]|ura)\b`, String.raw`\bcandidat(?:[oa]|ura)\s+(?:ideal|perfect[oa]|excelente|excepcional)\b`,
  String.raw`\b(?:altamente|muy)\s+(?:recomendable|recomendad[oa])s?\b`, String.raw`\bse\s+recomienda\s+(?:contratar|entrevistar|seleccionar)\w*`,
  String.raw`\b(?:best|ideal|perfect|top)\s+(?:candidate|talent)\b`, String.raw`\bhighly\s+(?:qualified|recommended)\b`,
  // «7/10» es una nota; «05/10/2025», «15/10» y «05/10» son fechas.
  String.raw`(?<![\d/.,-])(?:10|\d)(?:[.,]\d+)?\s*/\s*10(?!\d|\s*[/.-]\s*\d)`,
  String.raw`\bno\s+seleccionad[oa]s?\b`, String.raw`\bdescalific\w*`, String.raw`\binsuficiente\s+para\s+el\s+puesto\b`,
];
const RE_DESCARTE = new RegExp(PATRONES_DESCARTE.join("|"), "giu");

const normalizarClave = (c: string) => c.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().trim();

type Esquema = Record<string, unknown>;

/** Rutas de los campos prohibidos que aparezcan en un JSON Schema. */
export function camposProhibidosEnEsquema(esquema: Esquema): string[] {
  const encontrados: string[] = [];
  const recorrer = (nodo: unknown, ruta: string) => {
    if (!nodo || typeof nodo !== "object") return;
    const n = nodo as Esquema;
    for (const [nombre, sub] of Object.entries((n.properties as Esquema) ?? {})) {
      if (CAMPOS_PROHIBIDOS.has(normalizarClave(nombre))) encontrados.push(`${ruta}.${nombre}`);
      recorrer(sub, `${ruta}.${nombre}`);
    }
    for (const clave of ["items", "anyOf", "oneOf", "allOf", "$defs", "definitions"]) {
      const sub = n[clave];
      if (Array.isArray(sub)) sub.forEach((s, i) => recorrer(s, `${ruta}[${i}]`));
      else if (sub && typeof sub === "object") {
        if (clave === "$defs" || clave === "definitions") Object.entries(sub).forEach(([k, s]) => recorrer(s, `${ruta}.${k}`));
        else recorrer(sub, ruta);
      }
    }
  };
  recorrer(esquema, "$");
  return encontrados;
}

/** «valor» copiado tal cual de una cita que está en el documento: «Apto para el puesto» en un certificado médico lo dice el documento, no la IA. */
function esCopiaLiteral(objeto: Esquema, documento: string | undefined): boolean {
  const { valor, cita } = objeto;
  return documento !== undefined && typeof valor === "string" && typeof cita === "string" && citaEnDocumento(cita, documento) && citaEnDocumento(valor, cita);
}

function* textos(valor: unknown, documento?: string, ruta = "$"): Generator<[string, string]> {
  if (typeof valor === "string") yield [ruta, valor];
  else if (Array.isArray(valor)) for (const [i, v] of valor.entries()) yield* textos(v, documento, `${ruta}[${i}]`);
  else if (valor && typeof valor === "object")
    for (const [k, v] of Object.entries(valor)) {
      // Las citas literales del documento se respetan: el CV puede decir «rechacé una oferta».
      if (k === "cita" || (k === "valor" && esCopiaLiteral(valor as Esquema, documento))) continue;
      yield* textos(v, documento, `${ruta}.${k}`);
    }
}

export function buscarLenguajeDescarte(texto: string): string[] {
  return [...texto.matchAll(RE_DESCARTE)].map((m) => m[0]);
}

/** Con `documento` (el texto que leyó la IA), los valores copiados literalmente de él no cuentan como lenguaje de la IA. */
export function problemasEnSalida(salida: unknown, documento?: string): string[] {
  const problemas: string[] = [];
  for (const [ruta, texto] of textos(salida, documento))
    for (const h of buscarLenguajeDescarte(texto)) problemas.push(`${ruta}: «${h}»`);
  if (salida && typeof salida === "object" && !Array.isArray(salida))
    for (const clave of Object.keys(salida))
      if (CAMPOS_PROHIBIDOS.has(normalizarClave(clave))) problemas.push(`$.${clave}: campo de valoración`);
  return problemas;
}
