/**
 * Las nóminas de demo (datos/sinteticos/generar_nominas_demo.py) de punta a punta, sin IA:
 * se guardan los resultados de ejemplo como lo haría un lector y el código tiene que marcar
 * exactamente los errores puestos a propósito (esperado/revisar-cotizacion.json), y nada más.
 */
import { cpSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { RECETA_COTIZACION, type RevisionCotizacion } from "../src/revision-cotizacion";
import { entorno, SINTETICOS } from "./ayuda";

const leer = (ruta: string) => JSON.parse(readFileSync(join(SINTETICOS, ruta), "utf8"));
const RESULTADOS = leer("resultados/revisar-cotizacion.json").salidas as Record<string, unknown>;
const ESPERADO = leer("esperado/revisar-cotizacion.json").revisar as Record<string, { concepto: string; parte: string; nomina: number; calculado: number }[]>;
const PARAMS = { descripcion: "Nóminas de marzo de 2026 (demo)" };

async function procesoDeNominas() {
  const ent = entorno();
  cpSync(join(SINTETICOS, "procesos/nominas"), join(ent.cfg.entrada, "nominas"), { recursive: true, preserveTimestamps: true });
  const p = await ent.servicio.crearProceso({ receta: RECETA_COTIZACION, carpeta: "nominas", parametros: PARAMS, responsable: "Ana", modo: "completo" });
  const previos = await ent.servicio.datosInforme(p.proceso_id);
  const idDe = Object.fromEntries(previos.elementos.map((e) => [e.fichero, e.id]));
  return { ...ent, id: p.proceso_id, idDe };
}

describe("nóminas de demo", () => {
  it("Comprobar: 6 documentos, la escaneada avisa y ninguna salta como instrucción oculta", async () => {
    const { servicio, cfg } = entorno();
    cpSync(join(SINTETICOS, "procesos/nominas"), join(cfg.entrada, "nominas"), { recursive: true, preserveTimestamps: true });
    const v = await servicio.validarEntrada(RECETA_COTIZACION, "nominas", PARAMS);
    expect(v.documentos).toBe(6);
    expect(v.avisos.join(" ")).toMatch(/nomina-06-escaneada\.pdf: casi no tiene texto/);
    expect(v.avisos.join(" ")).not.toMatch(/instrucción oculta/);
    expect(v.ejemplo_texto_enviado).not.toMatch(/NURIA|12345678Z|50\/10203040\/11|ES00 0000/);
  });

  it("cada resultado de ejemplo se acepta y sus citas aparecen en el documento", async () => {
    const { servicio, id, idDe } = await procesoDeNominas();
    for (const [fichero, salida] of Object.entries(RESULTADOS)) {
      const r = await servicio.guardarResultado(id, idDe[fichero], salida);
      expect(r, fichero).toMatchObject({ aceptado: true, citas_no_verificadas: 0 });
    }
  });

  it("el código marca exactamente los errores puestos a propósito, con el importe correcto", async () => {
    const { servicio, id, idDe } = await procesoDeNominas();
    for (const [fichero, salida] of Object.entries(RESULTADOS)) await servicio.guardarResultado(id, idDe[fichero], salida);
    await servicio.marcarNoProcesable(id, idDe["nomina-06-escaneada.pdf"], "sin_texto");

    const { elementos } = await servicio.datosInforme(id);
    expect(elementos.map((e) => e.fichero)).toEqual(["nomina-01.txt", "nomina-02.docx", "nomina-03.pdf", "nomina-04.txt", "nomina-05.docx", "nomina-06-escaneada.pdf"]);
    for (const e of elementos.slice(0, 5)) {
      const c = e.cotizacion as RevisionCotizacion;
      expect(c.estado, e.fichero).toBe("calculado");
      expect(c.filas.filter((f) => f.estado === "no_calculable"), e.fichero).toEqual([]);
      const revisar = c.filas.filter((f) => f.estado === "revisar").map(({ concepto, parte, nomina, calculado }) => ({ concepto, parte, nomina, calculado }));
      expect(revisar, e.fichero).toEqual(ESPERADO[e.fichero]);
    }
    // La escaneada no desaparece: queda para lectura manual, sin cálculo.
    expect(elementos[5]).toMatchObject({ estado_proceso: "error", cotizacion: null });
  });

  it("la nómina con solidaridad cuadra por tramos y la de horas extra también", async () => {
    const { servicio, id, idDe } = await procesoDeNominas();
    for (const [fichero, salida] of Object.entries(RESULTADOS)) await servicio.guardarResultado(id, idDe[fichero], salida);
    const { elementos } = await servicio.datosInforme(id);
    const fila = (fichero: string, concepto: string, parte: string) =>
      (elementos.find((e) => e.fichero === fichero)!.cotizacion as RevisionCotizacion).filas.find((f) => f.concepto === concepto && f.parte === parte);
    expect(fila("nomina-03.pdf", "solidaridad", "trabajador")).toMatchObject({ estado: "cuadra", nomina: 2.21 });
    expect(fila("nomina-03.pdf", "solidaridad", "empresa")).toMatchObject({ estado: "cuadra", nomina: 11.02 });
    expect(fila("nomina-02.docx", "horas_extra_resto", "trabajador")).toMatchObject({ estado: "cuadra", nomina: 5.64 });
  });
});
