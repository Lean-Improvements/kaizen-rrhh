import { copyFileSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, utimesSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import type { Config } from "../src/config";
import { Servicio } from "../src/servicio";

export const REPO = fileURLToPath(new URL("../..", import.meta.url));
export const SINTETICOS = join(REPO, "datos/sinteticos");
export const EJEMPLO = JSON.parse(readFileSync(join(SINTETICOS, "resultados/enfocar-cv.json"), "utf8")) as {
  llegadas: Record<string, string>;
  salidas: Record<string, Record<string, unknown>>;
};
export const OFERTA = readFileSync(join(SINTETICOS, "ofertas/backend-python.md"), "utf8");
export const PARAMETROS = { puesto: "Desarrollador/a backend Python", oferta: OFERTA };

/** Carpeta de trabajo temporal con los 5 CV sintéticos copiados con nombres invertidos y fechas de llegada crecientes. */
export function entorno(): { servicio: Servicio; cfg: Config } {
  const trabajo = mkdtempSync(join(tmpdir(), "kaizen-rrhh-"));
  const cfg: Config = {
    recetas: join(REPO, "recetas"), normativa: join(REPO, "datos/normativa"), ui: join(trabajo, "ui"), trabajo,
    entrada: join(trabajo, "entrada"), informes: join(trabajo, "informes"), procesos: join(trabajo, ".procesos"),
  };
  const carpeta = join(cfg.entrada, "oferta-031");
  mkdirSync(carpeta, { recursive: true });
  readdirSync(join(SINTETICOS, "cvs")).sort().forEach((f, i) => {
    const destino = join(carpeta, `${9 - i}-${f}`);
    copyFileSync(join(SINTETICOS, "cvs", f), destino);
    const t = 1_700_000_000 + i * 3600;
    utimesSync(destino, t, t);
  });
  mkdirSync(cfg.ui, { recursive: true });
  return { servicio: new Servicio(cfg), cfg };
}

/** Identificador del documento n.º `n` (en orden de llegada). Lleva una parte aleatoria: no se puede escribir a mano. */
export const idDoc = async (servicio: Servicio, proceso: string, n: number): Promise<string> => (await servicio.datosInforme(proceso)).elementos[n - 1].id;

/** Fichero original (cv-0N.txt) a partir del nombre copiado (9-cv-01.txt). */
export const original = (fichero: string) => fichero.replace(/^\d+-/, "");
