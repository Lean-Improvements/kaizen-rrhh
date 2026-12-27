/** La documentación está en inglés y en español, y sus enlaces internos llevan a algún sitio. */
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { REPO } from "./ayuda";

const PAREJAS: [string, string][] = [
  ...["README", "CONTRIBUTING", "SECURITY", "CODE_OF_CONDUCT", "CHANGELOG"].map((n): [string, string] => [`${n}.md`, `${n}.es.md`]),
  ["PRINCIPLES.md", "PRINCIPIOS.md"],
  ...([["user-guide", "guia-usuario-rrhh"], ["architecture", "arquitectura"], ["create-a-recipe", "crear-una-receta"], ["privacy-gdpr", "privacidad-rgpd"], ["ai-act", "ai-act"], ["roadmap", "hoja-de-ruta"]] as const)
    .map(([en, es]): [string, string] => [`docs/en/${en}.md`, `docs/es/${es}.md`]),
];
const adr = (idioma: string) => readdirSync(join(REPO, `docs/${idioma}/adr`)).sort();
const leer = (f: string) => readFileSync(join(REPO, f), "utf8");
const sinCodigo = (t: string) => t.replace(/^```[\s\S]*?^```/gm, "");
const titulos = (t: string) => [...sinCodigo(t).matchAll(/^(#+) (.+)$/gm)];
// Como GitHub: minúsculas, sin puntuación y con guiones.
const ancla = (titulo: string) => titulo.toLowerCase().replace(/[^\p{L}\p{N}\s_-]/gu, "").trim().replace(/\s/g, "-");

describe("documentación", () => {
  it.each(PAREJAS)("%s y %s se enlazan y tienen los mismos apartados", (en, es) => {
    expect(leer(en)).toContain(es.split("/").pop());
    expect(leer(es)).toContain(en.split("/").pop());
    expect(titulos(leer(es)).map((m) => m[1])).toEqual(titulos(leer(en)).map((m) => m[1]));
  });

  it("cada decisión (ADR) está en los dos idiomas", () => {
    expect(adr("es").map((f) => f.slice(0, 4))).toEqual(adr("en").map((f) => f.slice(0, 4)));
  });

  const todos = [...PAREJAS.flat(), ...["en", "es"].flatMap((i) => adr(i).map((f) => `docs/${i}/adr/${f}`))];
  it.each(todos)("los enlaces internos de %s existen", (f) => {
    const rotos: string[] = [];
    for (const m of sinCodigo(leer(f)).matchAll(/\]\(([^)\s]+)\)|(?:href|src|srcset)="([^"]+)"/g)) {
      const enlace = (m[1] ?? m[2])!;
      if (/^(https?:|mailto:)/.test(enlace)) continue;
      const [ruta, seccion] = enlace.split("#");
      const destino = ruta ? resolve(REPO, dirname(f), ruta) : join(REPO, f);
      if (!existsSync(destino)) rotos.push(enlace);
      else if (seccion && !titulos(readFileSync(destino, "utf8")).some((t) => ancla(t[2]!) === seccion)) rotos.push(enlace);
    }
    expect(rotos).toEqual([]);
  });
});
