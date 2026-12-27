/**
 * Catálogo de recetas: actividades predefinidas y versionadas.
 * Una receta es una carpeta con `receta.yaml`, `prompt.md` y `schema.json`.
 */
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import Ajv2020 from "ajv/dist/2020.js";
import { parse } from "yaml";
import { camposProhibidosEnEsquema } from "./principios";

export const FICHEROS = ["receta.yaml", "prompt.md", "schema.json"];

export class RecetaInvalida extends Error {}

export interface Parametro {
  nombre: string;
  descripcion: string;
  obligatorio: boolean;
}

export interface Receta {
  nombre: string;
  version: string;
  titulo: string;
  resumen: string;
  descripcion: string;
  estado: string; // "borrador" hasta que un técnico la revise
  posicion: number; // para mostrar las recetas principales primero en el lanzador
  parametros: Parametro[];
  prompt: string;
  esquema: Record<string, unknown>;
  informe: Record<string, unknown>;
}

type Nodo = Record<string, unknown>;

/** Esquemas estrictos: additionalProperties=false y todas las propiedades en required. */
export function comprobarEsquemaEstricto(esquema: Nodo, ruta = "$"): string[] {
  const errores: string[] = [];
  if (esquema.type === "object") {
    const props = (esquema.properties as Nodo) ?? {};
    if (esquema.additionalProperties !== false) errores.push(`${ruta}: falta additionalProperties: false`);
    const requeridas = new Set((esquema.required as string[]) ?? []);
    if (requeridas.size !== Object.keys(props).length || !Object.keys(props).every((p) => requeridas.has(p)))
      errores.push(`${ruta}: required debe listar todas las propiedades`);
    for (const [n, s] of Object.entries(props)) errores.push(...comprobarEsquemaEstricto(s as Nodo, `${ruta}.${n}`));
  }
  if (esquema.type === "array" && esquema.items && typeof esquema.items === "object")
    errores.push(...comprobarEsquemaEstricto(esquema.items as Nodo, `${ruta}[]`));
  return errores;
}

export function cargarReceta(carpeta: string): Receta {
  const nombreCarpeta = carpeta.split(/[\\/]/).pop();
  const faltan = FICHEROS.filter((f) => !existsSync(join(carpeta, f)));
  if (faltan.length) throw new RecetaInvalida(`${nombreCarpeta}: faltan ${faltan.join(", ")}`);
  const meta = parse(readFileSync(join(carpeta, "receta.yaml"), "utf8")) as Nodo;
  const esquema = JSON.parse(readFileSync(join(carpeta, "schema.json"), "utf8")) as Nodo;
  try {
    new Ajv2020({ strict: false }).compile(esquema);
  } catch (e) {
    throw new RecetaInvalida(`${nombreCarpeta}: esquema JSON no válido (${e instanceof Error ? e.message : e})`);
  }
  const prohibidos = camposProhibidosEnEsquema(esquema);
  if (prohibidos.length) throw new RecetaInvalida(`${nombreCarpeta}: el esquema tiene campos de valoración: ${prohibidos.join(", ")}`);
  const estrictos = comprobarEsquemaEstricto(esquema);
  if (estrictos.length) throw new RecetaInvalida(`${nombreCarpeta}: esquema no estricto: ${estrictos.join("; ")}`);
  return {
    nombre: String(meta.nombre),
    version: String(meta.version),
    titulo: String(meta.titulo),
    resumen: String(meta.resumen ?? meta.titulo),
    descripcion: String(meta.descripcion ?? "").trim(),
    estado: String(meta.estado ?? "publicada"),
    posicion: Number(meta.posicion ?? 99),
    parametros: ((meta.parametros as Nodo[]) ?? []).map((p) => ({
      nombre: String(p.nombre),
      descripcion: String(p.descripcion),
      obligatorio: p.obligatorio !== false,
    })),
    prompt: readFileSync(join(carpeta, "prompt.md"), "utf8"),
    esquema,
    informe: (meta.informe as Nodo) ?? {},
  };
}

export function catalogo(raiz: string): Map<string, Receta> {
  const recetas = readdirSync(raiz, { withFileTypes: true })
    .filter((d) => d.isDirectory() && !d.name.startsWith(".") && !d.name.startsWith("_"))
    .map((d) => cargarReceta(join(raiz, d.name)))
    .sort((a, b) => a.posicion - b.posicion || a.titulo.localeCompare(b.titulo, "es"));
  return new Map(recetas.map((r) => [r.nombre, r]));
}

/** Sustituye {{ parametro }}; falla si falta alguno obligatorio. */
export function rellenar(plantilla: string, valores: Record<string, string>): string {
  return plantilla.replace(/\{\{\s*(\w+)\s*\}\}/g, (_, clave: string) => {
    if (!(clave in valores)) throw new Error(`Falta el parámetro «${clave}»`);
    return valores[clave];
  });
}

export function instrucciones(receta: Receta, valores: Record<string, string>): string {
  const faltan = receta.parametros.filter((p) => p.obligatorio && !valores[p.nombre]?.trim()).map((p) => p.nombre);
  if (faltan.length) throw new Error(`Faltan parámetros de la receta ${receta.nombre}: ${faltan.join(", ")}`);
  const completos = Object.fromEntries(receta.parametros.map((p) => [p.nombre, valores[p.nombre] ?? ""]));
  return rellenar(receta.prompt, completos);
}

export function resumenReceta(r: Receta) {
  return { nombre: r.nombre, version: r.version, titulo: r.titulo, resumen: r.resumen, descripcion: r.descripcion, estado: r.estado, parametros: r.parametros };
}
