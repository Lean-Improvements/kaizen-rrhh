"""Genera CV sintéticos (inventados) para las ofertas de ejemplo de Kaizen RRHH.

Cada carpeta lleva su oferta.md y entre 6 y 7 CV, con casos que una lectura rápida suele perder
(experiencia relevante escondida, cambios de carrera, pausas, perfiles de otro sector) y varios
formatos: texto, Word (.docx), PDF y un PDF «escaneado» sin texto que debe quedar para lectura manual.
"""
import os
import pathlib
import shutil
import sys
import time
import zipfile
from xml.sax.saxutils import escape

# Uso: python3 datos/sinteticos/generar_procesos_demo.py [carpeta de entrada de Kaizen RRHH]
# Sin argumento solo regenera datos/sinteticos/procesos; con él, copia además los procesos a esa carpeta
# (por ejemplo ~/Documentos/kaizen-rrhh/entrada) sin tocar las que ya existan.
REPO = pathlib.Path(__file__).resolve().parents[2]
DESTINOS = [REPO / "datos/sinteticos/procesos"] + ([pathlib.Path(sys.argv[1]).expanduser()] if len(sys.argv) > 1 else [])

PROCESOS = {
    "tecnico-rrhh": ("tecnico-rrhh.md", {
        "cv-01.txt": """NURIA PASCUAL OLIVER
Técnica de selección · Zaragoza
nuria.pascual@correo-ficticio.es · 654 112 908

EXPERIENCIA
Técnica de selección — Tempora ETT (2021–actualidad)
- Selección de perfiles operativos para logística y alimentación: unas 300 incorporaciones al año.
- Entrevistas por competencias y pruebas prácticas en almacén.
- Coordinación con 12 clientes para planificar picos de campaña.

Auxiliar administrativa de RRHH — Conservas Moncayo (2018–2021)
- Altas y bajas en la Seguridad Social y control de contratos.
- Archivo de expedientes del personal.

FORMACIÓN
Grado en Relaciones Laborales y Recursos Humanos, Universidad de Zaragoza (2018).

IDIOMAS
Inglés B1.
""",
        "cv-02.txt": """ALBERTO REY CASTAÑO
Jefe de tráfico · Zaragoza · 46 años

PERFIL
Quince años en operaciones de transporte. Desde 2024 estudio un máster en Dirección de Personas.

EXPERIENCIA
Jefe de tráfico — Transportes Gállego (2012–actualidad)
- Coordinación de 35 conductores y planificación de rutas diarias.
- Contratación de conductores en campañas: entrevistas, pruebas de conducción y acogida.
- Diseñé el plan de acogida para conductores nuevos, que redujo la rotación del primer mes a la mitad.
- Gestión de la formación obligatoria CAP del equipo.

FORMACIÓN
Máster en Dirección de Personas, UNED (en curso, 2024–2026).
Técnico Superior en Transporte y Logística (2009).

IDIOMAS
Francés B2.
""",
        "cv-03.txt": """IRENE SOLANO VEGA
Consultora de formación · Huesca

EXPERIENCIA
Consultora de formación — Formaliza Aragón (2022–actualidad)
- Gestión de formación bonificada FUNDAE para 40 empresas clientes.
- Diseño de planes de formación anuales y seguimiento de la justificación.
- Formadora en cursos de prevención de riesgos laborales.

Pausa profesional por cuidado familiar (2019–2022)

Técnica de RRHH — Hotel Pirineo Resort (2015–2019)
- Selección de personal de temporada y evaluaciones de desempeño.
- Gestión de datos del personal en A3.

FORMACIÓN
Licenciatura en Psicología, Universidad de Barcelona (2014).
Certificado de Técnico Superior en Prevención de Riesgos Laborales (2016).
""",
        "cv-04.txt": """DAVID MUÑOZ ARIAS
Analista de datos de personas · Madrid (remoto)
david.munoz.arias@correo-ficticio.es

EXPERIENCIA
People Analytics — Neodata Retail (2022–actualidad)
- Cuadros de mando de rotación, absentismo y clima en Power BI para 2.000 empleados.
- Mantenimiento de la integración entre Personio y el sistema de nóminas.

Técnico de nóminas — Asesoría Gestiona (2019–2022)
- Nóminas de 25 empresas con A3 Nom.

FORMACIÓN
Grado en Economía, Universidad Autónoma de Madrid (2019).

OTROS
Voluntario en una asociación de inserción laboral: entrevistas de orientación a jóvenes.
""",
        "cv-05.txt": """LAURA JIMÉNEZ BLASCO
Zaragoza · Nacida en 2001

FORMACIÓN
Grado en Relaciones Laborales y Recursos Humanos, Universidad de Zaragoza (2023).
Curso de Factorial HR para administradores (2024).

EXPERIENCIA
Prácticas de RRHH — Grupo Embalajes Cinca (2023–2024)
- Publicación de ofertas, cribado de candidaturas y concertación de entrevistas.
- Preparación del informe mensual de absentismo en Excel.

Monitora de tiempo libre — Ayuntamiento de Zaragoza (2019–2023, veranos)
- Coordinación de grupos de 20 niños.

IDIOMAS
Inglés B2.
""",
        "cv-06.docx": """ÓSCAR BELTRÁN GIMENO
Responsable de turno de almacén · Zaragoza

EXPERIENCIA
Responsable de turno — Plataforma Logística Norte (2017–actualidad)
- Responsable de un turno de 50 personas.
- Formé a más de 80 personas nuevas en seguridad y procesos.
- Participo en las entrevistas de selección del personal de almacén.

FORMACIÓN
Certificado de profesionalidad en Gestión de recursos humanos (2023).
Bachillerato (2010).
""",
        "cv-07-escaneado.pdf": None,
    }),
    "administrativo-contable": ("administrativo-contable.md", {
        "cv-01.txt": """ROSA MARTÍN ESCARTÍN
Administrativa contable · Huesca
rosa.martin@correo-ficticio.es · 678 334 210

EXPERIENCIA
Administrativa contable — Distribuciones Alto Aragón (2016–actualidad)
- Contabilidad general, conciliaciones bancarias y cierre mensual con A3ECO.
- Preparación de los modelos 303, 111 y 115 para la asesoría.
- Gestión de remesas de cobro y pagos a proveedores.

FORMACIÓN
Técnico Superior en Administración y Finanzas (2015).
""",
        "cv-02.txt": """PABLO SANZ IBARZ
Huesca · 33 años

EXPERIENCIA
Dependiente y encargado de tienda — Ferretería Industrial Sanz (2014–actualidad)
- Negocio familiar: llevo la facturación, los pedidos a proveedores y el control de caja.
- Preparo cada trimestre la documentación del IVA para la gestoría.
- Paso la contabilidad del negocio a Holded desde 2021.

FORMACIÓN
Curso de Contabilidad avanzada y Excel, Cámara de Comercio de Huesca (2023).
Bachillerato (2010).
""",
        "cv-03.txt": """ELENA CORTÉS BAGÜÉS
Contable sénior · Zaragoza (abierta a mudarse)

EXPERIENCIA
Contable sénior — Grupo Industrial Aranda (2012–2024)
- Responsable del cierre contable de tres sociedades del grupo.
- Consolidación y reporting mensual a dirección.
- Coordinación con auditores externos.

Excedencia por cuidado de familiar (2024–actualidad)

FORMACIÓN
Licenciatura en Administración y Dirección de Empresas, Universidad de Zaragoza (2010).
""",
        "cv-04.docx": """MARCOS ALLUÉ TORRES
Administrativo · Barbastro

EXPERIENCIA
Administrativo — Cooperativa Agraria Somontano (2019–actualidad)
- Facturación a socios y clientes con Sage 50.
- Conciliación bancaria semanal.
- Tablas dinámicas en Excel para el informe de liquidaciones de cosecha.

FORMACIÓN
Grado en Finanzas y Contabilidad, Universidad de Zaragoza (2019).
""",
        "cv-05.txt": """ANA LUCÍA PRIETO REYES
Huesca

PERFIL
Llegué a España en 2022. En mi país trabajé siete años en contabilidad.

EXPERIENCIA
Asistente contable — Estudio Contable Andes, Lima (2015–2022)
- Registro de compras y ventas y declaraciones mensuales de impuestos.
- Conciliaciones bancarias de 15 clientes.

Auxiliar administrativa — Limpiezas Ribagorza (2023–actualidad)
- Facturación con A3 y control de cobros.

FORMACIÓN
Contadora Pública, Universidad de Lima (2014). Homologación en trámite.
Curso de Plan General Contable español, SEPE (2023).
""",
        "cv-06.pdf": """JORGE LASIERRA MUR
Gestor de cobros · Monzón

EXPERIENCIA
Gestor de cobros — Financiera Cinca (2018–actualidad)
- Seguimiento de impagados y negociación de planes de pago.
- Remesas SEPA y conciliación de cobros en el ERP.

FORMACIÓN
Técnico Superior en Administración y Finanzas (2017).
""",
    }),
    "comercial-b2b": ("comercial-b2b.md", {
        "cv-01.txt": """SERGIO NAVARRO PLA
Comercial industrial · Valencia
sergio.navarro@correo-ficticio.es · 611 908 445

EXPERIENCIA
Delegado comercial — Bombas Turia (2017–actualidad)
- Venta de equipos de bombeo a industria química y alimentaria en Valencia y Murcia.
- Cartera de 120 clientes activos y crecimiento del 18 % en tres años.
- Seguimiento de oportunidades en Salesforce.

FORMACIÓN
Ingeniería Técnica Industrial, Universitat Politècnica de València (2014).
""",
        "cv-02.txt": """MARTA FERRER CANET
Técnica de laboratorio · Castellón

EXPERIENCIA
Técnica de laboratorio de aguas — Depuradora Plana Baixa (2016–actualidad)
- Análisis de aguas residuales industriales y control de vertidos.
- Asesoro a empresas de la zona sobre cómo cumplir sus autorizaciones de vertido.
- Presento cada año los resultados al comité de clientes industriales.

FORMACIÓN
Grado en Química, Universitat Jaume I (2015).

OTROS
Carné de conducir B.
""",
        "cv-03.txt": """JAVIER OLMOS RUBIO
Ejecutivo de cuentas · Murcia · 38 años

EXPERIENCIA
Ejecutivo de cuentas — Telecom Empresas Sur (2015–actualidad)
- Venta de soluciones de telecomunicaciones a pymes.
- Uso diario de HubSpot.

FORMACIÓN
Grado en Administración y Dirección de Empresas, Universidad de Murcia (2012).
""",
        "cv-04.docx": """CARMEN VIDAL SORIANO
Responsable de compras · Alicante

EXPERIENCIA
Responsable de compras — Papelera Levantina (2014–2025)
- Negociación con proveedores de equipos industriales y tratamiento de agua.
- Organicé la visita anual a la feria Smagua para evaluar nuevos proveedores.

FORMACIÓN
Licenciatura en Economía, Universidad de Alicante (2008).
""",
        "cv-05.txt": """DIEGO ROMERO SAEZ
Valencia

EXPERIENCIA
Teleoperador de ventas — Energía Directa (2022–actualidad)
- Captación de clientes residenciales por teléfono.

Camarero — Restaurante El Puerto (2018–2022)

FORMACIÓN
Grado en Marketing, Universitat de València (2022).
Trabajo de fin de grado: «Estrategia comercial de una pyme industrial valenciana».
""",
        "cv-06.pdf": """LUIS ESCRIVÁ BOIX
Técnico de mantenimiento industrial · Sagunto

EXPERIENCIA
Técnico de mantenimiento — Siderúrgica Mediterránea (2010–actualidad)
- Mantenimiento de plantas de tratamiento de agua de proceso.
- Interlocutor técnico con los proveedores durante las instalaciones.

FORMACIÓN
Técnico Superior en Mantenimiento Electromecánico (2009).
Carné de conducir B.
""",
    }),
    "enfermeria-residencia": ("enfermeria-residencia.md", {
        "cv-01.txt": """MARÍA JOSÉ CABEDO SALES
Enfermera · Castellón
mj.cabedo@correo-ficticio.es · 622 450 391

EXPERIENCIA
Enfermera — Residencia Virgen del Lledó (2018–actualidad)
- Plan de cuidados de 60 residentes, curas y control de crónicos.
- Coordinación de 8 gerocultores por turno.

FORMACIÓN
Grado en Enfermería, Universitat Jaume I (2018). Colegiada.
""",
        "cv-02.txt": """RAÚL BALLESTER GIL
Enfermero · Valencia

EXPERIENCIA
Enfermero de urgencias — Hospital General de Valencia (2019–actualidad)
- Atención en urgencias y triaje.
- Curas complejas y prevención de úlceras por presión en pacientes encamados.

FORMACIÓN
Grado en Enfermería, Universitat de València (2019). Colegiado.
Experto universitario en heridas crónicas (2022).
""",
        "cv-03.txt": """SILVIA MONZÓ CERVERA
Castellón · Nacida en 1975

EXPERIENCIA
Gerocultora — Centro de Día Maestrat (2008–2020)
- Atención directa a personas mayores dependientes.

Enfermera — Clínica Dental Castalia (2023–actualidad)
- Asistencia en consulta y control de esterilización.

FORMACIÓN
Grado en Enfermería, UNED y Universitat Jaume I (2023). Estudié mientras trabajaba en el centro de día.
""",
        "cv-04.docx": """ALEJANDRO FUSTER MIR
Enfermero · Vila-real

EXPERIENCIA
Enfermero de atención domiciliaria — Servicios Sociosanitarios Plana (2020–actualidad)
- Visitas a domicilio a personas mayores con dependencia.
- Formación a familias en cuidados básicos y movilización.

FORMACIÓN
Grado en Enfermería, Universitat Jaume I (2020). Colegiado.
""",
        "cv-05.txt": """INÉS GARCÍA PERIS
Enfermera · Castellón

EXPERIENCIA
Enfermera — Hospital Provincial de Castellón, planta de medicina interna (2016–2021)
- Pacientes crónicos pluripatológicos y administración de medicación.

Pausa profesional (2021–2025)

FORMACIÓN
Grado en Enfermería, Universitat Jaume I (2016). Colegiada.
Curso de actualización en cuidados geriátricos (2025).
""",
        "cv-06-escaneado.pdf": None,
    }),
}


def pdf(lineas):
    """PDF mínimo con texto (Helvetica, WinAnsi) o sin texto si no hay líneas (simula un escaneado)."""
    if lineas:
        cuerpo = ["BT", "/F1 10 Tf", "50 800 Td", "14 TL"]
        for l in lineas:
            seguro = l.replace("\\", "\\\\").replace("(", "\\(").replace(")", "\\)")
            cuerpo.append(f"({seguro}) Tj T*")
        cuerpo.append("ET")
    else:
        cuerpo = ["0.85 g", "40 300 515 450 re f"]  # solo un rectángulo gris: sin texto que extraer
    flujo = "\n".join(cuerpo).encode("cp1252", errors="replace")
    objs = [
        b"<< /Type /Catalog /Pages 2 0 R >>",
        b"<< /Type /Pages /Kids [3 0 R] /Count 1 >>",
        b"<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>",
        b"<< /Length " + str(len(flujo)).encode() + b" >>\nstream\n" + flujo + b"\nendstream",
        b"<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>",
    ]
    salida = bytearray(b"%PDF-1.4\n")
    posiciones = []
    for i, o in enumerate(objs, 1):
        posiciones.append(len(salida))
        salida += f"{i} 0 obj\n".encode() + o + b"\nendobj\n"
    xref = len(salida)
    salida += f"xref\n0 {len(objs) + 1}\n0000000000 65535 f \n".encode()
    for p in posiciones:
        salida += f"{p:010d} 00000 n \n".encode()
    salida += f"trailer\n<< /Size {len(objs) + 1} /Root 1 0 R >>\nstartxref\n{xref}\n%%EOF\n".encode()
    return bytes(salida)


def docx(lineas, destino):
    parrafos = "".join(f"<w:p><w:r><w:t xml:space=\"preserve\">{escape(l)}</w:t></w:r></w:p>" for l in lineas)
    with zipfile.ZipFile(destino, "w", zipfile.ZIP_DEFLATED) as z:
        z.writestr("[Content_Types].xml", '<?xml version="1.0" encoding="UTF-8"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>')
        z.writestr("_rels/.rels", '<?xml version="1.0" encoding="UTF-8"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>')
        z.writestr("word/document.xml", f'<?xml version="1.0" encoding="UTF-8"?><w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>{parrafos}</w:body></w:document>')


def main():
    ofertas = REPO / "datos/sinteticos/ofertas"
    base = time.time() - 30 * 86400
    for raiz in DESTINOS:
        for proceso, (oferta, cvs) in PROCESOS.items():
            carpeta = raiz / proceso
            if carpeta.exists() and raiz != DESTINOS[0] and any(carpeta.iterdir()):
                print(f"Ya existe {carpeta}: no la toco")
                continue
            carpeta.mkdir(parents=True, exist_ok=True)
            shutil.copy(ofertas / oferta, carpeta / "oferta.md")
            for i, (nombre, texto) in enumerate(cvs.items()):
                ruta = carpeta / nombre
                lineas = texto.strip().splitlines() if texto else []
                if nombre.endswith(".pdf"):
                    ruta.write_bytes(pdf(lineas))
                elif nombre.endswith(".docx"):
                    docx(lineas, ruta)
                else:
                    ruta.write_text(texto, encoding="utf-8")
                llegada = base + i * 7200 + hash(proceso) % 3600  # orden de llegada distinto en cada proceso
                os.utime(ruta, (llegada, llegada))
            print(f"{carpeta}: {len(cvs)} CV + oferta.md")


if __name__ == "__main__":
    sys.exit(main())
