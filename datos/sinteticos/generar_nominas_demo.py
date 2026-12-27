"""Genera nóminas inventadas para probar la receta «revisar-cotizacion» (fase 2).

Todo es ficticio: empresas, personas, DNI, números de afiliación e IBAN. Periodo: marzo de 2026.

Qué deja:
- datos/sinteticos/procesos/nominas/: 6 nóminas en texto, Word y PDF, y una escaneada sin texto
  (debe quedar para lectura manual).
- datos/sinteticos/resultados/revisar-cotizacion.json: lo que debería devolver un lector bien hecho
  (datos copiados con su cita literal, nada calculado), para los tests.
- datos/sinteticos/esperado/revisar-cotizacion.json: los errores puestos a propósito, con el importe
  correcto calculado a mano. El código tiene que marcarlos como «revisar» y nada más.

Las cuotas correctas se calculan aquí con Decimal y los tipos de la Orden PJC/297/2026 copiados a mano:
a propósito no se usa la calculadora del servidor, para que los tests la comprueben de verdad.

Uso: python3 datos/sinteticos/generar_nominas_demo.py [carpeta de entrada de Kaizen RRHH]
Con la carpeta de entrada como argumento, copia además las nóminas a <entrada>/nominas-marzo-2026
si esa carpeta no existe ya.
"""
import json
import os
import pathlib
import shutil
import sys
import time
from decimal import ROUND_HALF_UP, Decimal as D

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
from generar_procesos_demo import docx, pdf  # noqa: E402  mismo formato de Word y PDF que los CV de demo

REPO = pathlib.Path(__file__).resolve().parents[2]
SINTETICOS = REPO / "datos/sinteticos"
CARPETA = SINTETICOS / "procesos/nominas"
NOMBRE_ENTRADA = "nominas-marzo-2026"

# Tipos de la Orden PJC/297/2026 (BOE-A-2026-7296), régimen general: (empresa, trabajador) en %.
TIPOS = {
    "cc": (D("23.60"), D("4.70")),            # art. 4.a
    "mei": (D("0.75"), D("0.15")),            # art. 16
    "desempleo_indefinido": (D("5.50"), D("1.55")),   # art. 33.2.a).1.º (también relevo)
    "desempleo_temporal": (D("6.70"), D("1.60")),     # art. 33.2.a).2.º
    "fogasa": (D("0.20"), D("0")),            # art. 33.2.b
    "fp": (D("0.60"), D("0.10")),             # art. 33.2.c
    "he_resto": (D("23.60"), D("4.70")),      # art. 5
}
TOPE = D("5101.20")
SOLIDARIDAD = [(D("5611.32"), D("0.96"), D("0.19")), (D("7651.80"), D("1.04"), D("0.21")), (None, D("1.22"), D("0.24"))]  # art. 17.1


def cuota(base, tipo):
    return (D(base) * D(tipo) / 100).quantize(D("0.01"), ROUND_HALF_UP)


def es(n):
    """2000 → «2.000,00»."""
    entera, dec = f"{D(n):.2f}".split(".")
    return f"{int(entera):,}".replace(",", ".") + "," + dec


def pct(t):
    return f"{D(t):.2f}".replace(".", ",")


def solidaridad(retribucion, parte):
    """Suma de los tramos (cada tramo redondeado), como hace la calculadora: parte 1 = empresa, 2 = trabajador."""
    total, anterior = D(0), TOPE
    for hasta, *tipos in SOLIDARIDAD:
        limite = retribucion if hasta is None else min(retribucion, hasta)
        if limite > anterior:
            total += cuota(limite - anterior, tipos[parte - 1])
        if hasta is not None:
            anterior = hasta
    return total


# --- las nóminas -----------------------------------------------------------------------------------
# errores: concepto → (tipo que pone la nómina, parte). Son errores realistas puestos a propósito.
NOMINAS = [
    dict(fichero="nomina-01.txt", empresa="TALLERES FICTICIOS DEL MONCAYO SL", cif="B00000001", ccc="50100000001",
         persona="NURIA PASCUAL OLIVER", dni="12345678Z", naf="50/10203040/11", iban="ES00 0000 0001 1111 2222 3333",
         categoria="Oficial administrativa", grupo=5, contrato="Indefinido tiempo completo", desempleo="indefinido", dias=30,
         devengos=[("Salario base", "1750.00"), ("Prorrata pagas extra", "250.00")], horas_extra=None,
         base_cc="2000.00", base_cp="2000.00", irpf="12.00", empresa_visible=False, errores={}),
    dict(fichero="nomina-02.docx", empresa="DISTRIBUCIONES FICTICIAS DEL EBRO SL", cif="B00000002", ccc="50100000002",
         persona="ALBERTO REY CASTAÑO", dni="23456789D", naf="50/20304050/22", iban="ES00 0000 0002 4444 5555 6666",
         categoria="Auxiliar administrativo", grupo=7, contrato="Temporal por circunstancias de la producción", desempleo="temporal", dias=30,
         devengos=[("Salario base", "1600.00"), ("Prorrata pagas extra", "233.33")], horas_extra="120.00",
         base_cc="1833.33", base_cp="1953.33", irpf="9.00", empresa_visible=False, errores={}),
    dict(fichero="nomina-03.pdf", empresa="INGENIERIA FICTICIA ARAGONESA SA", cif="A00000003", ccc="50100000003",
         persona="LAURA GIMENO SANZ", dni="34567890V", naf="50/30405060/33", iban="ES00 0000 0003 7777 8888 9999",
         categoria="Ingeniera de proyectos", grupo=1, contrato="Indefinido tiempo completo", desempleo="indefinido", dias=30,
         devengos=[("Salario base", "5300.00"), ("Prorrata pagas extra", "900.00")], horas_extra=None,
         base_cc="5101.20", base_cp="5101.20", irpf="28.00", empresa_visible=True, errores={}),
    # Error: un contrato de relevo cotiza el desempleo como indefinido (1,55 %), pero la nómina aplica el de temporal (1,60 %).
    dict(fichero="nomina-04.txt", empresa="CONSTRUCCIONES FICTICIAS DEL JALON SL", cif="B00000004", ccc="50100000004",
         persona="JAVIER MUR LACASA", dni="45678901G", naf="50/40506070/44", iban="ES00 0000 0004 1212 3434 5656",
         categoria="Oficial de tercera", grupo=9, contrato="Contrato de relevo", desempleo="indefinido", dias=31,
         devengos=[("Salario base", "1500.00"), ("Prorrata pagas extra", "200.00")], horas_extra=None,
         base_cc="1700.00", base_cp="1700.00", irpf="10.00", empresa_visible=False,
         errores={("desempleo", "trabajador"): "1.60"}),
    # Error: la nómina sigue con el MEI de 2025 (0,67 % y 0,13 %) en vez del de 2026 (0,75 % y 0,15 %).
    dict(fichero="nomina-05.docx", empresa="GESTORIA FICTICIA DEL HUERVA SL", cif="B00000005", ccc="50100000005",
         persona="ELENA BURILLO PEÑA", dni="56789012B", naf="50/50607080/55", iban="ES00 0000 0005 7878 9090 1212",
         categoria="Jefa administrativa", grupo=3, contrato="Indefinido tiempo completo", desempleo="indefinido", dias=30,
         devengos=[("Salario base", "2150.00"), ("Prorrata pagas extra", "300.00")], horas_extra=None,
         base_cc="2450.00", base_cp="2450.00", irpf="15.00", empresa_visible=True,
         errores={("mei", "trabajador"): "0.13", ("mei", "empresa"): "0.67"}),
]
ESCANEADA = "nomina-06-escaneada.pdf"

ETIQUETA = {"contingencias_comunes": "Contingencias comunes", "mei": "MEI", "desempleo": "Desempleo",
            "formacion_profesional": "Formación profesional", "fogasa": "FOGASA", "horas_extra_resto": "Horas extraordinarias",
            "solidaridad": "Cotización adicional solidaridad"}


def cuotas(n, parte):
    """Líneas de cuota (concepto, base, tipo, importe) de una parte: 1 = empresa, 2 = trabajador."""
    i = parte - 1
    nombre_parte = "empresa" if parte == 1 else "trabajador"
    clave_desempleo = f"desempleo_{n['desempleo']}"
    lineas = []
    for concepto, clave, base in [("contingencias_comunes", "cc", n["base_cc"]), ("mei", "mei", n["base_cc"]),
                                  ("desempleo", clave_desempleo, n["base_cp"]), ("formacion_profesional", "fp", n["base_cp"]),
                                  ("fogasa", "fogasa", n["base_cp"])]:
        tipo = D(n["errores"].get((concepto, nombre_parte), TIPOS[clave][i]))
        if tipo == 0:
            continue  # FOGASA del trabajador: no existe
        lineas.append((concepto, D(base), tipo, cuota(base, tipo)))
    if n["horas_extra"]:
        tipo = TIPOS["he_resto"][i]
        lineas.append(("horas_extra_resto", D(n["horas_extra"]), tipo, cuota(n["horas_extra"], tipo)))
    total = sum((D(x) for _, x in n["devengos"]), D(0)) + D(n["horas_extra"] or 0)
    if total > TOPE:
        lineas.append(("solidaridad", None, None, solidaridad(total, parte)))
    return lineas


def texto(n):
    total = sum((D(x) for _, x in n["devengos"]), D(0)) + D(n["horas_extra"] or 0)
    trabajador = cuotas(n, 2)
    irpf = cuota(total, n["irpf"])
    deducciones = sum((x[3] for x in trabajador), D(0)) + irpf
    l = [
        n["empresa"],
        f"CIF {n['cif']} · CCC {n['ccc']}",
        f"Trabajador/a: {n['persona']}",
        f"DNI {n['dni']} · Nº afiliación: {n['naf']}",
        f"Categoría: {n['categoria']} · Grupo cot.: {n['grupo']:02d}",
        f"Contrato: {n['contrato']}",
        f"Periodo: Marzo 2026 (del 01/03/2026 al 31/03/2026) · Días cotizados: {n['dias']}",
        "",
        "DEVENGOS",
        *[f"{c} {es(x)}" for c, x in n["devengos"]],
        *([f"Horas extraordinarias {es(n['horas_extra'])}"] if n["horas_extra"] else []),
        f"Total devengado {es(total)}",
        "",
        "DEDUCCIONES (base, tipo, importe)",
        *[f"{ETIQUETA[c]} {es(b)} {pct(t)} {es(x)}" if b is not None else f"{ETIQUETA[c]} {es(x)}" for c, b, t, x in trabajador],
        f"IRPF {es(total)} {pct(n['irpf'])} {es(irpf)}",
        f"Total deducciones {es(deducciones)}",
        f"Líquido a percibir {es(total - deducciones)}",
        "",
        "BASES DE COTIZACIÓN",
        f"Base contingencias comunes {es(n['base_cc'])}",
        f"Base AT y EP, desempleo, FP y FOGASA {es(n['base_cp'])}",
    ]
    if n["empresa_visible"]:
        l += ["", "APORTACIÓN DE LA EMPRESA (base, tipo, importe)",
              *[f"{ETIQUETA[c]} {es(b)} {pct(t)} {es(x)}" if b is not None else f"{ETIQUETA[c]} {es(x)}" for c, b, t, x in cuotas(n, 1)]]
    l += ["", f"IBAN: {n['iban']}"]
    return l, total


def resultado(n, lineas, total):
    """Lo que debería extraer un lector bien hecho: cada dato copiado con su línea literal."""
    def linea_con(fragmento):
        return next(x for x in lineas if fragmento in x)

    def cita(fragmento):
        # La cita es el fragmento literal; si está dentro de una línea más larga, se recorta a lo que importa.
        assert any(fragmento in x for x in lineas), fragmento
        return fragmento

    def cuotas_res(parte):
        out = []
        for c, b, t, x in cuotas(n, parte):
            texto_linea = f"{ETIQUETA[c]} {es(b)} {pct(t)} {es(x)}" if b is not None else f"{ETIQUETA[c]} {es(x)}"
            out.append({"concepto": c, "tipo_porcentaje": float(t) if t is not None else None, "importe": float(x), "cita": cita(texto_linea)})
        return out

    he = n["horas_extra"]
    return {
        "datos": {
            "periodo": {"valor": "2026-03", "cita": cita("Periodo: Marzo 2026")},
            "grupo_cotizacion": {"valor": n["grupo"], "cita": cita(f"Grupo cot.: {n['grupo']:02d}")},
            "dias_cotizados": {"valor": n["dias"], "cita": cita(f"Días cotizados: {n['dias']}")},
            "tipo_contrato": {"valor": n["contrato"], "cita": cita(f"Contrato: {n['contrato']}")},
            "base_contingencias_comunes": {"valor": float(D(n["base_cc"])), "cita": cita(f"Base contingencias comunes {es(n['base_cc'])}")},
            "base_contingencias_profesionales": {"valor": float(D(n["base_cp"])), "cita": cita(f"Base AT y EP, desempleo, FP y FOGASA {es(n['base_cp'])}")},
            "horas_extra_fuerza_mayor": {"valor": None, "cita": None},
            "horas_extra_resto": {"valor": float(D(he)), "cita": linea_con(f"Horas extraordinarias {es(he)}")} if he else {"valor": None, "cita": None},
            "retribucion_total": {"valor": float(total), "cita": cita(f"Total devengado {es(total)}")},
        },
        "cuotas_trabajador": cuotas_res(2),
        "cuotas_empresa": cuotas_res(1) if n["empresa_visible"] else [],
        "observaciones": [],
    }


# Importes correctos de los errores, calculados a mano (no con este script ni con la calculadora):
#   nómina 04: desempleo del trabajador 1.700,00 × 1,55 % = 26,35 (la nómina pone 1,60 % = 27,20)
#   nómina 05: MEI del trabajador 2.450,00 × 0,15 % = 3,675 → 3,68 (la nómina pone 0,13 % = 3,19)
#              MEI de la empresa  2.450,00 × 0,75 % = 18,375 → 18,38 (la nómina pone 0,67 % = 16,42)
ESPERADO = {
    "nomina-01.txt": [],
    "nomina-02.docx": [],
    "nomina-03.pdf": [],
    "nomina-04.txt": [{"concepto": "desempleo", "parte": "trabajador", "nomina": 27.20, "calculado": 26.35}],
    "nomina-05.docx": [{"concepto": "mei", "parte": "trabajador", "nomina": 3.19, "calculado": 3.68},
                       {"concepto": "mei", "parte": "empresa", "nomina": 16.42, "calculado": 18.38}],
}


def generar(carpeta):
    carpeta.mkdir(parents=True, exist_ok=True)
    salidas = {}
    base = time.time() - 3 * 86400
    for i, n in enumerate(NOMINAS):
        lineas, total = texto(n)
        ruta = carpeta / n["fichero"]
        if ruta.suffix == ".pdf":
            ruta.write_bytes(pdf(lineas))
        elif ruta.suffix == ".docx":
            docx(lineas, ruta)
        else:
            ruta.write_text("\n".join(lineas) + "\n", encoding="utf-8")
        os.utime(ruta, (base + i * 3600, base + i * 3600))
        salidas[n["fichero"]] = resultado(n, lineas, total)
    escaneada = carpeta / ESCANEADA
    escaneada.write_bytes(pdf([]))
    os.utime(escaneada, (base + len(NOMINAS) * 3600,) * 2)
    print(f"{carpeta}: {len(NOMINAS)} nóminas + 1 escaneada")
    return salidas


def main():
    salidas = generar(CARPETA)
    comun = {"nota": "Generado por datos/sinteticos/generar_nominas_demo.py. Datos inventados."}
    (SINTETICOS / "resultados/revisar-cotizacion.json").write_text(json.dumps({**comun, "salidas": salidas}, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    (SINTETICOS / "esperado/revisar-cotizacion.json").write_text(json.dumps({**comun, "revisar": ESPERADO}, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    if len(sys.argv) > 1:
        destino = pathlib.Path(sys.argv[1]).expanduser() / NOMBRE_ENTRADA
        if destino.exists() and any(destino.iterdir()):
            print(f"Ya existe {destino}: no la toco")
        else:
            shutil.copytree(CARPETA, destino, copy_function=shutil.copy2)
            print(f"Copiadas a {destino}")


if __name__ == "__main__":
    sys.exit(main())
