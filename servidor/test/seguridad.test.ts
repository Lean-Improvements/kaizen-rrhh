/** Documentos y rutas hostiles: lo que llega de fuera no bloquea el servidor, no sale de su carpeta y no desaparece. */
import { chmodSync, mkdirSync, mkdtempSync, readdirSync, statSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { deflateRawSync } from "node:zlib";
import { describe, expect, it } from "vitest";
import { anonimizar, restaurar } from "../src/anonimizacion";
import { enLaNube } from "../src/config";
import { comprobarWord, leerCarpeta, resolverCarpeta } from "../src/entrada";
import { Almacen, Cerrojo } from "../src/procesos";
import { entorno, PARAMETROS } from "./ayuda";

const CV = "Experiencia en Python y SQL. ".repeat(20);
const enUnix = it.skipIf(process.platform === "win32");

/** ZIP mínimo con un solo fichero comprimido. `declarado` es el tamaño que dice tener. */
function zip(nombre: string, contenido: Buffer, declarado = contenido.length): Buffer {
  const datos = deflateRawSync(contenido), n = Buffer.from(nombre);
  const local = Buffer.alloc(30), central = Buffer.alloc(46), fin = Buffer.alloc(22);
  local.writeUInt32LE(0x04034b50, 0); local.writeUInt16LE(8, 8); local.writeUInt32LE(datos.length, 18); local.writeUInt32LE(declarado, 22); local.writeUInt16LE(n.length, 26);
  central.writeUInt32LE(0x02014b50, 0); central.writeUInt16LE(8, 10); central.writeUInt32LE(datos.length, 20); central.writeUInt32LE(declarado, 24); central.writeUInt16LE(n.length, 28);
  const inicioCentral = 30 + n.length + datos.length;
  fin.writeUInt32LE(0x06054b50, 0); fin.writeUInt16LE(1, 8); fin.writeUInt16LE(1, 10); fin.writeUInt32LE(46 + n.length, 12); fin.writeUInt32LE(inicioCentral, 16);
  return Buffer.concat([local, n, datos, central, n, fin]);
}

describe("documentos preparados para bloquear el servidor", () => {
  it("rechaza un Word que ocupa demasiado al abrirlo, aunque declare otro tamaño", () => {
    const bomba = Buffer.alloc(30 * 1024 * 1024, "A");
    expect(() => comprobarWord(zip("word/document.xml", bomba))).toThrow(/ocupa demasiado/);
    expect(() => comprobarWord(zip("word/document.xml", bomba, 10))).toThrow(/ocupa demasiado/);
    expect(() => comprobarWord(zip("word/document.xml", Buffer.from("<w/>")))).not.toThrow();
    expect(() => comprobarWord(Buffer.from("no es un zip"))).toThrow(/Word válido/);
  });

  it("miles de datos distintos se ocultan en un momento", () => {
    const texto = Array.from({ length: 30_000 }, (_, i) => `a${i}@b.co`).join(" ");
    const inicio = Date.now();
    const a = anonimizar(texto);
    expect(restaurar(a.texto, a.mapa)).toBe(texto);
    expect(Date.now() - inicio).toBeLessThan(2000);
  });

  it("lo que supera los límites sale en el informe para lectura manual y no impide leer lo demás", async () => {
    const { servicio, cfg } = entorno();
    const carpeta = join(cfg.entrada, "oferta-031");
    writeFileSync(join(carpeta, "largo.txt"), "a ".repeat(200_000));
    writeFileSync(join(carpeta, "datos.txt"), Array.from({ length: 2000 }, (_, i) => `a${i}@b.co`).join(" "));
    writeFileSync(join(carpeta, "bomba.docx"), zip("word/document.xml", Buffer.alloc(30 * 1024 * 1024, "A")));
    writeFileSync(join(carpeta, "enorme.txt"), Buffer.alloc(26 * 1024 * 1024, "a"));
    const p = await servicio.crearProceso({ receta: "enfocar-cv", carpeta: "oferta-031", parametros: PARAMETROS, responsable: "Ana", modo: "completo" });
    expect(p).toMatchObject({ total: 9, error: 4, pendientes: 5 });
  });
});

describe("rutas", () => {
  it("la propia carpeta de entrada no es la carpeta de un proceso", () => {
    for (const c of [".", "./", "a/..", "..", "../fuera", "/etc", " "]) expect(() => resolverCarpeta("/w/entrada", c), c).toThrow(/subcarpeta/);
    expect(resolverCarpeta("/w/entrada", "..proceso")).toMatch(/\.\.proceso$/);
  });

  enUnix("un enlace no saca el proceso de la carpeta de entrada", () => {
    const { cfg } = entorno();
    symlinkSync(tmpdir(), join(cfg.entrada, "enlace"));
    expect(() => resolverCarpeta(cfg.entrada, "enlace")).toThrow(/subcarpeta/);
  });

  enUnix("una oferta que es un enlace a otro tipo de fichero no se lee", async () => {
    const { servicio, cfg } = entorno();
    writeFileSync(join(cfg.trabajo, "clave.pem"), "secreto");
    symlinkSync(join(cfg.trabajo, "clave.pem"), join(cfg.trabajo, "oferta.txt"));
    await expect(servicio.leerOfertaDeFichero(join(cfg.trabajo, "oferta.txt"))).rejects.toThrow(/PDF, Word/);
    for (const red of ["\\\\s\\o.pdf", "//s/o.pdf", "/\\s\\o.pdf"]) await expect(servicio.leerOfertaDeFichero(red)).rejects.toThrow(/ruta de red/);
  });
});

describe("documentos añadidos", () => {
  it("un nombre oculto, engañoso o muy largo no hace desaparecer el documento", async () => {
    const { servicio, cfg } = entorno();
    const { carpeta } = await servicio.crearCarpeta("nombres");
    const origen = mkdtempSync(join(tmpdir(), "kaizen-origen-"));
    writeFileSync(join(origen, ".oculto.txt"), CV);
    await servicio.importarDocumentos(carpeta, [join(origen, ".oculto.txt")]);
    const base64 = Buffer.from(CV).toString("base64");
    await servicio.guardarDocumento(carpeta, ".cv.txt", base64);
    await servicio.guardarDocumento(carpeta, "cv\u202Efdp.txt", base64);
    const largo = await servicio.guardarDocumento(carpeta, `${"x".repeat(300)}.txt`, base64);
    expect(largo.fichero).toHaveLength(120);
    const { documentos } = await leerCarpeta(join(cfg.entrada, carpeta));
    expect(documentos.map((d) => d.fichero).sort()).toEqual(["cv.txt", "cvfdp.txt", "oculto.txt", largo.fichero].sort());
  });

  it("una subcarpeta o un documento oculto se avisan: nada desaparece en silencio", async () => {
    const { cfg } = entorno();
    const carpeta = join(cfg.entrada, "oferta-031");
    mkdirSync(join(carpeta, "mas-cv"));
    for (const f of [".cv.pdf", ".DS_Store", "._cv.pdf"]) writeFileSync(join(carpeta, f), CV);
    const { documentos, avisos } = await leerCarpeta(carpeta);
    expect(documentos).toHaveLength(5);
    expect(avisos.map((a) => a.split(":")[0]).sort()).toEqual([".cv.pdf", "mas-cv"]);
  });

  it("los avisos que recibe Claude no llevan el nombre de los ficheros; los del panel, sí", async () => {
    const { servicio, cfg } = entorno();
    const carpeta = join(cfg.entrada, "oferta-031");
    writeFileSync(join(carpeta, "CV María García.pdf"), "esto no es un PDF");
    writeFileSync(join(carpeta, "María García.txt"), "corto");
    mkdirSync(join(carpeta, "Carpeta de María García"));
    const avisos = async (nombres: boolean) => (await servicio.validarEntrada("enfocar-cv", "oferta-031", PARAMETROS, nombres)).avisos.join("\n");
    expect(await avisos(true)).toMatch(/María García/);
    expect(await avisos(false)).not.toMatch(/María|García/);
    expect(await avisos(false)).toMatch(/documento [67]: /);
  });

  enUnix("la copia solo la puede leer la persona usuaria, aunque el original lo leyera cualquiera", async () => {
    const { servicio, cfg } = entorno();
    const { carpeta, ruta } = await servicio.crearCarpeta("permisos");
    writeFileSync(join(cfg.trabajo, "cv.txt"), CV);
    chmodSync(join(cfg.trabajo, "cv.txt"), 0o644);
    await servicio.importarDocumentos(carpeta, [join(cfg.trabajo, "cv.txt")]);
    expect(statSync(join(ruta, "cv.txt")).mode & 0o777).toBe(0o600);
    expect(statSync(ruta).mode & 0o777).toBe(0o700);
  });

  it("avisa si la carpeta de trabajo está en la nube", () => {
    expect(enLaNube("C:\\Users\\ana\\OneDrive - Empresa\\Documentos\\kaizen-rrhh")).toBe(true);
    expect(enLaNube("/home/ana/Documentos/kaizen-rrhh")).toBe(false);
  });
});

describe("procesos guardados", () => {
  it("un fichero dañado no impide ver los demás procesos", async () => {
    const { servicio, cfg } = entorno();
    const p = await servicio.crearProceso({ receta: "enfocar-cv", carpeta: "oferta-031", parametros: PARAMETROS, responsable: "Ana", modo: "prueba" });
    writeFileSync(join(cfg.procesos, "roto.json"), "{");
    expect((await servicio.listarProcesos()).map((x) => x.proceso_id)).toEqual([p.proceso_id]);
  });

  it("si no se puede guardar, no queda una copia a medias con datos personales", async () => {
    const carpeta = mkdtempSync(join(tmpdir(), "kaizen-procesos-"));
    mkdirSync(join(carpeta, "p1.json")); // una carpeta con ese nombre: el cambio de nombre falla
    await expect(new Almacen(carpeta).guardar({ id: "p1" } as never)).rejects.toThrow();
    expect(readdirSync(carpeta)).toEqual(["p1.json"]);
  });

  it("el cerrojo respeta el orden, sigue tras un error y no acumula colas", async () => {
    const c = new Cerrojo(), orden: number[] = [];
    const r = await Promise.allSettled([1, 2, 3].map((n) => c.con("p", async () => {
      await new Promise((ok) => setTimeout(ok, 5 - n));
      orden.push(n);
      if (n === 1) throw new Error("fallo");
    })));
    await new Promise((ok) => setTimeout(ok, 5));
    expect(orden).toEqual([1, 2, 3]);
    expect(r.map((x) => x.status)).toEqual(["rejected", "fulfilled", "fulfilled"]);
    expect((c as unknown as { colas: Map<string, unknown> }).colas.size).toBe(0);
  });
});
