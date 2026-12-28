import type { Datos } from "./tipos";

/**
 * Lee los datos que el servidor inyecta en <script id="datos">.
 * En desarrollo (pnpm dev) usa ejemplo.json: los datos de un informe (el JSON de <script id="datos">) guardados en web/informe.
 */
export function leerDatos(): Datos | null {
  const nodo = document.getElementById("datos");
  const texto = nodo?.textContent?.trim() ?? "";
  if (texto && !texto.startsWith("__KAIZEN_RRHH")) return JSON.parse(texto) as Datos;
  if (import.meta.env.DEV) {
    const ejemplos = import.meta.glob<Datos>("../ejemplo.json", { eager: true, import: "default" });
    return Object.values(ejemplos)[0] ?? null;
  }
  return null;
}
