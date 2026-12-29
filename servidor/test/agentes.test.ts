/**
 * Arquitectura de agentes (docs/es/hoja-de-ruta.md): cada módulo tiene su orquestador y sus lectores,
 * y cada lector solo puede usar las tres herramientas del servidor (capa 1 de la defensa frente a
 * instrucciones ocultas). El cálculo de importes no es un agente: lo hace el servidor.
 */
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { REPO } from "./ayuda";

const AGENTES = join(REPO, "plugin/agents");
const HERRAMIENTAS = ["leer_documento", "guardar_resultado", "marcar_no_procesable"].map((h) => `mcp__plugin_kaizen-rrhh_kaizen-rrhh__${h}`);

const cabecera = (fichero: string) => {
  const texto = readFileSync(fichero, "utf8");
  const bloque = texto.match(/^---\n([\s\S]*?)\n---/)?.[1] ?? "";
  return Object.fromEntries(bloque.split("\n").map((l) => [l.slice(0, l.indexOf(":")).trim(), l.slice(l.indexOf(":") + 1).trim()]));
};

describe("agentes lectores", () => {
  const ficheros = readdirSync(AGENTES).filter((f) => f.endsWith(".md"));

  it("hay un lector por módulo: candidaturas y nóminas", () => {
    expect(ficheros.sort()).toEqual(["lector-nominas.md", "lector-rrhh.md"]);
  });

  for (const f of ficheros)
    it(`${f} solo tiene las tres herramientas del servidor`, () => {
      const tools = cabecera(join(AGENTES, f)).tools.split(",").map((t: string) => t.trim()).sort();
      expect(tools).toEqual([...HERRAMIENTAS].sort());
    });

  it("el lector de nóminas copia y no calcula", () => {
    const texto = readFileSync(join(AGENTES, "lector-nominas.md"), "utf8");
    expect(texto).toMatch(/Nunca calcules/);
  });
});

describe("orquestadores", () => {
  it("la skill cotizaciones reparte las nóminas a lector-nominas", () => {
    const texto = readFileSync(join(REPO, "plugin/skills/cotizaciones/SKILL.md"), "utf8");
    expect(cabecera(join(REPO, "plugin/skills/cotizaciones/SKILL.md")).name).toBe("cotizaciones");
    expect(texto).toMatch(/subagente `lector-nominas`/);
  });

  it("el panel pide la lectura de nóminas con la skill cotizaciones", () => {
    const panel = readFileSync(join(REPO, "plugin/hooks/register.tsx"), "utf8");
    expect(panel).toMatch(/'revisar-cotizacion': 'kaizen-rrhh:cotizaciones'/);
  });
});
