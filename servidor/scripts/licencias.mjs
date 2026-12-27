// Avisos de licencia de lo que va dentro del paquete. MIT, BSD e ISC obligan a conservar el copyright y el
// permiso; Apache-2.0, a entregar una copia de la licencia. esbuild y Vite quitan esos comentarios al compilar.
import { existsSync, readdirSync, readFileSync, realpathSync } from "node:fs";
import { dirname, join } from "node:path";

const leerJson = (ruta) => JSON.parse(readFileSync(ruta, "utf8"));

/** Carpeta del paquete npm al que pertenece un fichero, o null si es código propio. */
function carpetaDePaquete(fichero) {
  if (!fichero.includes("node_modules")) return null;
  for (let d = dirname(fichero); d !== dirname(d); d = dirname(d)) {
    const manifiesto = join(d, "package.json");
    // Algunos paquetes llevan package.json internos sin nombre (solo «type»): se sigue subiendo.
    if (existsSync(manifiesto) && leerJson(manifiesto).name && leerJson(manifiesto).version) return d;
  }
  return null;
}

/** Paquetes npm de los que salen estos ficheros (los que esbuild ha metido de verdad en el paquete). */
export const paquetesDeFicheros = (ficheros) => new Set(ficheros.map((f) => carpetaDePaquete(realpathSync(f))).filter(Boolean));

/** Los paquetes indicados y todo lo que necesitan para funcionar. */
export function paquetesConDependencias(desde, nombres) {
  const vistos = new Set();
  const visitar = (origen, nombre) => {
    for (let d = origen; ; d = dirname(d)) {
      const candidata = join(d, "node_modules", nombre);
      if (existsSync(candidata)) {
        const real = realpathSync(candidata);
        if (vistos.has(real)) return;
        vistos.add(real);
        for (const dep of Object.keys(leerJson(join(real, "package.json")).dependencies ?? {})) visitar(real, dep);
        return;
      }
      if (d === dirname(d)) throw new Error(`No se encuentra el paquete ${nombre} desde ${origen}`);
    }
  };
  for (const n of nombres) visitar(desde, n);
  return vistos;
}

const licenciaDe = (p) => (typeof p.license === "string" ? p.license : p.license?.type ?? p.licenses?.map((l) => l.type).join(" o ") ?? "ver texto");
const autorDe = (p) => (typeof p.author === "string" ? p.author : p.author?.name ?? "");

// Paquetes que declaran la licencia pero no incluyen su texto: se añade el texto estándar con su autoría.
const TEXTOS = {
  MIT: (autor) => `Copyright (c) ${autor}\n\nPermission is hereby granted, free of charge, to any person obtaining a copy of this software and associated documentation files (the "Software"), to deal in the Software without restriction, including without limitation the rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the Software, and to permit persons to whom the Software is furnished to do so, subject to the following conditions:\n\nThe above copyright notice and this permission notice shall be included in all copies or substantial portions of the Software.\n\nTHE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.`,
  BSD: (autor) => `Copyright (c) ${autor}\nAll rights reserved.\n\nRedistribution and use in source and binary forms, with or without modification, are permitted provided that the following conditions are met:\n\n1. Redistributions of source code must retain the above copyright notice, this list of conditions and the following disclaimer.\n2. Redistributions in binary form must reproduce the above copyright notice, this list of conditions and the following disclaimer in the documentation and/or other materials provided with the distribution.\n\nTHIS SOFTWARE IS PROVIDED BY THE COPYRIGHT HOLDERS AND CONTRIBUTORS "AS IS" AND ANY EXPRESS OR IMPLIED WARRANTIES, INCLUDING, BUT NOT LIMITED TO, THE IMPLIED WARRANTIES OF MERCHANTABILITY AND FITNESS FOR A PARTICULAR PURPOSE ARE DISCLAIMED. IN NO EVENT SHALL THE COPYRIGHT HOLDER OR CONTRIBUTORS BE LIABLE FOR ANY DIRECT, INDIRECT, INCIDENTAL, SPECIAL, EXEMPLARY, OR CONSEQUENTIAL DAMAGES (INCLUDING, BUT NOT LIMITED TO, PROCUREMENT OF SUBSTITUTE GOODS OR SERVICES; LOSS OF USE, DATA, OR PROFITS; OR BUSINESS INTERRUPTION) HOWEVER CAUSED AND ON ANY THEORY OF LIABILITY, WHETHER IN CONTRACT, STRICT LIABILITY, OR TORT (INCLUDING NEGLIGENCE OR OTHERWISE) ARISING IN ANY WAY OUT OF THE USE OF THIS SOFTWARE, EVEN IF ADVISED OF THE POSSIBILITY OF SUCH DAMAGE.`,
};

function aviso(carpeta) {
  const p = leerJson(join(carpeta, "package.json"));
  const licencia = licenciaDe(p);
  const ficheros = readdirSync(carpeta).filter((f) => /^(licen[cs]e|copying|notice)/i.test(f)).sort();
  const rutas = ficheros.map((f) => join(carpeta, f));
  // unpdf lleva dentro PDF.js y sus descodificadores, con sus propias licencias.
  const incluidas = join(carpeta, "dist/licenses");
  if (existsSync(incluidas)) rutas.push(...readdirSync(incluidas).sort().map((f) => join(incluidas, f)));
  let texto = rutas.map((f) => readFileSync(f, "utf8").trim()).join("\n\n");
  if (!texto) {
    const plantilla = licencia.startsWith("BSD") ? TEXTOS.BSD : licencia.includes("MIT") ? TEXTOS.MIT : null;
    if (!plantilla) throw new Error(`${p.name}@${p.version} no incluye el texto de su licencia (${licencia}): añádelo a mano en licencias.mjs`);
    texto = plantilla(autorDe(p) || `las personas autoras de ${p.name}`);
  }
  // jszip se ofrece como «MIT o GPL»: se usa con la MIT.
  const eleccion = /\bor\b/i.test(licencia) && licencia.includes("MIT") ? `${licencia} (se usa con la licencia MIT)` : licencia;
  return { clave: `${p.name}@${p.version}`, texto: `${p.name} ${p.version}\nLicencia: ${eleccion}\n\n${texto}` };
}

/** Texto con los avisos de todos los paquetes, en orden alfabético y sin repetir. */
export function avisosDeLicencia(carpetas) {
  const avisos = new Map([...carpetas].map(aviso).map((a) => [a.clave, a.texto]));
  const separador = `\n\n${"=".repeat(80)}\n\n`;
  return ["Kaizen RRHH incluye este software de terceros, cada uno con su licencia.", ...[...avisos.keys()].sort().map((k) => avisos.get(k))].join(separador) + "\n";
}
