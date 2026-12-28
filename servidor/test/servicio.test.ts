import { mkdirSync, readFileSync, symlinkSync, utimesSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { anonimizar, detectarNombre, restaurar } from "../src/anonimizacion";
import { citaEnDocumento } from "../src/citas";
import { leerCarpeta } from "../src/entrada";
import { jsonParaScript, MARCADOR } from "../src/informe";
import { EJEMPLO, entorno, idDoc, PARAMETROS } from "./ayuda";

const CV = `LUCÍA FERNÁNDEZ RUBIO
Desarrolladora · Valencia · Nacida en 1997
lucia@correo-ficticio.es · 612 345 678 · DNI 12345678Z
linkedin.com/in/lucia-ficticia
Fecha de nacimiento: 03/04/1997
Experiencia: 5 años de experiencia con Python. Tengo 29 años.
Calle Mayor 12, 3º B
`;

describe("anonimización", () => {
  it("oculta datos personales y conserva la experiencia", () => {
    const a = anonimizar(CV);
    for (const d of ["LUCÍA", "lucia@", "612 345 678", "12345678Z", "linkedin.com", "1997", "29 años", "Calle Mayor"]) expect(a.texto).not.toContain(d);
    expect(a.texto).toContain("5 años de experiencia con Python");
  });
  it("se puede deshacer en local", () => {
    const a = anonimizar(CV);
    expect(restaurar(a.texto, a.mapa)).toBe(CV);
  });
  it("detecta el nombre en la primera línea", () => {
    expect(detectarNombre("SARA BENÍTEZ CANO\nBilbao")).toBe("SARA BENÍTEZ CANO");
    expect(detectarNombre("CURRÍCULUM VITAE\nSara")).toBeNull();
  });
  it("salta títulos y oficios hasta encontrar el nombre", () => {
    for (const cabecera of ["CURRICULUM VITAE", "Currículum vítae", "Ingeniera Industrial", "Fecha de nacimiento: 1990"])
      expect(detectarNombre(`${cabecera}\nMaría García López\nMadrid`)).toBe("María García López");
    expect(detectarNombre("Nombre: María\nApellidos: García López")).toBe("María García López");
  });
  it("oculta el nombre repetido en el cuerpo", () => {
    const a = anonimizar("Marcos Ibáñez Soler\nPerfil\nSoy MARCOS IBÁÑEZ SOLER y me gusta Python");
    expect(a.texto).not.toMatch(/ibáñez/i);
  });
});

describe("anonimización: formatos habituales en España", () => {
  const oculta: [string, string][] = [
    ["34 años de edad", "34"], ["Edad: 34", "34"],
    ["Fecha nacimiento: 03/05/1985", "1985"], ["F. nacimiento: 3-5-1985", "1985"], ["Fecha de nacimiento\n03/05/1985", "1985"],
    ["Nacida en Madrid el 3 de mayo de 1985", "1985"],
    ["DNI 12.345.678-Z", "678"], ["DNI 12345678z", "12345678"], ["DNI 12345678 Z", "12345678"], ["NIE X-1234567-L", "1234567"],
    ["Tel. 91 234 56 78", "234"], ["Tel. 0034612345678", "612345678"], ["+34 612 34 56 78", "612"], ["612345678,913456789", "913456789"],
    ["C/Mayor, 12", "Mayor"], ["Ronda de Toledo 5", "Toledo"], ["IBAN ES91-2100-0418-4502-0005-1332", "2100"],
    ["LinkedIn: maria-garcia-lopez", "garcia"], ["Instagram: @mariagl", "mariagl"], ["maria.garcia@correo-ficticio.es", "garcia"],
    ["GARCIA LOPEZ, MARIA", "GARCIA"], ["Fdo.: Maria Garcia", "Garcia"], ["maria (arroba) correo-ficticio.es", "arroba"],
    ["DNI: 12345678", "12345678"], ["Documento de identidad nº 12345678", "12345678"], ["Pasaporte español número PAB123456", "123456"], ["Passport: AB1234567", "1234567"],
    ["Cumpleaños: 03/05/1985", "1985"], ["Dirección: Gran Vía 12, 3º", "Gran"], ["Av. Diagonal 100", "Diagonal"], ["Address: 12 Baker Street, London", "Baker"],
  ];
  for (const [texto, dato] of oculta)
    it(`oculta «${texto.replace("\n", " ⏎ ")}»`, () => {
      const a = anonimizar(`María García López\n${texto}\nExperiencia en Python`);
      expect(a.texto).not.toContain(dato);
      expect(a.texto).toContain("Experiencia en Python");
      expect(restaurar(a.texto, a.mapa)).toBe(`María García López\n${texto}\nExperiencia en Python`);
    });

  for (const texto of ["Facturación de 12.000.000 y crecimiento", "C/C++ y Java 8", "10 años de experiencia", "ronda de inversión de 2019", "GitHub: Actions y runners", "Base 6.123,45 7.890,12", "Dirección: equipo de 12 personas", "Dirección: 3 proyectos internacionales", "Dirección: obra 2019-2021 en Bilbao"])
    it(`no toca «${texto}»`, () => expect(anonimizar(`María García López\n${texto}`).texto).toContain(texto));

  it("oculta también las partes del nombre, con otro orden o sueltas, y se puede deshacer", () => {
    const cv = "María García López\nFdo.: García López, María\nHola, soy MARÍA. Me gusta el color maría.";
    const a = anonimizar(cv);
    expect(a.texto).not.toMatch(/García|López|María|MARÍA/);
    expect(restaurar(a.texto, a.mapa)).toBe(cv);
  });

  it("un teléfono en la misma línea que la dirección también se puede deshacer", () => {
    const cv = "María García López\nDirección: Gran Vía 12, 3º · 612 345 678\nCalle Mayor 12 · 612 345 678";
    const a = anonimizar(cv);
    expect(a.texto).not.toMatch(/Gran|Mayor|612/);
    expect(restaurar(a.texto, a.mapa)).toBe(cv);
  });

  it("un documento preparado para bloquear el servidor se procesa en un momento", () => {
    const inicio = Date.now();
    for (const t of [`calle${" ".repeat(100_000)}`, "a".repeat(200_000), "nacida ".repeat(30_000), "6 ".repeat(100_000)]) anonimizar(t);
    expect(Date.now() - inicio).toBeLessThan(2000);
  });
});

describe("citas", () => {
  it("toleran espacios y comillas distintas", () => {
    expect(citaEnDocumento('Ponente en PyConES 2025: "Tests de integración".', "Ponente en PyConES 2025:\n«Tests de integración».")).toBe(true);
    expect(citaEnDocumento("Ponente en EuroPython", "Ponente en PyConES")).toBe(false);
  });
});

describe("flujo de un proceso", () => {
  it("valida la entrada y enseña qué se oculta", async () => {
    const { servicio } = entorno();
    const v = await servicio.validarEntrada("enfocar-cv", "oferta-031", PARAMETROS);
    expect(v).toMatchObject({ documentos: 5, lista_para_piloto: true, parametros_que_faltan: [] });
    expect(v.datos_ocultados_antes_de_enviar.CANDIDATURA).toBe(5);
    expect(v.ejemplo_texto_enviado).toContain("[CANDIDATURA]");
  });

  it("rechaza carpetas fuera de la entrada", async () => {
    const { servicio } = entorno();
    await expect(servicio.validarEntrada("enfocar-cv", "../..", PARAMETROS)).rejects.toThrow(/subcarpeta/);
  });

  it("pide corregir un resultado que no cumple el esquema", async () => {
    const { servicio } = entorno();
    const p = await servicio.crearProceso({ receta: "enfocar-cv", carpeta: "oferta-031", parametros: PARAMETROS, responsable: "Ana", modo: "prueba", documentos_prueba: 1 });
    const r = await servicio.guardarResultado(p.proceso_id, await idDoc(servicio, p.proceso_id, 1), { relevante: "texto suelto" });
    expect(r).toMatchObject({ aceptado: false, definitivo: false });
  });

  it("el proceso completo reutiliza lo leído en la prueba", async () => {
    const { servicio } = entorno();
    const prueba = await servicio.crearProceso({ receta: "enfocar-cv", carpeta: "oferta-031", parametros: PARAMETROS, responsable: "Ana", modo: "prueba", documentos_prueba: 2 });
    await servicio.guardarResultado(prueba.proceso_id, await idDoc(servicio, prueba.proceso_id, 1), EJEMPLO.salidas["cv-01.txt"]);
    await servicio.guardarResultado(prueba.proceso_id, await idDoc(servicio, prueba.proceso_id, 2), EJEMPLO.salidas["cv-02.txt"]);
    const completo = await servicio.crearProceso({ receta: "enfocar-cv", carpeta: "oferta-031", parametros: PARAMETROS, responsable: "Ana", modo: "completo", reutilizar_prueba: prueba.proceso_id });
    expect(completo).toMatchObject({ total: 5, hechos: 2, pendientes: 3 });
  });

  it("genera el informe en la carpeta de informes, sin poder cerrar el script", async () => {
    const { servicio, cfg } = entorno();
    writeFileSync(join(cfg.ui, "informe.html"), `<!doctype html><script id="datos" type="application/json">${MARCADOR}</script>`);
    const p = await servicio.crearProceso({ receta: "enfocar-cv", carpeta: "oferta-031", parametros: PARAMETROS, responsable: "Ana", modo: "prueba", documentos_prueba: 1 });
    const r = await servicio.generarInforme(p.proceso_id);
    const html = readFileSync(r.fichero, "utf8");
    expect(html).not.toContain(MARCADOR);
    expect(r.fichero.startsWith(cfg.informes)).toBe(true);
    expect(jsonParaScript({ cv: "</script><b>" })).not.toContain("<");
  });
});

describe("subir documentos sin preparar carpetas", () => {
  it("crea una carpeta con nombre único a partir del puesto", async () => {
    const { servicio } = entorno();
    const a = await servicio.crearCarpeta("Desarrollador/a backend Python");
    const b = await servicio.crearCarpeta("Desarrollador/a backend Python");
    expect(a.carpeta).toBe("desarrollador-a-backend-python");
    expect(b.carpeta).toBe("desarrollador-a-backend-python-2");
  });

  it("copia los ficheros elegidos y omite los de otro formato", async () => {
    const { servicio, cfg } = entorno();
    const { carpeta } = await servicio.crearCarpeta("nueva");
    const origen = join(cfg.trabajo, "fuera");
    mkdirSync(origen);
    writeFileSync(join(origen, "cv.txt"), "CV de prueba ".repeat(30));
    writeFileSync(join(origen, "foto.png"), "x");
    const r = await servicio.importarDocumentos(carpeta, [join(origen, "cv.txt"), join(origen, "foto.png"), join(origen, "no-existe.pdf")]);
    expect(r.copiados).toBe(1);
    expect(r.omitidos).toHaveLength(2);
    expect((await servicio.listarCarpetas()).carpetas.find((c) => c.nombre === carpeta)?.documentos).toBe(1);
  });

  it("usa oferta.md de la carpeta si no se ha escrito la oferta, y no la cuenta como documento", async () => {
    const { servicio, cfg } = entorno();
    writeFileSync(join(cfg.entrada, "oferta-031", "oferta.md"), "Buscamos backend Python con FastAPI.");
    const v = await servicio.validarEntrada("enfocar-cv", "oferta-031", { puesto: "Backend" });
    expect(v).toMatchObject({ documentos: 5, oferta_desde_fichero: "oferta.md", parametros_que_faltan: [] });
    const p = await servicio.crearProceso({ receta: "enfocar-cv", carpeta: "oferta-031", parametros: { puesto: "Backend" }, responsable: "Ana", modo: "prueba", documentos_prueba: 1 });
    const leido = await servicio.leerDocumento(p.proceso_id, await idDoc(servicio, p.proceso_id, 1));
    expect(leido.oferta).toMatch(/^<(oferta-[0-9a-f]{12})>\nBuscamos backend Python con FastAPI\.\n<\/\1>$/);
    expect(leido.instrucciones).not.toContain("Buscamos backend Python"); // la oferta es un dato, no una instrucción
    expect(v.avisos.join(" ")).toMatch(/oferta\.md: se toma como la oferta/);
  });

  it("guarda un documento arrastrado al chat sin pisar otro con el mismo nombre", async () => {
    const { servicio } = entorno();
    const { carpeta } = await servicio.crearCarpeta("arrastrados");
    const contenido = Buffer.from("CV arrastrado ".repeat(20)).toString("base64");
    const a = await servicio.guardarDocumento(carpeta, "cv.txt", contenido);
    const b = await servicio.guardarDocumento(carpeta, "../../cv.txt", contenido);
    expect(a.fichero).toBe("cv.txt");
    expect(b.fichero).toBe("cv-2.txt");
    await expect(servicio.guardarDocumento(carpeta, "foto.png", contenido)).rejects.toThrow(/PDF, Word/);
  });

  it("lee el texto de un fichero de oferta elegido", async () => {
    const { servicio, cfg } = entorno();
    const ruta = join(cfg.trabajo, "oferta-externa.txt");
    writeFileSync(ruta, "  Oferta de prueba  ");
    expect(await servicio.leerOfertaDeFichero(ruta)).toEqual({ fichero: "oferta-externa.txt", texto: "Oferta de prueba" });
  });

  it("dos documentos distintos con el mismo nombre no se pisan, y el mismo dos veces no se duplica", async () => {
    const { servicio, cfg } = entorno();
    const { carpeta } = await servicio.crearCarpeta("repetidos");
    for (const [persona, t] of [["ana", 1_700_000_000], ["luis", 1_700_100_000]] as const) {
      mkdirSync(join(cfg.trabajo, persona));
      writeFileSync(join(cfg.trabajo, persona, "cv.txt"), `CV de ${persona} `.repeat(30));
      utimesSync(join(cfg.trabajo, persona, "cv.txt"), t, t);
    }
    const r = await servicio.importarDocumentos(carpeta, [join(cfg.trabajo, "luis", "cv.txt"), join(cfg.trabajo, "ana", "cv.txt"), join(cfg.trabajo, "ana", "cv.txt")]);
    expect(r).toMatchObject({ copiados: 2, renombrados: ["cv.txt → cv-2.txt"], omitidos: ["cv.txt: ya estaba en la carpeta"] });
    const { documentos } = await leerCarpeta(join(cfg.entrada, carpeta));
    expect(documentos.map((d) => d.texto.slice(0, 11).trim())).toEqual(["CV de ana C", "CV de luis"]); // orden de llegada: la fecha se conserva
  });

  it("la oferta no sirve para leer sin anonimizar un documento del proceso", async () => {
    const { servicio, cfg } = entorno();
    await expect(servicio.leerOfertaDeFichero(join(cfg.entrada, "oferta-031", "9-cv-01.txt"))).rejects.toThrow(/documento del proceso/);
    await expect(servicio.leerOfertaDeFichero("\\\\servidor\\oferta.pdf")).rejects.toThrow(/ruta de red/);
    writeFileSync(join(cfg.entrada, "oferta-031", "oferta.txt"), "Oferta");
    expect((await servicio.leerOfertaDeFichero(join(cfg.entrada, "oferta-031", "oferta.txt"))).texto).toBe("Oferta");
  });
});

describe("ningún documento desaparece ni se cambia desde otro", () => {
  it("lo que no se puede leer sale en el informe para lectura manual", async () => {
    const { servicio, cfg } = entorno();
    writeFileSync(join(cfg.entrada, "oferta-031", "roto.pdf"), "esto no es un PDF");
    writeFileSync(join(cfg.entrada, "oferta-031", "foto.jpg"), "x");
    symlinkSync(join(cfg.trabajo, "LEEME.txt"), join(cfg.entrada, "oferta-031", "enlace.txt"));
    const p = await servicio.crearProceso({ receta: "enfocar-cv", carpeta: "oferta-031", parametros: PARAMETROS, responsable: "Ana", modo: "completo" });
    expect(p).toMatchObject({ total: 8, error: 3, pendientes: 5 });
    const { elementos } = await servicio.datosInforme(p.proceso_id);
    const manuales = elementos.filter((e) => e.estado_proceso === "error");
    expect(manuales.map((e) => e.fichero).sort()).toEqual(["enlace.txt", "foto.jpg", "roto.pdf"]);
    for (const e of manuales) expect(e.motivo).toMatch(/No se pudo leer automáticamente/);
  });

  it("los identificadores no se pueden adivinar y una lectura guardada no se puede retirar", async () => {
    const { servicio } = entorno();
    const p = await servicio.crearProceso({ receta: "enfocar-cv", carpeta: "oferta-031", parametros: PARAMETROS, responsable: "Ana", modo: "prueba", documentos_prueba: 2 });
    await expect(servicio.leerDocumento(p.proceso_id, "doc-0002")).rejects.toThrow(/no pertenece/);
    const id = await idDoc(servicio, p.proceso_id, 1);
    expect(id).toMatch(/^doc-0001-[0-9a-f]{12}$/);
    await servicio.guardarResultado(p.proceso_id, id, EJEMPLO.salidas["cv-01.txt"]);
    expect(await servicio.marcarNoProcesable(p.proceso_id, id, "ilegible")).toMatchObject({ guardado: false });
    expect((await servicio.datosInforme(p.proceso_id)).elementos[0].estado_proceso).toBe("ok");
  });

  it("varios lectores guardando a la vez, con el informe en medio, no se pisan", async () => {
    const { servicio, cfg } = entorno();
    writeFileSync(join(cfg.ui, "informe.html"), MARCADOR);
    const p = await servicio.crearProceso({ receta: "enfocar-cv", carpeta: "oferta-031", parametros: PARAMETROS, responsable: "Ana", modo: "completo" });
    const { documentos } = await servicio.pendientes(p.proceso_id, 50);
    await Promise.all([...documentos.map((d, i) => servicio.guardarResultado(p.proceso_id, d, EJEMPLO.salidas[`cv-0${i + 1}.txt`])), servicio.generarInforme(p.proceso_id)]);
    expect(await servicio.estadoProceso(p.proceso_id)).toMatchObject({ hechos: 5, pendientes: 0 });
  });
});
