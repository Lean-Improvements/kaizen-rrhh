import { existsSync } from "node:fs";
import { homedir } from "node:os";
import { dirname, join } from "node:path";

/**
 * Rutas del servidor.
 * - Recursos (recetas e interfaces compiladas) van dentro del paquete MCPB, junto a server/index.js.
 * - La carpeta de trabajo de la persona de RRHH es visible y sencilla: Documentos/kaizen-rrhh,
 *   con `entrada/` (una subcarpeta por proceso) e `informes/`. Configurable al instalar el plugin.
 */
export interface Config {
  recetas: string;
  normativa: string; // tablas oficiales (cotización…) con su fuente
  ui: string;
  trabajo: string;
  entrada: string;
  informes: string;
  procesos: string;
}

function carpetaDocumentos(): string {
  const casa = homedir();
  const nombres = ["Documentos", "Documents", "Documenti", "Dokumente"];
  // Nunca se elige OneDrive: son datos personales y se subirían a la nube sin que nadie lo decida.
  // En Windows, si «Documentos» solo existe dentro de OneDrive, se usa la carpeta personal.
  return nombres.map((d) => join(casa, d)).find((c) => existsSync(c)) ?? casa;
}

const NUBE = /onedrive|dropbox|google ?drive|googledrive|icloud|mobile documents|nextcloud|pcloud/i;

/** ¿La carpeta parece sincronizada con la nube? Los documentos se subirían sin que nadie lo decida. */
export const enLaNube = (carpeta: string) => NUBE.test(carpeta);

export function config(): Config {
  const recursos = process.env.KAIZEN_RRHH_RECURSOS ?? join(dirname(process.argv[1] ?? process.cwd()), "..");
  const configurada = process.env.KAIZEN_RRHH_CARPETA?.trim();
  // Si el anfitrión no sustituye la variable del manifiesto, llega literal: se ignora.
  const trabajo = configurada && !configurada.includes("${") ? configurada : join(carpetaDocumentos(), "kaizen-rrhh");
  return {
    recetas: process.env.KAIZEN_RRHH_RECETAS ?? join(recursos, "recetas"),
    normativa: process.env.KAIZEN_RRHH_NORMATIVA ?? join(recursos, "normativa"),
    ui: process.env.KAIZEN_RRHH_UI ?? join(recursos, "ui"),
    trabajo,
    entrada: join(trabajo, "entrada"),
    informes: join(trabajo, "informes"),
    procesos: join(trabajo, ".procesos"),
  };
}
