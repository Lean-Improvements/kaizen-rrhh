/** Documentos de demo para «Analizar documentos» (datos/sinteticos/generar_documentos_demo.py). */
import { cpSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { entorno, SINTETICOS } from "./ayuda";

const PARAMS = { descripcion: "Documentos de personal de marzo (demo)" };
const PERSONALES = ["NURIA", "ALBERTO REY", "JAVIER MUR", "ELENA BURILLO", "LAURA GIMENO", "12345678Z", "23456789D", "45678901G", "56789012B", "34567890V", "50/10203040/11", "50/40506070/44"];

function conDocumentos() {
  const ent = entorno();
  cpSync(join(SINTETICOS, "procesos/documentos-varios"), join(ent.cfg.entrada, "documentos-varios"), { recursive: true, preserveTimestamps: true });
  return ent;
}

describe("documentos de demo", () => {
  it("Comprobar: 6 documentos, el escaneado avisa y ninguno salta como instrucción oculta", async () => {
    const { servicio } = conDocumentos();
    const v = await servicio.validarEntrada("analizar-documento", "documentos-varios", PARAMS);
    expect(v.documentos).toBe(6);
    expect(v.avisos.join(" ")).toMatch(/documento-escaneado\.pdf: casi no tiene texto/);
    expect(v.avisos.join(" ")).not.toMatch(/instrucción oculta/);
  });

  it("Claude no recibe nombres, DNI ni números de afiliación de ningún documento", async () => {
    const { servicio } = conDocumentos();
    const p = await servicio.crearProceso({ receta: "analizar-documento", carpeta: "documentos-varios", parametros: PARAMS, responsable: "Ana", modo: "completo" });
    const { documentos } = await servicio.pendientes(p.proceso_id, 10);
    expect(documentos).toHaveLength(6);
    const enviado = JSON.stringify(await Promise.all(documentos.map((d) => servicio.leerDocumento(p.proceso_id, d).then((x) => x.documento))));
    for (const dato of PERSONALES) expect(enviado).not.toContain(dato);
    expect(enviado).toContain("Fecha de la baja: 9 de marzo de 2026"); // lo que importa sigue ahí
  });
});
