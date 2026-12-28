import { describe, expect, it } from "vitest";
import type { Elemento, FilaComparacion, RevisionCotizacion } from "./tipos";
import { avisoVisible, citaDeFila, csv, detalleCalculo, diferencia, estadoFicha, euros, filasVisibles, filtrar, fuentesCotizacion, ocultar, porcentaje, rangoCita, resumenInforme, segmentosDocumento, textoResumen } from "./util";

const el = (orden: number, tecnologias: string[]): Elemento => ({
  id: `doc-${orden}`, orden, llegada: `2026-11-1${orden}T09:00:00Z`, fichero: `cv-${orden}.txt`,
  nombre: `Persona ${orden}`, pii: [`Persona ${orden}`], cv: `Persona ${orden}\nSabe ${tecnologias.join(", ")}`,
  estado_proceso: "ok", motivo: "", salida: { hechos: { tecnologias } },
});
const elementos = [el(1, ["Java"]), el(2, ["Python", "FastAPI"]), el(3, ["Python"])];
const facetas = [{ ruta: "hechos.tecnologias", etiqueta: "Menciona:" }];

describe("avisos de la entrada", () => {
  it("en modo ciego no enseñan el nombre del fichero, que suele ser el de la persona", () => {
    const docs = [{ ...elementos[0], fichero: "Ana.pdf" }, { ...elementos[1], fichero: "CV Ana.pdf" }];
    expect(avisoVisible("CV Ana.pdf: casi no tiene texto", docs, "Candidatura", true)).toBe("Candidatura 02: casi no tiene texto");
    expect(avisoVisible("CV Ana.pdf: casi no tiene texto", docs, "Candidatura", false)).toContain("Ana");
    expect(avisoVisible("oferta.md: se toma como la oferta", docs, "Candidatura", true)).toBe("oferta.md: se toma como la oferta");
  });
});

describe("filtrar", () => {
  it("mantiene el orden de llegada", () => {
    const r = filtrar(elementos, { q: "", facetas: { "hechos.tecnologias": ["Python"] }, estado: "*" }, facetas, {});
    expect(r.map((e) => e.orden)).toEqual([2, 3]);
  });
  it("sin filtros no oculta nada", () => {
    expect(filtrar(elementos, { q: "", facetas: {}, estado: "*" }, facetas, {})).toHaveLength(3);
  });
  it("busca sin tildes ni mayúsculas", () => {
    expect(filtrar(elementos, { q: "FASTAPI", facetas: {}, estado: "*" }, facetas, {})).toHaveLength(1);
  });
});

describe("modo ciego", () => {
  it("oculta los datos personales", () => {
    const s = ocultar("Hola Persona 1, Persona 1", ["Persona 1"], true);
    expect(s.filter((x) => x.oculto)).toHaveLength(2);
  });
  it("no oculta nada si está desactivado", () => {
    expect(ocultar("Persona 1", ["Persona 1"], false)).toEqual([{ texto: "Persona 1", marca: false }]);
  });
  it("el CSV no lleva nombres en modo ciego", () => {
    expect(csv(elementos, {}, true)).not.toContain("Persona");
    expect(csv(elementos, {}, true)).not.toContain("cv-1.txt"); // el fichero suele llevar el nombre
  });
  it("tacha palabras completas, no trozos de otra", () => {
    expect(ocultar("Ana, Analista", ["Ana"], true).filter((s) => s.oculto).map((s) => s.texto)).toEqual(["Ana"]);
  });
  it("el CSV no puede llevar fórmulas", () => {
    expect(csv([{ ...elementos[0], fichero: "=1+1.txt" }], {}, false)).toContain(`"'=1+1.txt"`);
  });
});

describe("citas", () => {
  it("encuentra la cita aunque cambien los espacios", () => {
    expect(rangoCita("Diseñé la API\nen FastAPI.", "diseñé la API en FastAPI")).toEqual([0, 24]);
  });
  it("encuentra la cita aunque cambien las comillas y los guiones", () => {
    expect(rangoCita("Ponente: «Tests – integración»", '"Tests - integración"')).toEqual([9, 30]);
  });
  it("resalta la cita en el documento", () => {
    expect(segmentosDocumento("a b c", "b", [], false).find((s) => s.marca)?.texto).toBe("b");
  });
});

describe("revisión de cotizaciones", () => {
  const FUENTE = { norma: "Orden PJC/297/2026, de 30 de marzo, por la que…", boe: "BOE-A-2026-7296", url: "https://www.boe.es/buscar/act.php?id=BOE-A-2026-7296", revisada: false, redondeo: "céntimos" };
  const fila = (concepto: string, parte: "trabajador" | "empresa", calculado: number | null, nomina: number | null, estado: FilaComparacion["estado"]): FilaComparacion =>
    ({ concepto, parte, calculado, nomina, diferencia: calculado != null && nomina != null ? Math.round((nomina - calculado) * 100) / 100 : null, estado, nota: "" });
  const COTIZACION: RevisionCotizacion = {
    estado: "calculado", motivo: "",
    filas: [fila("contingencias_comunes", "trabajador", 94, 94, "cuadra"), fila("desempleo", "trabajador", 31, 32, "revisar"), fila("fogasa", "empresa", 4, null, "no_figura")],
    calculo: {
      lineas: [
        { concepto: "contingencias_comunes", estado: "calculado", base: 2000, tipo_empresa: 23.6, tipo_trabajador: 4.7, articulo: "4.a" },
        { concepto: "desempleo", estado: "calculado", base: 2000, tipo_empresa: 5.5, tipo_trabajador: 1.55, articulo: "33.2.a).1.º" },
      ],
      fuente: FUENTE,
    },
    notas: [], resumen: { cuadra: 1, revisar: 1, no_calculable: 0, no_figura: 1 },
  };
  const SALIDA = { cuotas_trabajador: [{ concepto: "desempleo", importe: 32, cita: "Desempleo 2.000,00 1,60 32,00" }], cuotas_empresa: [] };
  const nomina = (orden: number, cotizacion: RevisionCotizacion | null): Elemento => ({ ...el(orden, []), salida: SALIDA, cotizacion });

  it("formatea importes en español, con miles aunque tengan cuatro cifras", () => {
    expect(euros(1989.3)).toBe("1.989,30 €");
    expect(euros(5101.2)).toBe("5.101,20 €");
    expect(euros(null)).toBe("—");
    expect(porcentaje(4.7)).toBe("4,70 %");
    expect(diferencia(1)).toBe("+1,00 €");
    expect(diferencia(-0.01)).toBe("−0,01 €");
  });

  it("enlaza cada fila con la línea literal de la nómina", () => {
    expect(citaDeFila(SALIDA, COTIZACION.filas[1])).toBe("Desempleo 2.000,00 1,60 32,00");
    expect(citaDeFila(SALIDA, COTIZACION.filas[0])).toBeNull();
  });

  it("explica cómo ha calculado el código cada cuota", () => {
    expect(detalleCalculo(COTIZACION, COTIZACION.filas[1])).toBe("2.000,00 € × 1,55 % · art. 33.2.a).1.º");
    expect(detalleCalculo(COTIZACION, fila("contingencias_comunes", "empresa", 472, null, "no_figura"))).toBe("2.000,00 € × 23,60 % · art. 4.a");
  });

  it("resume cada nómina sin valorar", () => {
    expect(textoResumen(COTIZACION)).toBe("1 cuadra · 1 para revisar · 1 no figura en la nómina");
    expect(textoResumen({ ...COTIZACION, estado: "no_calculable", motivo: "No hay tabla de cotización para 2025" })).toBe("No calculable: No hay tabla de cotización para 2025");
  });

  it("lista una vez cada norma usada", () => {
    expect(fuentesCotizacion([nomina(1, COTIZACION), nomina(2, COTIZACION), el(3, [])])).toEqual([FUENTE]);
  });

  it("el CSV añade la columna de cotización solo si hay nóminas", () => {
    expect(csv([nomina(1, COTIZACION)], {}, false).split("\r\n")[1]).toContain("1 para revisar");
    expect(csv(elementos, {}, false)).not.toContain("cotizacion");
  });
});

describe("estado de cada ficha y ficha de control", () => {
  const base = el(1, []);
  const fila = (parte: "trabajador" | "empresa", estado: FilaComparacion["estado"], concepto = "mei"): FilaComparacion =>
    ({ concepto, parte, calculado: 3, nomina: estado === "no_figura" ? null : 3, diferencia: null, estado, nota: "" });
  const cot = (revisar: number, estado: "calculado" | "no_calculable" = "calculado", filas = [fila("trabajador", "cuadra")], avisos: string[] = []): RevisionCotizacion =>
    ({ estado, motivo: "", filas, calculo: { lineas: [], avisos, fuente: { norma: "", boe: "", url: "", revisada: false, redondeo: "" } }, notas: [], resumen: { cuadra: 3, revisar, no_calculable: 0, no_figura: 0 } });

  it("no dice «Todo cuadra» si falta una cuota, no hay nada que comparar o el cálculo trae avisos", () => {
    const con = (filas: FilaComparacion[], avisos: string[] = []) => estadoFicha({ ...base, cotizacion: cot(0, "calculado", filas, avisos) });
    expect(con([])).toEqual({ tono: "aviso", texto: "Sin cuotas que comparar" });
    expect(con([fila("trabajador", "cuadra"), fila("trabajador", "no_figura", "desempleo")])).toEqual({ tono: "aviso", texto: "Falta 1 cuota en la nómina" });
    expect(con([fila("trabajador", "cuadra")], ["Base por debajo de la mínima"]).tono).toBe("aviso");
    // Una nómina que no muestra la parte de la empresa es lo normal; si muestra solo algunas cuotas, falta el resto.
    expect(con([fila("trabajador", "cuadra"), fila("empresa", "no_figura")]).tono).toBe("cuadra");
    expect(con([fila("trabajador", "cuadra"), fila("empresa", "cuadra"), fila("empresa", "no_figura", "fogasa")]).tono).toBe("aviso");
  });

  it("enseña la cuota que falta de la persona trabajadora", () => {
    expect(filasVisibles(cot(0, "calculado", [fila("trabajador", "no_figura"), fila("empresa", "no_figura")])).map((f) => f.parte)).toEqual(["trabajador"]);
  });


  it("dice de un vistazo qué pasa con cada documento, sin valorar a nadie", () => {
    expect(estadoFicha(base)).toEqual({ tono: "leido", texto: "Leído" });
    expect(estadoFicha({ ...base, estado_proceso: "error" })).toEqual({ tono: "manual", texto: "Lectura manual" });
    expect(estadoFicha({ ...base, alertas: ["x"] }).tono).toBe("aviso");
    expect(estadoFicha({ ...base, cotizacion: cot(0) })).toEqual({ tono: "cuadra", texto: "Todo cuadra" });
    expect(estadoFicha({ ...base, cotizacion: cot(2) })).toEqual({ tono: "revisar", texto: "2 conceptos para revisar" });
    expect(estadoFicha({ ...base, cotizacion: cot(0, "no_calculable") }).texto).toBe("Sin calcular");
  });

  it("cuenta lo que hay que mirar", () => {
    const r = resumenInforme([{ ...base, cotizacion: cot(1) }, { ...el(2, []), cotizacion: cot(0) }, { ...el(3, []), estado_proceso: "error" }]);
    expect(r).toMatchObject({ total: 3, leidos: 2, manual: 1, nominas: 2, paraRevisar: 1, cuadran: 1, sinConfirmar: 0 });
  });
});
