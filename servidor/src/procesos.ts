/** Procesos (un lote de documentos con una receta), guardados como JSON en la carpeta de trabajo. */
import { randomUUID } from "node:crypto";
import { mkdir, readFile, readdir, rename, writeFile } from "node:fs/promises";
import { join } from "node:path";
import type { RevisionCotizacion } from "./revision-cotizacion";

export type EstadoDocumento = "pendiente" | "hecho" | "revision" | "error";

export interface Elemento {
  id: string;
  fichero: string;
  llegada: string;
  texto: string; // original: nunca sale del ordenador salvo en el informe local
  texto_anonimizado: string; // lo único que lee Claude
  mapa: Record<string, string>;
  estado: EstadoDocumento;
  intentos: number;
  resultado: Record<string, unknown> | null;
  motivo: string;
  alertas?: string[]; // posibles instrucciones ocultas (procesos antiguos no lo tienen)
  cotizacion?: RevisionCotizacion; // solo receta revisar-cotizacion: cálculo del código frente a la nómina
}

export interface Proceso {
  id: string;
  receta: string;
  receta_version: string;
  parametros: Record<string, string>;
  carpeta: string;
  modo: "prueba" | "completo";
  responsable: string;
  creado: string;
  avisos: string[];
  elementos: Elemento[];
  eventos: { cuando: string; tipo: string; detalle?: string }[];
}

export class Almacen {
  constructor(private readonly carpeta: string) {}

  private ruta(id: string) {
    if (!/^[\w-]+$/.test(id)) throw new Error("Identificador de proceso no válido");
    return join(this.carpeta, `${id}.json`);
  }

  async crear(datos: Omit<Proceso, "id" | "creado" | "eventos">): Promise<Proceso> {
    const proceso: Proceso = { ...datos, id: randomUUID(), creado: new Date().toISOString(), eventos: [] };
    proceso.eventos.push({ cuando: proceso.creado, tipo: "creado", detalle: `${proceso.modo}, ${proceso.elementos.length} documentos, por ${proceso.responsable}` });
    await this.guardar(proceso);
    return proceso;
  }

  async leer(id: string): Promise<Proceso> {
    try {
      return JSON.parse(await readFile(this.ruta(id), "utf8")) as Proceso;
    } catch {
      throw new Error(`No existe el proceso ${id}`);
    }
  }

  /** Escritura atómica: varios subagentes guardan resultados a la vez. */
  async guardar(proceso: Proceso): Promise<void> {
    await mkdir(this.carpeta, { recursive: true, mode: 0o700 });
    const tmp = `${this.ruta(proceso.id)}.${randomUUID()}.tmp`;
    await writeFile(tmp, JSON.stringify(proceso), { encoding: "utf8", mode: 0o600 });
    await rename(tmp, this.ruta(proceso.id));
  }

  async listar(): Promise<Proceso[]> {
    let ficheros: string[] = [];
    try {
      ficheros = (await readdir(this.carpeta)).filter((f) => f.endsWith(".json"));
    } catch {
      return [];
    }
    const procesos = await Promise.all(ficheros.map((f) => this.leer(f.replace(/\.json$/, ""))));
    return procesos.sort((a, b) => b.creado.localeCompare(a.creado));
  }
}

/** Serializa las modificaciones de un mismo proceso dentro de este servidor. */
export class Cerrojo {
  private colas = new Map<string, Promise<unknown>>();
  async con<T>(id: string, f: () => Promise<T>): Promise<T> {
    const anterior = this.colas.get(id) ?? Promise.resolve();
    const actual = anterior.then(f, f);
    this.colas.set(id, actual.catch(() => undefined));
    return actual;
  }
}
