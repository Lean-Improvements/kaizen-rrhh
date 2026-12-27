"""Genera documentos de RRHH inventados para probar la receta «analizar-documento» (Analizar documentos).

Todo es ficticio: empresas, personas, DNI, números de afiliación y fechas. Deja en
datos/sinteticos/procesos/documentos-varios/ un contrato, una prórroga, un parte de baja, un certificado
de empresa, un justificante y un PDF escaneado sin texto (debe quedar para lectura manual), en texto,
Word y PDF. Sirven para ver que Claude identifica el tipo, extrae campos y fechas con cita y señala los
datos sensibles (salud) sin copiarlos.

Uso: python3 datos/sinteticos/generar_documentos_demo.py [carpeta de entrada de Kaizen RRHH]
Con la carpeta de entrada como argumento, copia además los documentos a <entrada>/documentos-varios
si esa carpeta no existe ya.
"""
import os
import pathlib
import shutil
import sys
import time

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
from generar_procesos_demo import docx, pdf  # noqa: E402  mismo formato de Word y PDF que los CV de demo

REPO = pathlib.Path(__file__).resolve().parents[2]
CARPETA = REPO / "datos/sinteticos/procesos/documentos-varios"
NOMBRE = "documentos-varios"

DOCUMENTOS = {
    "contrato-indefinido.docx": """CONTRATO DE TRABAJO INDEFINIDO A TIEMPO COMPLETO
Empresa: TALLERES FICTICIOS DEL MONCAYO SL · CIF B00000001 · CCC 50100000001
Trabajador/a: NURIA PASCUAL OLIVER
DNI 12345678Z · Nº afiliación: 50/10203040/11

CLÁUSULAS
Primera. La persona trabajadora prestará sus servicios como Oficial administrativa, grupo profesional 5, en el centro de trabajo de Zaragoza.
Segunda. La jornada será de 40 horas semanales, de lunes a viernes, en horario de 8:00 a 16:00.
Tercera. El contrato se concierta por tiempo indefinido y comenzará el 2 de marzo de 2026.
Cuarta. Se establece un periodo de prueba de dos meses.
Quinta. La retribución bruta anual será de 24.500,00 euros, distribuida en catorce pagas.
Sexta. Las vacaciones serán de 30 días naturales al año.
Séptima. En lo no previsto se estará al Convenio Colectivo del Sector del Metal de la provincia de Zaragoza.

En Zaragoza, a 27 de febrero de 2026.
Firmado: la empresa y la persona trabajadora.
""",
    "prorroga-contrato-temporal.pdf": """PRÓRROGA DE CONTRATO DE TRABAJO DE DURACIÓN DETERMINADA
Empresa: DISTRIBUCIONES FICTICIAS DEL EBRO SL · CIF B00000002
Trabajador/a: ALBERTO REY CASTAÑO
DNI 23456789D

Las partes acuerdan prorrogar el contrato por circunstancias de la producción firmado el 1 de octubre de 2025.
Categoría: Auxiliar administrativo. Jornada: 30 horas semanales.
Duración de la prórroga: desde el 1 de abril de 2026 hasta el 30 de junio de 2026.
Al término de la prórroga el contrato se extinguirá salvo que las partes acuerden otra cosa conforme a la normativa vigente.

En Zaragoza, a 20 de marzo de 2026.
""",
    "parte-de-baja.txt": """PARTE MÉDICO DE BAJA POR INCAPACIDAD TEMPORAL (copia para la empresa)
Servicio Público de Salud (documento ficticio de demostración)
Trabajador/a: JAVIER MUR LACASA
DNI 45678901G · Nº afiliación: 50/40506070/44
Empresa: CONSTRUCCIONES FICTICIAS DEL JALON SL

Contingencia: enfermedad común.
Fecha de la baja: 9 de marzo de 2026.
Duración estimada del proceso: 15 días naturales.
Fecha de la próxima revisión médica: 16 de marzo de 2026.
La copia para la empresa no incluye el diagnóstico.

Facultativo: Centro de Salud Ficticio Delicias (Zaragoza).
""",
    "certificado-de-empresa.docx": """CERTIFICADO DE EMPRESA
Empresa: GESTORIA FICTICIA DEL HUERVA SL · CIF B00000005 · CCC 50100000005
Trabajador/a: ELENA BURILLO PEÑA
DNI 56789012B

La empresa certifica que la persona trabajadora ha prestado servicios con la categoría de Jefa administrativa, grupo de cotización 03.
Fecha de inicio de la relación laboral: 15 de enero de 2019.
Fecha de baja en la empresa: 31 de marzo de 2026.
Causa de la extinción: finalización del contrato por voluntad de la trabajadora.
Días de vacaciones retribuidas y no disfrutadas: 6.

En Zaragoza, a 31 de marzo de 2026.
""",
    "justificante-asistencia.txt": """JUSTIFICANTE DE ASISTENCIA
Academia de Idiomas Ficticia Ebro (documento ficticio de demostración)
Trabajador/a: LAURA GIMENO SANZ
DNI 34567890V

Se hace constar que la persona trabajadora indicada ha asistido al examen oficial de inglés nivel C1 celebrado el 14 de marzo de 2026, de 9:00 a 13:30.
Este justificante se expide a petición de la persona interesada para su presentación en la empresa INGENIERIA FICTICIA ARAGONESA SA.

En Zaragoza, a 14 de marzo de 2026.
""",
    "documento-escaneado.pdf": None,
}


def generar(carpeta):
    carpeta.mkdir(parents=True, exist_ok=True)
    base = time.time() - 2 * 86400
    for i, (nombre, texto) in enumerate(DOCUMENTOS.items()):
        ruta = carpeta / nombre
        lineas = texto.strip().splitlines() if texto else []
        if nombre.endswith(".pdf"):
            ruta.write_bytes(pdf(lineas))
        elif nombre.endswith(".docx"):
            docx(lineas, ruta)
        else:
            ruta.write_text(texto, encoding="utf-8")
        os.utime(ruta, (base + i * 3600, base + i * 3600))
    print(f"{carpeta}: {len(DOCUMENTOS)} documentos")


def main():
    generar(CARPETA)
    if len(sys.argv) > 1:
        destino = pathlib.Path(sys.argv[1]).expanduser() / NOMBRE
        if destino.exists() and any(destino.iterdir()):
            print(f"Ya existe {destino}: no la toco")
        else:
            shutil.copytree(CARPETA, destino, copy_function=shutil.copy2)
            print(f"Copiados a {destino}")


if __name__ == "__main__":
    sys.exit(main())
