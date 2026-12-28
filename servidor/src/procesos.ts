/** Procesos (un lote de documentos con una receta), guardados como JSON en la carpeta de trabajo. */
import { randomUUID } from "node:crypto";
import { mkdir, readFile, readdir, rename, rm, writeFile } from "node:fs/promises";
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
    try {
      await writeFile(tmp, JSON.stringify(proceso), { encoding: "utf8", mode: 0o600 });
      await rename(tmp, this.ruta(proceso.id));
    } catch (e) {
      await rm(tmp, { force: true }); // lleva datos personales: no se deja a medias (disco lleno, permisos…)
      throw e;
    }
  }

  /** Un resumen de cada proceso, del más reciente al más antiguo. De uno en uno: cada fichero lleva dentro todos sus documentos. */
  async listar<T>(resumir: (p: Proceso) => T): Promise<T[]> {
    let ficheros: string[] = [];
    try {
      ficheros = (await readdir(this.carpeta)).filter((f) => f.endsWith(".json"));
    } catch {
      return [];
    }
    const procesos: { creado: string; resumen: T }[] = [];
    for (const f of ficheros)
      try {
        const p = await this.leer(f.replace(/\.json$/, ""));
        procesos.push({ creado: p.creado, resumen: resumir(p) });
      } catch {
        /* un fichero dañado no puede impedir ver los demás */
      }
    return procesos.sort((a, b) => b.creado.localeCompare(a.creado)).map((p) => p.resumen);
  }
}

/** Serializa las modificaciones de un mismo proceso dentro de este servidor. */
export class Cerrojo {
  private colas = new Map<string, Promise<unknown>>();
  async con<T>(id: string, f: () => Promise<T>): Promise<T> {
    const anterior = this.colas.get(id) ?? Promise.resolve();
    const actual = anterior.then(f, f);
    const cola = actual.catch(() => undefined).then(() => {
      if (this.colas.get(id) === cola) this.colas.delete(id); // nadie más espera: no se acumulan
    });
    this.colas.set(id, cola);
    return actual;
  }
}
