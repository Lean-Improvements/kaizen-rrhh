/**
 * Seudonimización antes de que Claude lea nada (principio 6).
 *
 * Sustituye por marcadores los datos que identifican a la persona o que no deben influir en la
 * lectura: nombre, contacto, documentos de identidad, número de afiliación a la Seguridad Social, IBAN,
 * fecha de nacimiento, edad, dirección y enlaces.
 * El mapa marcador → valor original no sale del ordenador: solo se usa para el informe local.
 * Es una red de seguridad basada en patrones, no una garantía: revisa siempre la prueba.
 *
 * Todos los cuantificadores están acotados: un documento preparado no puede bloquear el servidor (ReDoS).
 */

const FECHA = String.raw`(?:\d{1,2}\s?[/.-]\s?\d{1,2}\s?[/.-]\s?\d{2,4}|\d{4}-\d{2}-\d{2}|(?:\d{1,2}\s{1,3}(?:de\s{1,3})?)?\p{L}{3,12}\s{1,3}(?:de\s{1,3}|del\s{1,3})?\d{4}|\d{4})`;
// Sin «[»: lo que ya es un marcador (un teléfono en la misma línea) no se mete dentro de otro.
const NUMERO_DE_CALLE = String.raw`,?\s{0,3}(?:n[ºo°.]{0,2}\s{0,2})?\d{1,4}[^\n[]{0,20}`;

const PATRONES: [string, RegExp][] = [
  ["EMAIL", /[\p{L}\p{N}_.+-]{1,64}@[\p{L}\p{N}-]{1,63}(?:\.[\p{L}\p{N}-]{1,63}){1,5}/gu],
  ["EMAIL", /[\p{L}\p{N}_.+-]{2,64}\s?[([]\s?(?:arroba|at)\s?[)\]]\s?[\p{L}\p{N}-]{1,63}(?:\.[\p{L}\p{N}-]{1,63}){1,3}/giu],
  ["URL", /(?:https?:\/\/|www\.)\S{1,500}|\b(?:linkedin|github|gitlab|instagram|facebook|twitter|tiktok|x)\.com\/\S{1,300}/giu],
  // Usuarios de redes sin dirección: «LinkedIn: maria-garcia». En GitHub y GitLab, que también son tecnologías, solo si parece un usuario.
  ["URL", /\b(?:linkedin|instagram|facebook|twitter|tiktok|telegram|skype)\s{0,3}:\s{0,3}@?[\p{L}\p{N}_./-]{3,60}/giu],
  ["URL", /\b(?:github|gitlab)\s{0,3}:\s{0,3}(?:@[\w./-]{2,60}|[\w./]{0,40}[-_\d/][\w./-]{0,40})/giu],
  // DNI y NIE con o sin puntos, guiones o espacios. Con espacio, la letra tiene que ir en mayúscula («12.000.000 y» no es un DNI).
  ["DNI", /\b(?:\d{7,8}|\d{1,2}\.\d{3}\.\d{3}|[XYZxyz][-. ]?(?:\d{7}|\d\.\d{3}\.\d{3}))(?:\s?-\s?[A-Za-z]|[A-Za-z]|\s[A-Z])\b/gu],
  // Con su etiqueta, también sin letra («DNI: 12345678»).
  ["DNI", /\b(?:dni|nif|nie|documento\s{1,3}(?:nacional\s{1,3})?(?:de\s{1,3})?identidad)\s{0,3}(?:n[ºo°.]{0,2})?\s{0,3}:?\s{0,3}[XYZ]?[-. ]?(?:\d{7,8}|\d{1,2}\.\d{3}\.\d{3})(?!\d)/giu],
  ["PASAPORTE", /\b(?:pasaporte|passport)\b[^\n\d:[]{0,20}?:?\s{0,3}[A-Z]{0,3}\s?\d{6,9}(?!\d)/giu],
  // Nóminas: IBAN y número de afiliación a la Seguridad Social (12 cifras, a veces con / o espacios). Antes que el teléfono.
  ["IBAN", /\b[A-Z]{2}\d{2}(?:[ -]?[\dA-Z]{4}){4,7}(?:[ -]?[\dA-Z]{1,3})?\b/gu],
  ["NAF", /(?<!\d)\d{2}[ /-]?\d{8}[ /-]?\d{2}(?!\d)/gu],
  // Nueve cifras que empiezan por 6-9, agrupadas de cualquier forma, con o sin +34 / 0034; y números internacionales con +.
  ["TELEFONO", /(?<!\d)(?:(?:\+|00)?34[ .-]?)?(?:\([6-9]\d{1,2}\)[ .-]?\d(?:[ .-]?\d){5,6}|[6-9](?:[ .-]?\d){8})(?!\d|,\d{1,2}(?!\d))/gu],
  ["TELEFONO", /(?<![\d+])\+\d{1,3}(?:[ .-]?\(?\d\)?){7,12}(?!\d)/gu],
  ["FECHA_NACIMIENTO", new RegExp(String.raw`\b(?:fecha\s{1,3}(?:de\s{1,3})?nac(?:imiento|\.)?|f\.?\s{0,3}(?:de\s{1,3})?nac(?:imiento\b|\.|\b)|(?:lugar\s{1,3}y\s{1,3}fecha\s{1,3}de\s{1,3})?nacimiento|date\s{1,3}of\s{1,3}birth|dob|cumpleaños|birthday)\s{0,3}:?\s{0,5}(?:[^\n\d:]{0,40}?[\s,])?${FECHA}`, "giu")],
  ["FECHA_NACIMIENTO", new RegExp(String.raw`\b(?:nacid[oa]|nac[ií]|born)\b[^\n\d.;]{0,40}?${FECHA}`, "giu")],
  ["EDAD", /\b(?:edad|age)\s{0,3}:?\s{0,3}\d{2}(?:\s{1,3}años)?\b/giu],
  ["EDAD", /\b\d{2}\s{1,3}años\s{1,3}de\s{1,3}edad\b/giu],
  ["EDAD", /\b\d{2}\s{1,3}años\b(?!\s{1,3}(?:de|en|como|trabajando|liderando|gestionando|al)\b)/giu],
  ["DIRECCION", new RegExp(String.raw`\b(?:c\/\s{0,3}(?=\p{L}{2})|(?:calle|carrer|avda\.?|av\.|avd\.|avenida|avinguda|plaza|pza\.?|paseo)\s{1,3})[^\n,[]{2,40}${NUMERO_DE_CALLE}`, "giu")],
  // Estas palabras también se usan en otros sentidos («ronda de inversión»): el nombre de la vía tiene que ir en mayúscula.
  ["DIRECCION", new RegExp(String.raw`\b(?:[Rr]onda|[Tt]raves[ií]a|[Cc]amino|[Cc]arretera|[Cc]tra\.?|[Uu]rbanizaci[oó]n|[Uu]rb\.|[Pp]asaje|[Gg]lorieta|[Cc]uesta|[Rr]ambla|[Pp]º)\s{1,3}(?:(?:de|del|la|el|los|las)\s{1,3}){0,2}\p{Lu}[^\n,[]{1,40}${NUMERO_DE_CALLE}`, "gu")],
  // «Dirección: Gran Vía 12, 3º». El número cierra la vía: «Dirección: equipo de 12 personas» es un puesto.
  ["DIRECCION", /\b(?:direcci[oó]n|domicilio|address)\s{0,3}:\s{0,3}(?:[^\n\d[]{2,60}(?!(?:19|20)\d{2}\b)\d{1,4}(?=\s{0,2}(?:[,.ºª·|\n-]|$))|\d{1,4}\s\p{L}[^\n,[]{2,40}(?:street|st|road|rd|avenue|ave|lane|square)\b)[^\n[]{0,60}/giu],
];

const PALABRA = String.raw`\p{Lu}[\p{L}'’-]+`;
const PARTICULAS = new Set(["de", "del", "la", "las", "los", "y", "i", "da", "dos", "van", "von", "san", "santa"]);
// «María García López», «MARÍA DE LA FUENTE», «García López, María»: 2 a 5 palabras, todas con mayúscula inicial.
const NOMBRE_ESTRICTO = new RegExp(String.raw`^${PALABRA}(?:,?\s+(?:(?:de|del|la|las|los|y|i)\s+){0,2}${PALABRA}){1,4}$`, "u");
const NOMBRE_LINEA = new RegExp(String.raw`^${PALABRA}(?:\s+${PALABRA}){1,4}$`, "u");
/** Títulos, apartados y oficios: una línea que los lleve no es el nombre de la persona. Se comparan sin tildes. */
const NO_ES_NOMBRE = new Set((
  "curriculum vitae cv resume perfil experiencia formacion datos contacto idiomas educacion estudios habilidades competencias sobre resumen objetivo proyectos " +
  "fecha lugar nacimiento nacionalidad direccion domicilio telefono movil email correo " +
  "personales personal profesional profesionales laboral academica academicos " +
  "contrato nomina recibo parte certificado justificante informe prorroga trabajo empresa salarios baja alta incapacidad temporal indefinido asistencia " +
  "ingeniero ingeniera desarrollador desarrolladora programador programadora tecnico tecnica administrativo administrativa contable comercial enfermero enfermera " +
  "auxiliar director directora responsable jefe jefa gerente coordinador coordinadora consultor consultora analista arquitecto arquitecta abogado abogada " +
  "medico medica profesor profesora operario operaria delegado delegada asesor asesora gestor gestora especialista licenciado licenciada graduado graduada grado master " +
  "dependiente dependienta camarero camarera recepcionista conductor conductora mecanico electricista disenador disenadora investigador investigadora becario becaria " +
  "developer engineer manager designer analyst consultant senior junior backend frontend fullstack software data web"
).split(" "));
// «Trabajador/a: NURIA PASCUAL OLIVER», «Nombre y apellidos: …». En una nómina la primera línea suele ser la empresa.
const NOMBRE_ETIQUETADO = /^[ \t]*(?:trabajador(?:\/a|a)?|empleado(?:\/a|a)?|candidat(?:o\/a|o|a)|nombre(?:\s+completo|\s+y\s+apellidos)?|(?:full\s+)?name|apellidos(?:\s+y|,)\s+nombre)[ \t]*:[ \t]*(.+)$/imu;
const SOLO_NOMBRE = /^[ \t]*nombre[ \t]*:[ \t]*([^\n]{2,60})$/imu;
const SOLO_APELLIDOS = /^[ \t]*(?:primer\s+|segundo\s+)?apellidos?[ \t]*:[ \t]*([^\n]{2,60})$/imu;
const PALABRAS_DE_NOMBRE = /^[\p{L}'’-]+(?:[ ,]+[\p{L}'’-]+){1,5}$/u;
const LINEAS_DE_CABECERA = 8;

export interface Anonimizado {
  texto: string;
  mapa: Record<string, string>;
}

const capitalizar = (s: string) => s.toLowerCase().replace(/(^|\s)(\p{L})/gu, (_, a: string, b: string) => a + b.toUpperCase());
const escapar = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
/** Un nombre casa también sin sus tildes: «MARÍA GARCÍA» y «MARIA GARCIA» son la misma persona. */
const VARIANTES: Record<string, string> = { a: "aáàäâã", e: "eéèëê", i: "iíìïî", o: "oóòöôõ", u: "uúùüû", n: "nñ", c: "cç" };
const patronDeNombre = (s: string) =>
  [...s.normalize("NFC")].map((c) => {
    const v = VARIANTES[sinTildes(c)];
    return v ? `[${c === c.toLowerCase() ? v : v.toUpperCase()}]` : escapar(c);
  }).join("");
const sinTildes = (s: string) => s.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
const limpiarEtiquetado = (s: string | undefined) => s?.split(/[·|]/)[0].trim().replace(/,$/, "") ?? "";

/** Palabras de un nombre que identifican por sí solas (sin «de», «la»… ni iniciales). */
const partesDeNombre = (nombre: string) =>
  [...new Set(nombre.split(/[\s,]+/).filter((p) => p.length >= 3 && !PARTICULAS.has(p.toLowerCase())))];

/**
 * Heurística: primero un nombre con etiqueta («Trabajador/a: …», o «Nombre:» y «Apellidos:» por separado);
 * si no hay, la primera línea de la cabecera escrita como un nombre propio (2-5 palabras), saltando títulos
 * («CURRICULUM VITAE») y oficios («Ingeniera industrial»).
 */
export function detectarNombre(texto: string): string | null {
  const etiquetado = limpiarEtiquetado(texto.match(NOMBRE_ETIQUETADO)?.[1]);
  const apellidos = limpiarEtiquetado(texto.match(SOLO_APELLIDOS)?.[1]);
  const pila = limpiarEtiquetado(texto.match(SOLO_NOMBRE)?.[1]);
  if (pila && apellidos && PALABRAS_DE_NOMBRE.test(`${pila} ${apellidos}`)) return `${pila} ${apellidos}`;
  if (etiquetado && PALABRAS_DE_NOMBRE.test(etiquetado)) return etiquetado;

  const cabecera = texto.slice(0, 4000).split("\n").map((l) => l.trim()).filter(Boolean).slice(0, LINEAS_DE_CABECERA)
    .map((l) => l.split(/[·|]/)[0].trim());
  const posible = (l: string) => l.length <= 80 && !/\d/.test(l) && !l.split(/[\s,]+/).some((p) => NO_ES_NOMBRE.has(sinTildes(p)));
  const estricta = cabecera.find((l) => posible(l) && NOMBRE_ESTRICTO.test(l));
  if (estricta) return estricta;
  // Un nombre escrito en minúsculas solo se acepta en la primera línea: más abajo sería cualquier frase corta.
  const primera = cabecera[0];
  return primera && posible(primera) && NOMBRE_LINEA.test(capitalizar(primera)) ? primera : null;
}

export function anonimizar(texto: string, nombre?: string | null): Anonimizado {
  const mapa: Record<string, string> = {};
  // Al revés, valor → marcador: buscar en `mapa` por valor bloquearía el servidor con miles de datos.
  const porValor = new Map<string, string>();
  const contadores: Record<string, number> = {};
  /** Un marcador por cada valor exacto: así se puede deshacer sin cambiar ni una letra. */
  const marcador = (tipo: string, valor: string) => {
    const existente = porValor.get(valor);
    if (existente) return existente;
    contadores[tipo] = (contadores[tipo] ?? 0) + 1;
    const m = `[${tipo}_${contadores[tipo]}]`;
    mapa[m] = valor;
    porValor.set(valor, m);
    return m;
  };

  let resultado = texto;
  const n = nombre ?? detectarNombre(texto);
  if (n) {
    mapa["[CANDIDATURA]"] = n;
    porValor.set(n, "[CANDIDATURA]");
    resultado = resultado.replace(new RegExp(n.split(/\s+/).map(patronDeNombre).join(String.raw`\s{1,5}`), "giu"), (v) => marcador("NOMBRE", v));
  }
  for (const [tipo, patron] of PATRONES) resultado = resultado.replace(patron, (valor) => marcador(tipo, valor));
  // El resto de apariciones: «García López, María», «Fdo.: M. García», «Hola, soy María». Van después de los
  // patrones para no partir un correo o una dirección, y solo con mayúscula inicial («rosa» no es «Rosa»).
  if (n) {
    const formas = partesDeNombre(n).flatMap((p) => [capitalizar(p), p.toUpperCase(), p]).filter((p) => /^\p{Lu}/u.test(p));
    if (formas.length) {
      const partes = [...new Set(formas)].sort((a, b) => b.length - a.length).map(patronDeNombre).join("|");
      resultado = resultado.replace(new RegExp(String.raw`(?<![\p{L}\p{N}_[])(?:${partes})(?![\p{L}\p{N}_\]])`, "gu"), (v) => marcador("NOMBRE", v));
    }
  }
  return { texto: resultado, mapa };
}

export function restaurar(texto: string, mapa: Record<string, string>): string {
  const una = (t: string) => t.replace(/\[[A-Z_]{2,20}(?:_\d{1,7})?\]/g, (m) => (Object.hasOwn(mapa, m) ? mapa[m] : m));
  return una(una(texto)); // dos pasadas: un dato oculto puede llevar otro dentro
}
