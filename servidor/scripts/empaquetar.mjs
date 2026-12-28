// Construye el paquete MCPB del servidor local y lo deja dentro del plugin:
//   plugin/servidor/kaizen-rrhh.mcpb
// Incluye el servidor (un solo fichero), las recetas, las tablas de normativa y el informe compilado.
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { chmodSync, cpSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";
import { avisosDeLicencia, paquetesConDependencias, paquetesDeFicheros } from "./licencias.mjs";

const aqui = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const repo = resolve(aqui, "..");
const paquete = resolve(aqui, "dist/mcpb");
const destino = resolve(repo, "plugin/servidor/kaizen-rrhh.mcpb");

const interfaces = {
  "informe.html": resolve(repo, "web/informe/dist/index.html"),
};
for (const [nombre, ruta] of Object.entries(interfaces))
  if (!existsSync(ruta)) {
    console.error(`Falta ${nombre}. Compila antes el informe: pnpm --dir web/informe build`);
    process.exit(1);
  }

rmSync(paquete, { recursive: true, force: true });
mkdirSync(resolve(paquete, "server"), { recursive: true });

const { metafile } = await build({
  metafile: true,
  absWorkingDir: aqui,
  entryPoints: [resolve(aqui, "src/index.ts")],
  outfile: resolve(paquete, "server/index.mjs"),
  bundle: true,
  platform: "node",
  format: "esm",
  target: "node20",
  legalComments: "none", // los avisos van completos en THIRD_PARTY_LICENSES.txt
  // Algunas dependencias (mammoth) usan require: se lo damos dentro del módulo ESM.
  banner: { js: 'import { createRequire as __cr } from "node:module"; const require = __cr(import.meta.url);' },
});

cpSync(resolve(repo, "recetas"), resolve(paquete, "recetas"), { recursive: true });
cpSync(resolve(repo, "datos/normativa"), resolve(paquete, "normativa"), { recursive: true });
mkdirSync(resolve(paquete, "ui"), { recursive: true });

// Licencias de terceros: en el paquete y dentro del informe, que se comparte como fichero suelto.
const web = resolve(repo, "web/informe");
const deInforme = paquetesConDependencias(web, [...Object.keys(JSON.parse(readFileSync(resolve(web, "package.json"), "utf8")).dependencies), "tailwindcss"]);
const deServidor = paquetesDeFicheros(Object.keys(metafile.inputs).filter((f) => !f.includes(":")).map((f) => resolve(aqui, f)));
writeFileSync(resolve(paquete, "THIRD_PARTY_LICENSES.txt"), avisosDeLicencia([...deServidor, ...deInforme]));
const licenciasInforme = avisosDeLicencia(deInforme).replace(/</g, "&lt;").replace(/-->/g, "-- >");
for (const [nombre, ruta] of Object.entries(interfaces)) {
  const html = readFileSync(ruta, "utf8");
  if (!html.includes("</body>")) throw new Error(`${nombre} no tiene </body>: no se pueden añadir las licencias`);
  const corte = html.lastIndexOf("</body>");
  const conLicencias = `${html.slice(0, corte)}<script type="text/plain" id="licencias">\n${licenciasInforme}</script>\n${html.slice(corte)}`;
  writeFileSync(resolve(paquete, "ui", nombre), conPolitica(conLicencias, nombre));
}
for (const f of ["LICENSE", "NOTICE"]) cpSync(resolve(repo, f), resolve(paquete, f));

/**
 * Política de seguridad del informe: el navegador solo ejecuta el código de la aplicación (por su huella) y bloquea
 * cualquier petición. Aunque un documento consiguiera colar HTML, no podría ejecutar nada ni enviar datos fuera.
 */
function conPolitica(html, nombre) {
  const codigo = [...html.matchAll(/<script type="module"[^>]*>([\s\S]*?)<\/script>/g)];
  if (codigo.length !== 1 || !html.includes("<head>")) throw new Error(`${nombre}: se esperaba un solo <script type="module"> y un <head>`);
  const huella = createHash("sha256").update(codigo[0][1]).digest("base64");
  const politica = `default-src 'none'; script-src 'sha256-${huella}'; style-src 'unsafe-inline'; img-src data:; font-src data:; base-uri 'none'; form-action 'none'`;
  return html.replace("<head>", () => `<head>\n    <meta http-equiv="Content-Security-Policy" content="${politica}" />`);
}

const version = JSON.parse(readFileSync(resolve(aqui, "package.json"), "utf8")).version;
const manifiesto = JSON.parse(readFileSync(resolve(aqui, "manifest.json"), "utf8"));
writeFileSync(resolve(paquete, "manifest.json"), JSON.stringify({ ...manifiesto, version }, null, 2));

// Permisos iguales en cualquier sistema: según dónde se compile, las copias quedaban sin permiso de lectura.
for (const e of readdirSync(paquete, { recursive: true, withFileTypes: true })) chmodSync(resolve(e.parentPath, e.name), e.isDirectory() ? 0o755 : 0o644);

mkdirSync(dirname(destino), { recursive: true });
const windows = process.platform === "win32"; // allí el ejecutable es mcpb.cmd, que necesita shell
execFileSync(windows ? "mcpb.cmd" : resolve(aqui, "node_modules/.bin/mcpb"), ["pack", paquete, destino].map((a) => (windows ? `"${a}"` : a)), {
  stdio: "inherit", shell: windows,
  env: { ...process.env, PATH: `${resolve(aqui, "node_modules/.bin")}${windows ? ";" : ":"}${process.env.PATH}` },
});
console.log(`Paquete listo: ${destino}`);
