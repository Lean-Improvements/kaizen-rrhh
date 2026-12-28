import { existsSync, realpathSync } from "node:fs";
import { lstat, readdir, readFile, stat } from "node:fs/promises";
import { extname, isAbsolute, join, relative, resolve, sep } from "node:path";
import { inflateRawSync } from "node:zlib";
import { analizarDocumento, limpiarTexto } from "./inyeccion";

export const EXTENSIONES = new Set([".txt", ".md", ".pdf", ".docx"]);

/** Un fichero «oferta.*» en la carpeta del proceso es la oferta, no un documento a revisar. */
export const esOferta = (nombre: string) => /^oferta\.(txt|md|pdf|docx)$/i.test(nombre);
const MIN_CARACTERES = 200;

// Límites: los documentos vienen de fuera y uno preparado no puede dejar el servidor sin memoria ni bloqueado.
// Quien los supera no desaparece: sale en el informe para lectura manual.
export const MAX_BYTES = 25 * 1024 * 1024;
const MAX_PAGINAS = 200;
const MAX_CARACTERES = 300_000;
const MAX_XML_WORD = 10 * 1024 * 1024; // lo que ocupa descomprimido el texto de un Word
const MAX_WORD = 100 * 1024 * 1024; // con sus imágenes
/** Motivo escrito por nosotros. El mensaje de cualquier otro error puede llevar texto del documento: no se enseña. */
class NoLegible extends Error {}
const DEMASIADO_GRANDE = `es demasiado grande (máximo ${MAX_BYTES / 1024 / 1024} MB)`;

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

/**
 * Un .docx es un ZIP: 300 KB pueden ocupar cientos de MB al abrirlo. Se descomprime con un tope antes de dárselo
 * a mammoth, sin fiarse de los tamaños que declara el propio fichero.
 */
export function comprobarWord(zip: Buffer): string {
  let documento = "";
  const noValido = () => new NoLegible("no es un Word válido");
  const fin = zip.lastIndexOf(Buffer.from([0x50, 0x4b, 0x05, 0x06]));
  if (fin < 0 || fin + 22 > zip.length) throw noValido();
  let total = 0, xml = 0, p = zip.readUInt32LE(fin + 16);
  for (let n = zip.readUInt16LE(fin + 10); n > 0; n--) {
    if (p + 46 > zip.length || zip.readUInt32LE(p) !== 0x02014b50) throw noValido();
    const metodo = zip.readUInt16LE(p + 10), comprimido = zip.readUInt32LE(p + 20), local = zip.readUInt32LE(p + 42);
    const nombre = zip.toString("utf8", p + 46, p + 46 + zip.readUInt16LE(p + 28));
    p += 46 + zip.readUInt16LE(p + 28) + zip.readUInt16LE(p + 30) + zip.readUInt16LE(p + 32);
    if (local + 30 > zip.length) throw noValido();
    const inicio = local + 30 + zip.readUInt16LE(local + 26) + zip.readUInt16LE(local + 28);
    const multimedia = /\.(?:png|jpe?g|gif|bmp|tiff?|emf|wmf|svg|odttf)$/i.test(nombre);
    const queda = Math.min(MAX_WORD - total, multimedia ? Infinity : MAX_XML_WORD - xml);
    let ocupa = comprimido;
    if (metodo === 8)
      try {
        const abierto = inflateRawSync(zip.subarray(inicio, inicio + comprimido), { maxOutputLength: Math.max(1, queda) });
        ocupa = abierto.length;
        if (nombre === "word/document.xml") documento = abierto.toString("utf8");
      } catch (e) {
        if ((e as NodeJS.ErrnoException).code !== "ERR_BUFFER_TOO_LARGE") throw noValido();
        ocupa = Infinity;
      }
    if (ocupa > queda) throw new NoLegible("ocupa demasiado al abrirlo");
    total += ocupa;
    if (!multimedia) xml += ocupa;
  }
  return documento;
}

/** Texto de un Word marcado como oculto o de 2 puntos o menos: no se ve al abrirlo, pero Claude lo lee. El blanco no cuenta: lo usan las plantillas. */
export function ocultoEnWord(xml: string): string {
  const oculto = xml.split(/<w:r[ >]/).slice(1).map((r) => r.split("</w:r>", 1)[0])
    .filter((r) => /<w:vanish(?:\s*\/>|\s+w:val="(?:1|true|on)")/.test(r) || /<w:sz w:val="[1-4]"/.test(r))
    .flatMap((r) => [...r.matchAll(/<w:t(?: [^>]{0,60})?>([^<]*)/g)].map((m) => m[1]));
  return oculto.join("").replace(/\s+/g, " ").trim();
}

/** Texto tal cual sale del fichero, sin limpiar. */
async function leerTextoBruto(ruta: string): Promise<string> {
  const texto = await extraerTexto(ruta);
  if (texto.length > MAX_CARACTERES) throw new NoLegible("tiene demasiado texto para leerlo de una vez");
  return texto;
}

async function extraerTexto(ruta: string): Promise<string> {
  const ext = extname(ruta).toLowerCase();
  if ((await stat(ruta)).size > MAX_BYTES) throw new NoLegible(DEMASIADO_GRANDE);
  if (ext === ".txt" || ext === ".md") return readFile(ruta, "utf8");
  if (ext === ".pdf") {
    const { extractText, getDocumentProxy } = await import("unpdf");
    const pdf = await getDocumentProxy(new Uint8Array(await readFile(ruta)));
    try {
      if (pdf.numPages > MAX_PAGINAS) throw new NoLegible(`tiene ${pdf.numPages} páginas (máximo ${MAX_PAGINAS})`);
      const { text } = await extractText(pdf, { mergePages: true });
      return Array.isArray(text) ? text.join("\n") : text;
    } finally {
      await pdf.loadingTask.destroy(); // si no, cada PDF leído se queda en memoria
    }
  }
  if (ext === ".docx") {
    const mammoth = await import("mammoth");
    const buffer = await readFile(ruta);
    comprobarWord(buffer);
    return (await mammoth.extractRawText({ buffer })).value;
  }
  throw new Error(`Formato no soportado: ${ruta}`);
}

/** Texto del fichero sin caracteres invisibles (anchura cero, etiquetas Unicode, controles). */
export async function leerTexto(ruta: string): Promise<string> {
  return limpiarTexto(await leerTextoBruto(ruta)).texto;
}

/** ¿`ruta` está dentro de `base`? La propia `base` no cuenta. */
const estaDentro = (base: string, ruta: string) => {
  const rel = relative(base, ruta);
  return rel !== "" && rel !== ".." && !rel.startsWith(`..${sep}`) && !isAbsolute(rel);
};

/** La carpeta tiene que estar dentro de la carpeta de entrada: ni ../, ni la propia entrada, ni un enlace que lleve fuera. */
export function resolverCarpeta(base: string, carpeta: string): string {
  const destino = resolve(base, carpeta);
  const enlazaFuera = () => existsSync(destino) && !estaDentro(realpathSync(base), realpathSync(destino));
  if (!carpeta.trim() || !estaDentro(resolve(base), destino) || enlazaFuera())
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
    if (DEL_SISTEMA.has(nombre.toLowerCase())) continue;
    if (nombre.startsWith(".")) {
      // Los ocultos son del sistema (.DS_Store, ._cv.pdf en macOS), salvo que parezcan un documento: entonces se avisa.
      if (!nombre.startsWith("._") && EXTENSIONES.has(extname(nombre).toLowerCase())) avisos.push(`${nombre}: es un fichero oculto y no se lee. Quítale el punto del principio si es un documento`);
      continue;
    }
    if (esOferta(nombre)) {
      avisos.push(`${nombre}: se toma como la oferta del puesto y no se lee como documento. Si te lo ha enviado una persona candidata, cámbiale el nombre`);
      continue;
    }
    const info = await lstat(join(carpeta, nombre)); // sin seguir enlaces: podrían apuntar fuera de la carpeta
    if (info.isDirectory()) avisos.push(`${nombre}: es una subcarpeta y no se lee. Pasa sus documentos a la carpeta del proceso`);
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
      noLeido(`no se pudo leer (${e instanceof NoLegible ? e.message : "el fichero está dañado o protegido"})`);
      continue;
    }
    if (extname(nombre).toLowerCase() === ".docx") {
      const oculto = limpiarTexto(ocultoEnWord(comprobarWord(await readFile(join(carpeta, nombre))))).texto;
      if (oculto.length >= 15) alertas.unshift(`Texto del Word que no se ve al abrirlo: «${oculto.length > 160 ? `${oculto.slice(0, 159)}…` : oculto}»`);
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
