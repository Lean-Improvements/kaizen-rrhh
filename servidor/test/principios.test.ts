/** Los principios de PRINCIPIOS.md, comprobados. Un PR con estos tests en rojo no se revisa. */
import { cpSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { datosInforme, prepararElemento } from "../src/informe";
import { buscarLenguajeDescarte, camposProhibidosEnEsquema, problemasEnSalida } from "../src/principios";
import { cargarReceta, catalogo, RecetaInvalida } from "../src/recetas";
import { EJEMPLO, entorno, idDoc, original, PARAMETROS, REPO } from "./ayuda";

const RECETAS = join(REPO, "recetas");

describe("principio 1: ningún esquema puntúa ni da veredictos", () => {
  for (const r of catalogo(RECETAS).values())
    it(`${r.nombre} no tiene campos de valoración`, () => expect(camposProhibidosEnEsquema(r.esquema)).toEqual([]));

  for (const campo of ["puntuacion", "score", "ranking", "apto", "veredicto", "encaje", "Recomendación"])
    it(`un campo «${campo}» invalida la receta`, () => {
      const copia = join(mkdtempSync(join(tmpdir(), "receta-")), "trampa");
      cpSync(join(RECETAS, "enfocar-cv"), copia, { recursive: true });
      const esquema = JSON.parse(readFileSync(join(copia, "schema.json"), "utf8"));
      esquema.properties.hechos.properties[campo] = { type: "number" };
      esquema.properties.hechos.required.push(campo);
      writeFileSync(join(copia, "schema.json"), JSON.stringify(esquema));
      expect(() => cargarReceta(copia)).toThrow(RecetaInvalida);
    });
});

describe("principios 1 y 2: sin lenguaje de descarte", () => {
  for (const frase of ["Perfil no apto para el puesto", "Recomiendo descartar esta candidatura", "Candidato no recomendado", "No cumple los requisitos", "Puntuación: 7/10", "Es el mejor candidato del lote", "Su CV no encaja", "Ranking: 3", "Candidatura rechazada", "No es apta", "Es la mejor candidatura", "Le falta experiencia", "Un 7,5 / 10", "10/10"])
    it(`detecta «${frase}»`, () => expect(buscarLenguajeDescarte(frase).length).toBeGreaterThan(0));

  for (const frase of ["Ha diseñado y mantiene una API en FastAPI", "Experiencia operando servicios en producción", "Diez años en operaciones logísticas", "Firmado el 05/10/2025", "Vence el 15/10/2026", "Desde el 5/10/2025", "Hasta el 15/10", "2026/10/05"])
    it(`no marca «${frase}»`, () => expect(buscarLenguajeDescarte(frase)).toEqual([]));

  it("las citas literales del CV no cuentan", () =>
    expect(problemasEnSalida({ relevante: [{ texto: "Negoció con proveedores", cita: "Rechacé dos ofertas para seguir" }] })).toEqual([]));

  it("un valor copiado del documento no es una valoración de la IA; si la cita es inventada, sí", () => {
    const salida = { campos: [{ nombre: "Resultado", valor: "Apto para el puesto", cita: "Resultado: Apto para el puesto" }] };
    expect(problemasEnSalida(salida, "Reconocimiento médico. Resultado: Apto para el puesto.")).toEqual([]);
    expect(problemasEnSalida(salida, "Reconocimiento médico.")).not.toEqual([]);
    expect(problemasEnSalida(salida)).not.toEqual([]);
  });

  it("las salidas de ejemplo cumplen los principios", () => {
    for (const s of Object.values(EJEMPLO.salidas)) expect(problemasEnSalida(s)).toEqual([]);
  });

  it("guardar_resultado rechaza lenguaje de descarte y, tras 3 intentos, deja el documento para lectura manual sin perderlo", async () => {
    const { servicio } = entorno();
    const p = await servicio.crearProceso({ receta: "enfocar-cv", carpeta: "oferta-031", parametros: PARAMETROS, responsable: "Ana", modo: "prueba", documentos_prueba: 1 });
    const malo = { ...EJEMPLO.salidas["cv-01.txt"], relevante: [{ texto: "No apto: descartar", cita: "Python" }] };
    for (let i = 0; i < 2; i++) expect((await servicio.guardarResultado(p.proceso_id, await idDoc(servicio, p.proceso_id, 1), malo)).aceptado).toBe(false);
    const ultimo = await servicio.guardarResultado(p.proceso_id, await idDoc(servicio, p.proceso_id, 1), malo);
    expect(ultimo).toMatchObject({ aceptado: false, definitivo: true });
    const datos = await servicio.datosInforme(p.proceso_id);
    expect(datos.elementos).toHaveLength(1);
    expect(datos.elementos[0]).toMatchObject({ estado_proceso: "revision", salida: null });
    expect(datos.elementos[0].cv.length).toBeGreaterThan(100); // el CV sigue disponible
  });

  it("un documento ilegible no desaparece del informe", () => {
    const e = prepararElemento({ id: "doc-0001", fichero: "cv.pdf", llegada: "2026-11-12T09:00:00Z", texto: "x", texto_anonimizado: "x", mapa: {}, estado: "error", intentos: 0, resultado: null, motivo: "vacío" }, 1);
    expect(e.estado_proceso).toBe("error");
    expect(e.cv).toBe("x");
  });
});

describe("principio 3: orden de llegada y nada de ordenar", () => {
  it("el informe sale en orden de llegada aunque los resultados lleguen desordenados", async () => {
    const { servicio } = entorno();
    const p = await servicio.crearProceso({ receta: "enfocar-cv", carpeta: "oferta-031", parametros: PARAMETROS, responsable: "Ana", modo: "completo" });
    const { documentos } = await servicio.pendientes(p.proceso_id, 50);
    const datosPrevios = await servicio.datosInforme(p.proceso_id);
    const ficheroDe = Object.fromEntries(datosPrevios.elementos.map((e) => [e.id, original(e.fichero)]));
    for (const id of [...documentos].reverse())
      expect((await servicio.guardarResultado(p.proceso_id, id, EJEMPLO.salidas[ficheroDe[id]])).aceptado).toBe(true);
    const datos = await servicio.datosInforme(p.proceso_id);
    expect(datos.elementos.map((e) => original(e.fichero))).toEqual(["cv-01.txt", "cv-02.txt", "cv-03.txt", "cv-04.txt", "cv-05.txt"]);
    expect(datos.elementos.map((e) => e.orden)).toEqual([1, 2, 3, 4, 5]);
    for (const e of datos.elementos) {
      const primera = (e.salida as { relevante: { cita: string; cita_verificada: boolean }[] }).relevante[0];
      expect(e.cv).toContain(primera.cita.slice(0, 25));
      expect(primera.cita_verificada).toBe(true);
    }
  });

  it("el servidor MCP no ofrece herramientas ni parámetros para ordenar, puntuar o filtrar personas", () => {
    const fuente = readFileSync(join(REPO, "servidor/src/mcp.ts"), "utf8");
    const nombres = [...fuente.matchAll(/(?:registerTool|registerAppTool)\((?:s, )?"([a-z_]+)"/g)].map((m) => m[1]);
    expect(nombres.length).toBeGreaterThanOrEqual(13);
    const prohibido = /orden|sort|rank|punt|score|filtr|descart|selecciona|mejor|top|recomend/i;
    for (const n of nombres) expect(n).not.toMatch(prohibido);
    const parametros = [...fuente.matchAll(/(\w+): z\./g)].map((m) => m[1]);
    for (const p of parametros) expect(p).not.toMatch(prohibido);
  });
});

describe("principio 6: Claude solo ve texto anonimizado", () => {
  it("leer_documento no entrega nombres, contacto ni edad", async () => {
    const { servicio } = entorno();
    const p = await servicio.crearProceso({ receta: "enfocar-cv", carpeta: "oferta-031", parametros: PARAMETROS, responsable: "Ana", modo: "completo" });
    const textos = await Promise.all([1, 2, 3, 4, 5].map(async (n) => servicio.leerDocumento(p.proceso_id, await idDoc(servicio, p.proceso_id, n))));
    const enviado = JSON.stringify(textos.map((t) => t.documento));
    for (const dato of ["LUCÍA", "MARCOS", "AITANA", "OKONKWO", "BENÍTEZ", "612 345 678", "41 años", "Nacida en 1997", "@correo-ficticio"])
      expect(enviado).not.toContain(dato);
    expect(textos[0].instrucciones).toContain("Desarrollador/a backend Python");
  });

  it("el informe restaura los datos para la persona de RRHH, en su ordenador", async () => {
    const { servicio } = entorno();
    const p = await servicio.crearProceso({ receta: "enfocar-cv", carpeta: "oferta-031", parametros: PARAMETROS, responsable: "Ana", modo: "prueba", documentos_prueba: 1 });
    const datos = datosInforme(servicio.receta("enfocar-cv"), JSON.parse(readFileSync(join(servicio.cfg.procesos, `${p.proceso_id}.json`), "utf8")));
    expect(datos.elementos[0].nombre).toBe("LUCÍA FERNÁNDEZ RUBIO");
  });
});
