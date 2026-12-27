/** Receta «revisar-cotizacion»: la IA copia los datos de la nómina con su cita; el código calcula y compara. */
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { anonimizar, detectarNombre } from "../src/anonimizacion";
import { calcularCotizacion, cargarTablaCotizacion, compararConNomina } from "../src/cotizacion";
import { aDatosNomina, citasInventadas, numeroEnCita, problemasDeExtraccion, RECETA_COTIZACION, revisarCotizacion, type ResultadoNomina } from "../src/revision-cotizacion";
import { entorno, idDoc, REPO } from "./ayuda";

const NORMATIVA = join(REPO, "datos/normativa");

// Nómina inventada: ninguna persona, empresa ni número es real.
const NOMINA = `TALLERES FICTICIOS DEL SUR SL
CIF B00000000 · CCC 28123456789
Trabajador/a: NURIA PASCUAL OLIVER
DNI 12345678Z · Nº afiliación: 28/12345678/90
Categoría: Oficial administrativa · Grupo cot.: 05
Contrato: Indefinido tiempo completo
Periodo: Marzo 2026 (del 01/03/2026 al 31/03/2026) · Días cotizados: 30

DEVENGOS
Salario base 1.750,00
Prorrata pagas extra 250,00
Total devengado 2.000,00

DEDUCCIONES
Contingencias comunes 2.000,00 4,70 94,00
MEI 2.000,00 0,15 3,00
Desempleo 2.000,00 1,55 31,00
Formación profesional 2.000,00 0,10 2,00
IRPF 2.000,00 12,00 240,00

BASES DE COTIZACIÓN
Base contingencias comunes 2.000,00
Base AT y EP, desempleo, FP y FOGASA 2.000,00

IBAN: ES91 2100 0418 4502 0005 1332
`;

/** Lo que devolvería un lector bien hecho: todo copiado, nada calculado. */
const RESULTADO: ResultadoNomina = {
  datos: {
    periodo: { valor: "2026-03", cita: "Periodo: Marzo 2026" },
    grupo_cotizacion: { valor: 5, cita: "Grupo cot.: 05" },
    dias_cotizados: { valor: 30, cita: "Días cotizados: 30" },
    tipo_contrato: { valor: "Indefinido tiempo completo", cita: "Contrato: Indefinido tiempo completo" },
    base_contingencias_comunes: { valor: 2000, cita: "Base contingencias comunes 2.000,00" },
    base_contingencias_profesionales: { valor: 2000, cita: "Base AT y EP, desempleo, FP y FOGASA 2.000,00" },
    horas_extra_fuerza_mayor: { valor: null, cita: null },
    horas_extra_resto: { valor: null, cita: null },
    retribucion_total: { valor: 2000, cita: "Total devengado 2.000,00" },
  },
  cuotas_trabajador: [
    { concepto: "contingencias_comunes", tipo_porcentaje: 4.7, importe: 94, cita: "Contingencias comunes 2.000,00 4,70 94,00" },
    { concepto: "mei", tipo_porcentaje: 0.15, importe: 3, cita: "MEI 2.000,00 0,15 3,00" },
    { concepto: "desempleo", tipo_porcentaje: 1.55, importe: 31, cita: "Desempleo 2.000,00 1,55 31,00" },
    { concepto: "formacion_profesional", tipo_porcentaje: 0.1, importe: 2, cita: "Formación profesional 2.000,00 0,10 2,00" },
  ],
  cuotas_empresa: [],
  observaciones: [],
};

const copia = (): ResultadoNomina => structuredClone(RESULTADO);

describe("la receta", () => {
  it("está en el catálogo y su esquema no tiene ningún campo calculado", () => {
    const { servicio } = entorno();
    const r = servicio.receta(RECETA_COTIZACION);
    const claves = JSON.stringify(r.esquema).match(/"[a-z_]+":/g) ?? [];
    for (const c of claves) expect(c).not.toMatch(/calcul|diferencia|esperad|correct|deberia|total_cotiz/);
    expect(r.prompt).toContain("Nunca calcules");
  });
});

describe("anonimización de nóminas", () => {
  it("toma el nombre de la persona trabajadora aunque la primera línea sea la empresa", () => {
    expect(detectarNombre(NOMINA)).toBe("NURIA PASCUAL OLIVER");
  });
  it("oculta nombre, DNI, número de afiliación e IBAN, y deja los importes", () => {
    const a = anonimizar(NOMINA);
    for (const dato of ["NURIA", "12345678Z", "28/12345678/90", "ES91 2100"]) expect(a.texto).not.toContain(dato);
    for (const dato of ["Contingencias comunes 2.000,00 4,70 94,00", "Grupo cot.: 05", "Días cotizados: 30"]) expect(a.texto).toContain(dato);
  });
});

describe("cada número tiene que estar escrito en su cita", () => {
  for (const [n, cita] of [[1837.45, "Base 1.837,45"], [1837.45, "Base 1837,45 €"], [1837.45, "Base 1 837,45"], [5, "Grupo cot.: 05"], [6.7, "Desempleo 1.957,45 6,70 131,15"], [131.15, "Desempleo 1.957,45 6,70 131,15"]] as const)
    it(`${n} aparece en «${cita}»`, () => expect(numeroEnCita(n, cita)).toBe(true));
  for (const [n, cita] of [[37.45, "Base 1.837,45"], [1837.46, "Base 1.837,45"], [433.64, "Cuota 433,6382"], [86.4, "86,36"]] as const)
    it(`${n} no aparece en «${cita}»`, () => expect(numeroEnCita(n, cita)).toBe(false));

  it("un resultado bien copiado no tiene problemas", () => expect(problemasDeExtraccion(RESULTADO)).toEqual([]));

  it("rechaza un importe que la IA ha calculado en vez de copiar", () => {
    const r = copia();
    r.cuotas_trabajador[0].importe = 94.01;
    expect(problemasDeExtraccion(r).join(" ")).toMatch(/cuotas_trabajador\[0\]\.importe: 94\.01 no aparece en su cita/);
  });

  it("rechaza una cita que no está en la nómina, aunque el número cuadre con ella", () => {
    const r = copia();
    expect(citasInventadas(r, NOMINA)).toEqual([]);
    r.cuotas_trabajador[2] = { concepto: "desempleo", tipo_porcentaje: 1.6, importe: 32, cita: "Desempleo 2.000,00 1,60 32,00" };
    expect(citasInventadas(r, NOMINA).join(" ")).toMatch(/cuotas_trabajador\[2\]: la cita .* no aparece en el documento/);
  });

  it("rechaza un dato con valor y sin cita", () => {
    const r = copia();
    r.datos.dias_cotizados.cita = null;
    expect(problemasDeExtraccion(r)).toEqual(["datos.dias_cotizados: tiene valor pero falta la cita literal"]);
  });
});

describe("del resultado a la calculadora", () => {
  it("pasa los datos y agrupa las cuotas por concepto", () => {
    const e = aDatosNomina(RESULTADO);
    expect(e.datos).toMatchObject({ periodo: "2026-03", grupo: 5, dias: 30, base_cc: 2000, base_cp: 2000, contrato: "Indefinido tiempo completo", horas_extra_resto: null });
    expect(e.cuotas.desempleo).toEqual({ trabajador: 31 });
  });

  it("suma líneas repetidas, separa la solidaridad y anota lo que no puede comparar", () => {
    const r = copia();
    r.cuotas_trabajador.push(
      { concepto: "contingencias_comunes", tipo_porcentaje: null, importe: 1.5, cita: "C.C. atrasos 1,50" },
      { concepto: "solidaridad", tipo_porcentaje: null, importe: 0.97, cita: "Solidaridad 0,97" },
      { concepto: "otro", tipo_porcentaje: null, importe: 5, cita: "Cuota sindical 5,00" },
    );
    const e = aDatosNomina(r);
    expect(e.cuotas.contingencias_comunes).toEqual({ trabajador: 95.5 });
    expect(e.solidaridad).toEqual({ trabajador: 0.97 });
    expect(e.notas.join(" ")).toMatch(/2 líneas de contingencias_comunes/);
    expect(e.notas.join(" ")).toMatch(/sin comparar .*Cuota sindical/);
  });

  it("sin periodo no hay cálculo, y lo dice", () => {
    const r = copia();
    r.datos.periodo = { valor: null, cita: null };
    const e = aDatosNomina(r);
    expect(e.datos).toBeNull();
    expect(e.notas.join(" ")).toMatch(/No consta el periodo/);
  });
});

describe("revisión de una nómina: calculado por el código frente a lo que dice la nómina", () => {
  const estado = (filas: { concepto: string; parte: string; estado: string }[], concepto: string, parte = "trabajador") =>
    filas.find((f) => f.concepto === concepto && f.parte === parte);

  it("todo cuadra en la nómina de ejemplo; la parte de empresa no figura", () => {
    const r = revisarCotizacion(RESULTADO, NORMATIVA);
    expect(r).toMatchObject({ estado: "calculado", motivo: "", resumen: { cuadra: 4, revisar: 0, no_calculable: 0, no_figura: 5 } });
    expect(r.notas.join(" ")).toMatch(/pendientes de revisión por una persona/);
    expect(r.notas.join(" ")).toMatch(/Redondeo: .*pendiente de validar/);
  });

  it("marca para revisar una cuota mal puesta, con la diferencia", () => {
    const res = copia();
    res.cuotas_trabajador[2] = { concepto: "desempleo", tipo_porcentaje: 1.6, importe: 32, cita: "Desempleo 2.000,00 1,60 32,00" }; // tipo de temporal en un indefinido
    const r = revisarCotizacion(res, NORMATIVA);
    expect(estado(r.filas, "desempleo")).toMatchObject({ estado: "revisar", calculado: 31, nomina: 32, diferencia: 1 });
    expect(r.resumen).toMatchObject({ cuadra: 3, revisar: 1 });
  });

  it("una cuota que figura sin el dato para calcularla queda «no calculable», no se ignora", () => {
    const res = copia();
    res.cuotas_trabajador.push({ concepto: "horas_extra_resto", tipo_porcentaje: 4.7, importe: 5.64, cita: "H. extra 120,00 4,70 5,64" });
    expect(estado(revisarCotizacion(res, NORMATIVA).filas, "horas_extra_resto")).toMatchObject({ estado: "no_calculable", nomina: 5.64 });
  });

  it("una solidaridad que no corresponde se marca para revisar", () => {
    const res = copia();
    res.cuotas_trabajador.push({ concepto: "solidaridad", tipo_porcentaje: null, importe: 0.97, cita: "Solidaridad 0,97" });
    expect(estado(revisarCotizacion(res, NORMATIVA).filas, "solidaridad")).toMatchObject({ estado: "revisar", calculado: 0, nomina: 0.97 });
  });

  it("la solidaridad por tramos se compara con la línea única de la nómina", () => {
    const res = copia();
    res.datos.grupo_cotizacion.valor = 1;
    res.datos.base_contingencias_comunes.valor = 5101.2;
    res.datos.base_contingencias_profesionales.valor = 5101.2;
    res.datos.retribucion_total.valor = 8000;
    res.cuotas_trabajador = [{ concepto: "solidaridad", tipo_porcentaje: null, importe: 6.1, cita: "Solidaridad 6,10" }];
    // Tramos del trabajador calculados a mano en cotizacion.test.ts: 0,97 + 4,29 + 0,84 = 6,10.
    expect(estado(revisarCotizacion(res, NORMATIVA).filas, "solidaridad")).toMatchObject({ estado: "cuadra", calculado: 6.1 });
  });

  it("la formación en alternancia no se calcula con porcentajes: lleva cuotas únicas", () => {
    const res = copia();
    res.datos.tipo_contrato.valor = "Contrato de formación en alternancia";
    expect(revisarCotizacion(res, NORMATIVA)).toMatchObject({ estado: "no_calculable", filas: [] });
  });

  it("a tiempo parcial avisa de que no comprueba la base mínima, en vez de darla por incorrecta", () => {
    const res = copia();
    res.datos.tipo_contrato.valor = "Indefinido a tiempo parcial";
    res.datos.base_contingencias_comunes.valor = 700;
    const avisos = revisarCotizacion(res, NORMATIVA).calculo!.avisos.join(" ");
    expect(avisos).toMatch(/tiempo parcial/);
    expect(avisos).not.toMatch(/por debajo de la mínima/);
  });

  it("sin tabla para el año no calcula y dice por qué", () => {
    const res = copia();
    res.datos.periodo.valor = "2025-03";
    expect(revisarCotizacion(res, NORMATIVA)).toMatchObject({ estado: "no_calculable", motivo: "No hay tabla de cotización para 2025", filas: [] });
  });
});

describe("flujo completo con una nómina", () => {
  function conNomina() {
    const ent = entorno();
    mkdirSync(join(ent.cfg.entrada, "nominas-marzo"), { recursive: true });
    writeFileSync(join(ent.cfg.entrada, "nominas-marzo", "nomina-01.txt"), NOMINA);
    return ent;
  }
  const PARAMS = { descripcion: "Nóminas de marzo" };

  it("Claude no recibe nombre, DNI, afiliación ni IBAN", async () => {
    const { servicio } = conNomina();
    const p = await servicio.crearProceso({ receta: RECETA_COTIZACION, carpeta: "nominas-marzo", parametros: PARAMS, responsable: "Ana", modo: "completo" });
    const { documento, instrucciones } = await servicio.leerDocumento(p.proceso_id, await idDoc(servicio, p.proceso_id, 1));
    for (const dato of ["NURIA", "12345678Z", "28/12345678/90", "ES91"]) expect(documento).not.toContain(dato);
    expect(instrucciones).toContain("Nóminas de marzo");
  });

  it("guarda lo copiado, rechaza lo calculado y el código cuadra las cuotas", async () => {
    const { servicio, cfg } = conNomina();
    const p = await servicio.crearProceso({ receta: RECETA_COTIZACION, carpeta: "nominas-marzo", parametros: PARAMS, responsable: "Ana", modo: "completo" });

    const calculado = copia();
    calculado.datos.base_contingencias_comunes.valor = 1750 + 250.01;
    const rechazo = await servicio.guardarResultado(p.proceso_id, await idDoc(servicio, p.proceso_id, 1), calculado);
    expect(rechazo).toMatchObject({ aceptado: false, definitivo: false });
    expect(JSON.stringify(rechazo)).toMatch(/no lo calcules/);

    const ok = await servicio.guardarResultado(p.proceso_id, await idDoc(servicio, p.proceso_id, 1), RESULTADO);
    expect(ok).toMatchObject({ aceptado: true, citas_no_verificadas: 0 });

    const e = aDatosNomina(RESULTADO);
    const calculo = calcularCotizacion(e.datos!, cargarTablaCotizacion(cfg.normativa, e.datos!.periodo));
    const filas = compararConNomina(calculo, e.cuotas).filter((f) => f.parte === "trabajador");
    expect(filas.map((f) => [f.concepto, f.estado])).toEqual([
      ["contingencias_comunes", "cuadra"], ["mei", "cuadra"], ["desempleo", "cuadra"], ["formacion_profesional", "cuadra"],
    ]);

    // El servidor guarda la revisión junto al resultado y el informe la recibe, con el nombre restaurado en local.
    const { elementos } = await servicio.datosInforme(p.proceso_id);
    expect(elementos[0]).toMatchObject({ estado_proceso: "ok", nombre: "NURIA PASCUAL OLIVER" });
    expect(elementos[0].cotizacion).toMatchObject({ estado: "calculado", resumen: { cuadra: 4, revisar: 0 } });
  });

  it("el proceso completo reutiliza la revisión hecha en la prueba", async () => {
    const { servicio } = conNomina();
    const prueba = await servicio.crearProceso({ receta: RECETA_COTIZACION, carpeta: "nominas-marzo", parametros: PARAMS, responsable: "Ana", modo: "prueba", documentos_prueba: 1 });
    await servicio.guardarResultado(prueba.proceso_id, await idDoc(servicio, prueba.proceso_id, 1), RESULTADO);
    const completo = await servicio.crearProceso({ receta: RECETA_COTIZACION, carpeta: "nominas-marzo", parametros: PARAMS, responsable: "Ana", modo: "completo", reutilizar_prueba: prueba.proceso_id });
    const { elementos } = await servicio.datosInforme(completo.proceso_id);
    expect(elementos[0].cotizacion).toMatchObject({ estado: "calculado" });
  });
});
