/**
 * Calculadora de cotizaciones (principio 4: el código calcula).
 *
 * Cada caso está calculado a mano con los tipos de la Orden PJC/297/2026 (datos/normativa/cotizacion/2026.yaml):
 * cuota = base × tipo / 100, redondeada a céntimos con la mitad hacia arriba. Al lado va la cuenta sin redondear.
 */
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { parse } from "yaml";
import {
  calcularCotizacion, cargarTablaCotizacion, clasificarContrato, compararConNomina, cuota,
  validarTabla, type Calculo, type DatosNomina, type LineaCalculo,
} from "../src/cotizacion";
import { REPO } from "./ayuda";

const NORMATIVA = join(REPO, "datos/normativa");
const TABLA = cargarTablaCotizacion(NORMATIVA, "2026-03");

const nomina = (d: Partial<DatosNomina>): DatosNomina => ({
  periodo: "2026-03", grupo: 5, dias: 30, base_cc: 2000, base_cp: 2000, contrato: "Indefinido a tiempo completo", ...d,
});

/** [cuota empresa, cuota trabajador] de un concepto calculado. */
function cuotas(c: Calculo, concepto: LineaCalculo["concepto"]): [number, number] | string {
  const l = c.lineas.find((x) => x.concepto === concepto);
  if (!l) return "no aparece";
  return l.estado === "calculado" ? [l.cuota_empresa, l.cuota_trabajador] : `no calculable: ${l.motivo}`;
}

describe("tabla oficial de 2026", () => {
  it("lleva su fuente y avisa de que falta la revisión humana", () => {
    expect(TABLA.boe).toBe("BOE-A-2026-7296");
    expect(TABLA.url).toBe("https://www.boe.es/buscar/act.php?id=BOE-A-2026-7296");
    expect(calcularCotizacion(nomina({}), TABLA).fuente).toMatchObject({ boe: "BOE-A-2026-7296", revisada: false });
  });

  it("tiene los tipos de la orden (arts. 4, 16 y 33)", () => {
    expect(TABLA.tipos.contingencias_comunes).toMatchObject({ empresa: 23.6, trabajador: 4.7, total: 28.3 });
    expect(TABLA.tipos.mei).toMatchObject({ empresa: 0.75, trabajador: 0.15, total: 0.9 });
    expect(TABLA.tipos.desempleo.indefinido).toMatchObject({ empresa: 5.5, trabajador: 1.55 });
    expect(TABLA.tipos.desempleo.duracion_determinada).toMatchObject({ empresa: 6.7, trabajador: 1.6 });
    expect(TABLA.bases.tope_maximo_mensual).toBe(5101.2);
    expect(Object.keys(TABLA.bases.grupos)).toHaveLength(11);
  });

  it("no acepta periodos fuera de su vigencia ni años sin tabla", () => {
    expect(() => cargarTablaCotizacion(NORMATIVA, "2025-12")).toThrow(/No hay tabla/);
    expect(() => cargarTablaCotizacion(NORMATIVA, "2026-13")).toThrow(/Periodo no válido/);
  });

  it("rechaza una tabla en la que empresa + trabajador no da el total", () => {
    const datos = parse(readFileSync(join(NORMATIVA, "cotizacion/2026.yaml"), "utf8"));
    datos.tipos.mei.trabajador = 0.16;
    expect(() => validarTabla(datos)).toThrow(/mei/);
  });
});

describe("redondeo a céntimos, mitad hacia arriba", () => {
  it("sin errores de coma flotante", () => {
    expect(cuota(1957.45, 0.1)).toBe(1.96); // 1,95745 → 1,96 (la mitad sube)
    expect(cuota(1837.45, 4.7)).toBe(86.36); // 86,36015
    expect(cuota(1837.45, 0.75)).toBe(13.78); // 13,780875
    expect(cuota(1957.45, 0.2)).toBe(3.91); // 3,9149
  });
});

describe("caso 1: grupo 5, indefinido, mes completo, bases de 2.000,00 €", () => {
  const c = calcularCotizacion(nomina({}), TABLA);
  it("calcula cada concepto", () => {
    expect(cuotas(c, "contingencias_comunes")).toEqual([472, 94]); // 2000 × 23,60 % y × 4,70 %
    expect(cuotas(c, "mei")).toEqual([15, 3]); // × 0,75 % y × 0,15 %
    expect(cuotas(c, "desempleo")).toEqual([110, 31]); // × 5,50 % y × 1,55 % (indefinido)
    expect(cuotas(c, "fogasa")).toEqual([4, 0]); // × 0,20 %, solo empresa
    expect(cuotas(c, "formacion_profesional")).toEqual([12, 2]); // × 0,60 % y × 0,10 %
  });
  it("suma 613,00 € de empresa y 130,00 € de trabajador, sin avisos", () => {
    expect(c).toMatchObject({ total_empresa: 613, total_trabajador: 130, completo: true, avisos: [] });
  });
});

describe("caso 2: grupo 7, temporal, bases distintas, horas extra y redondeos", () => {
  const c = calcularCotizacion(nomina({ grupo: 7, base_cc: 1837.45, base_cp: 1957.45, contrato: "Temporal por circunstancias de la producción", horas_extra_resto: 120 }), TABLA);
  it("aplica cada tipo a su base", () => {
    expect(cuotas(c, "contingencias_comunes")).toEqual([433.64, 86.36]); // 433,6382 y 86,36015, sobre la base CC
    expect(cuotas(c, "mei")).toEqual([13.78, 2.76]); // 13,780875 y 2,756175, sobre la base CC
    expect(cuotas(c, "desempleo")).toEqual([131.15, 31.32]); // 131,14915 y 31,3192: 6,70 % y 1,60 % sobre la base CP
    expect(cuotas(c, "fogasa")).toEqual([3.91, 0]); // 3,9149
    expect(cuotas(c, "formacion_profesional")).toEqual([11.74, 1.96]); // 11,7447 y 1,95745
    expect(cuotas(c, "horas_extra_resto")).toEqual([28.32, 5.64]); // 120 × 23,60 % y × 4,70 % (art. 5)
  });
  it("suma 622,54 € de empresa y 128,04 € de trabajador", () => {
    expect(c).toMatchObject({ total_empresa: 622.54, total_trabajador: 128.04, completo: true });
  });
});

describe("horas extraordinarias de fuerza mayor", () => {
  it("cotizan al 12,00 % y al 2,00 % (art. 5)", () => {
    expect(cuotas(calcularCotizacion(nomina({ horas_extra_fuerza_mayor: 85.5 }), TABLA), "horas_extra_fuerza_mayor")).toEqual([10.26, 1.71]);
  });
});

describe("cotización adicional de solidaridad (art. 17)", () => {
  it("reparte la parte que supera la base máxima en sus tres tramos", () => {
    const c = calcularCotizacion(nomina({ grupo: 1, base_cc: 5101.2, base_cp: 5101.2, retribucion_total: 8000 }), TABLA);
    expect(cuotas(c, "solidaridad_tramo_1")).toEqual([4.9, 0.97]); // 5611,32 − 5101,20 = 510,12 × 0,96 % y × 0,19 %
    expect(cuotas(c, "solidaridad_tramo_2")).toEqual([21.22, 4.29]); // 7651,80 − 5611,32 = 2040,48 × 1,04 % y × 0,21 %
    expect(cuotas(c, "solidaridad_tramo_3")).toEqual([4.25, 0.84]); // 8000 − 7651,80 = 348,20 × 1,22 % y × 0,24 %
  });
  it("no aparece si la retribución no supera la base máxima", () => {
    const c = calcularCotizacion(nomina({ retribucion_total: 3000 }), TABLA);
    expect(c.lineas.some((l) => l.concepto.startsWith("solidaridad"))).toBe(false);
  });
});

describe("bandas de base por grupo (art. 3): solo avisan, nunca corrigen la base", () => {
  it("avisa si la base está por debajo de la mínima, y calcula con la base de la nómina", () => {
    const c = calcularCotizacion(nomina({ grupo: 1, base_cc: 1800 }), TABLA);
    expect(c.avisos.join(" ")).toMatch(/por debajo de la mínima del grupo 1 \(1\.989,30 €/);
    expect(cuotas(c, "contingencias_comunes")).toEqual([424.8, 84.6]); // 1800 × 23,60 % y × 4,70 %
  });
  it("avisa si la base supera la máxima", () => {
    expect(calcularCotizacion(nomina({ base_cc: 5200, base_cp: 5200 }), TABLA).avisos.join(" ")).toMatch(/por encima de la máxima.*supera el tope máximo/);
  });
  it("en los grupos 8 a 11 la banda es diaria: 47,48 € y 170,04 € por día", () => {
    expect(calcularCotizacion(nomina({ grupo: 9, dias: 31, base_cc: 1500 }), TABLA).avisos).toEqual([]); // banda 1.471,88 – 5.271,24
    expect(calcularCotizacion(nomina({ grupo: 9, dias: 31, base_cc: 1400 }), TABLA).avisos.join(" ")).toMatch(/1\.471,88 €/);
  });
  it("con un mes incompleto no comprueba la banda mensual y lo dice", () => {
    expect(calcularCotizacion(nomina({ dias: 15, base_cc: 700 }), TABLA).avisos.join(" ")).toMatch(/15 días cotizados/);
  });
});

describe("tipo de contrato (art. 33.2.a)", () => {
  for (const [texto, tipo] of [
    ["Indefinido a tiempo completo", "indefinido"],
    ["CONTRATO FIJO DISCONTINUO", "indefinido"],
    ["Temporal de relevo", "indefinido"], // el relevo lleva el tipo de indefinido aunque sea temporal
    ["Sustitución de persona trabajadora", "indefinido"],
    ["Formativo para la obtención de la práctica profesional", "indefinido"],
    ["Duración determinada por circunstancias de la producción", "duracion_determinada"],
    ["Eventual", "duracion_determinada"],
    ["Transformación de temporal en indefinido", "indefinido"],
    ["Obra o servicio", "duracion_determinada"],
    ["Ordinario", null],
    ["", null],
  ] as const)
    it(`«${texto}» → ${tipo}`, () => expect(clasificarContrato(texto)).toBe(tipo));
});

describe("datos que faltan: «no calculable» con su motivo, nunca un cálculo inventado", () => {
  it("sin base de contingencias profesionales no calcula desempleo, FOGASA ni FP", () => {
    const c = calcularCotizacion(nomina({ base_cp: null }), TABLA);
    expect(cuotas(c, "desempleo")).toBe("no calculable: Falta la base de contingencias profesionales");
    expect(cuotas(c, "contingencias_comunes")).toEqual([472, 94]);
    expect(c.completo).toBe(false);
    expect(c.total_empresa).toBe(487); // solo lo calculado: 472 + 15
  });
  it("con un contrato que no se entiende, el desempleo queda sin calcular", () => {
    expect(cuotas(calcularCotizacion(nomina({ contrato: "Ordinario" }), TABLA), "desempleo")).toMatch(/no calculable: .*«Ordinario»/);
  });
});

describe("comparación con la nómina", () => {
  const c = calcularCotizacion(nomina({}), TABLA);
  it("marca para revisar lo que no coincide, con la diferencia, y no decide nada más", () => {
    const filas = compararConNomina(c, {
      contingencias_comunes: { trabajador: 94 },
      desempleo: { trabajador: 32.1 }, // error intencionado: debería ser 31,00
      formacion_profesional: { trabajador: 2.01 },
      mei: { trabajador: 3 },
    });
    const fila = (concepto: string, parte = "trabajador") => filas.find((f) => f.concepto === concepto && f.parte === parte);
    expect(fila("contingencias_comunes")).toMatchObject({ estado: "cuadra", diferencia: 0 });
    expect(fila("desempleo")).toMatchObject({ estado: "revisar", calculado: 31, nomina: 32.1, diferencia: 1.1 });
    expect(fila("formacion_profesional")).toMatchObject({ estado: "revisar", nota: expect.stringMatching(/redondeo/) });
    expect(fila("contingencias_comunes", "empresa")).toMatchObject({ estado: "no_figura" });
    expect(fila("fogasa", "trabajador")).toBeUndefined(); // no existe cuota de FOGASA del trabajador
  });
});
