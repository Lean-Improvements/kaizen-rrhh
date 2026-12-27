import { lstat, readdir, readFile } from "node:fs/promises";
import { extname, join, relative, resolve } from "node:path";
import { analizarDocumento, limpiarTexto } from "./inyeccion";

export const EXTENSIONES = new Set([".txt", ".md", ".pdf", ".docx"]);

/** Un fichero «oferta.*» en la carpeta del proceso es la oferta, no un documento a revisar. */
export const esOferta = (nombre: string) => /^oferta\.(txt|md|pdf|docx)$/i.test(nombre);
const MIN_CARACTERES = 200;

export interface Documento {
  id: string;
  fichero: string;
  llegada: string; // ISO 8601; define el orden del informe
  texto: string; // ya limpio de caracteres invisibles
  alertas: string[]; // posibles instrucciones ocultas: se avisa, nunca se descarta
  error?: string; // no se ha podido leer: sale en el informe para lectura manual, nunca desaparece
}

/** Ficheros que crea el sistema operativo, no la persona. */
const DEL_SISTEMA = new Set(["thumbs.db", "desktop.ini"]);

/** Texto tal cual sale del fichero, sin limpiar. */
async function leerTextoBruto(ruta: string): Promise<string> {
  const ext = extname(ruta).toLowerCase();
  if (ext === ".txt" || ext === ".md") return readFile(ruta, "utf8");
  if (ext === ".pdf") {
    const { extractText, getDocumentProxy } = await import("unpdf");
    const pdf = await getDocumentProxy(new Uint8Array(await readFile(ruta)));
    const { text } = await extractText(pdf, { mergePages: true });
    return Array.isArray(text) ? text.join("\n") : text;
  }
  if (ext === ".docx") {
    const mammoth = await import("mammoth");
    return (await mammoth.extractRawText({ buffer: await readFile(ruta) })).value;
  }
  throw new Error(`Formato no soportado: ${ruta}`);
}

/** Texto del fichero sin caracteres invisibles (anchura cero, etiquetas Unicode, controles). */
export async function leerTexto(ruta: string): Promise<string> {
  return limpiarTexto(await leerTextoBruto(ruta)).texto;
}

/** La carpeta tiene que estar dentro de la carpeta de entrada (nada de ../). */
export function resolverCarpeta(base: string, carpeta: string): string {
  const destino = resolve(base, carpeta);
  const rel = relative(resolve(base), destino);
  if (!carpeta.trim() || rel.startsWith("..") || resolve(rel) === rel)
    throw new Error("La carpeta debe ser una subcarpeta de la carpeta de entrada de Kaizen RRHH");
  return destino;
}

/** Documentos en orden de llegada (fecha de modificación) y avisos para la persona usuaria. */
export async function leerCarpeta(carpeta: string): Promise<{ documentos: Documento[]; avisos: string[] }> {
  const avisos: string[] = [];
  let nombres: string[];
  try {
    nombres = await readdir(carpeta);
  } catch {
    throw new Error("No existe esa carpeta en la carpeta de entrada de Kaizen RRHH");
  }
  const ficheros = [];
  for (const nombre of nombres) {
    if (nombre.startsWith(".") || DEL_SISTEMA.has(nombre.toLowerCase())) continue;
    if (esOferta(nombre)) {
      avisos.push(`${nombre}: se toma como la oferta del puesto y no se lee como documento. Si te lo ha enviado una persona candidata, cámbiale el nombre`);
      continue;
    }
    const info = await lstat(join(carpeta, nombre)); // sin seguir enlaces: podrían apuntar fuera de la carpeta
    if (info.isFile() || info.isSymbolicLink()) ficheros.push({ nombre, mtime: info.mtime, enlace: info.isSymbolicLink() });
  }
  ficheros.sort((a, b) => a.mtime.getTime() - b.mtime.getTime() || a.nombre.localeCompare(b.nombre));

  const documentos: Documento[] = [];
  for (const { nombre, mtime, enlace } of ficheros) {
    const id = `doc-${String(documentos.length + 1).padStart(4, "0")}`;
    const noLeido = (error: string) => {
      avisos.push(`${nombre}: ${error}. Sale en el informe para lectura manual`);
      documentos.push({ id, fichero: nombre, llegada: mtime.toISOString(), texto: "", alertas: [], error });
    };
    if (enlace) {
      noLeido("es un enlace a otro fichero; copia aquí el documento");
      continue;
    }
    if (!EXTENSIONES.has(extname(nombre).toLowerCase())) {
      noLeido("formato no soportado (usa PDF, Word .docx, TXT o MD)");
      continue;
    }
    let texto: string, alertas: string[];
    try {
      ({ texto, alertas } = analizarDocumento(await leerTextoBruto(join(carpeta, nombre))));
    } catch (e) {
      noLeido(`no se pudo leer (${e instanceof Error ? e.message : e})`);
      continue;
    }
    if (texto.trim().length < MIN_CARACTERES) avisos.push(`${nombre}: casi no tiene texto (¿PDF escaneado?). Revísalo a mano`);
    if (alertas.length)
      avisos.push(`${nombre}: posible instrucción oculta dirigida a la IA. Se lee igualmente, como dato, y sale marcado en el informe para que lo revises`);
    documentos.push({ id, fichero: nombre, llegada: mtime.toISOString(), texto, alertas });
  }
  if (!documentos.some((d) => !d.error)) avisos.push("No hay documentos legibles en la carpeta");
  return { documentos, avisos };
}

/** Texto de la oferta guardada en la carpeta del proceso (oferta.md, oferta.pdf…), si la hay, con sus alertas. */
export async function leerOferta(carpeta: string): Promise<{ fichero: string; texto: string; alertas: string[] } | null> {
  let nombres: string[] = [];
  try {
    nombres = await readdir(carpeta);
  } catch {
    return null;
  }
  const fichero = nombres.sort().find(esOferta);
  if (!fichero || !(await lstat(join(carpeta, fichero))).isFile()) return null;
  const { texto, alertas } = analizarDocumento(await leerTextoBruto(join(carpeta, fichero)));
  return { fichero, texto: texto.trim(), alertas };
}
