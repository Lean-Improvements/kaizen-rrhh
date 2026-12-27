/** Principio 5: cada afirmación lleva una cita literal que se puede comprobar. */

const COMILLAS: Record<string, string> = { "“": '"', "”": '"', "«": '"', "»": '"', "‘": "'", "’": "'", "–": "-", "—": "-" };

const normalizar = (t: string) =>
  t.replace(/[“”«»‘’–—]/g, (c) => COMILLAS[c] ?? c).replace(/\s+/g, " ").trim().toLowerCase();

export function citaEnDocumento(cita: string, documento: string): boolean {
  const c = normalizar(cita).replace(/^[ .;,]+|[ .;,]+$/g, "");
  return c.length > 0 && normalizar(documento).includes(c);
}

/** Añade `cita_verificada` a cada objeto que tenga una `cita`. */
export function marcarCitas<T>(salida: T, documento: string): T {
  if (Array.isArray(salida)) return salida.map((v) => marcarCitas(v, documento)) as T;
  if (salida && typeof salida === "object") {
    const nuevo: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(salida)) nuevo[k] = marcarCitas(v, documento);
    const cita = (salida as Record<string, unknown>).cita;
    if (typeof cita === "string") nuevo.cita_verificada = citaEnDocumento(cita, documento);
    return nuevo as T;
  }
  return salida;
}

export function contarCitasNoVerificadas(salida: unknown): number {
  if (Array.isArray(salida)) return salida.reduce((n: number, v) => n + contarCitasNoVerificadas(v), 0);
  if (salida && typeof salida === "object") {
    const o = salida as Record<string, unknown>;
    return (o.cita_verificada === false ? 1 : 0) + Object.values(o).reduce((n: number, v) => n + contarCitasNoVerificadas(v), 0);
  }
  return 0;
}
