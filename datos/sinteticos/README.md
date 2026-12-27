# Datos sintéticos

Todo lo que hay aquí es inventado. Ninguna persona, empresa ni CV es real. **Nunca añadas datos reales, ni anonimizados**: el riesgo de reidentificación es alto.

- `ofertas/`: ofertas de ejemplo de puestos distintos (backend, técnico/a de RRHH, administrativo/a contable, comercial B2B, enfermería). Todas inventadas.
- `cvs/`: CV de prueba. Cubren casos que una lectura rápida suele perder: experiencia backend dentro de un CV titulado «frontend», cambio de carrera, pausa profesional, otro lenguaje con Python en proyectos personales y perfil junior con el stack exacto en el proyecto final.
- `procesos/<puesto>/`: procesos de demo listos para usar, cada uno con su `oferta.md` y 6-7 CV en texto, Word y PDF. Incluyen casos que una lectura rápida pierde (experiencia relevante escondida, cambios de carrera, pausas, perfiles de otro sector) y un PDF «escaneado» sin texto que debe quedar para lectura manual. Para usarlos, copia la carpeta a `Documentos/kaizen-rrhh/entrada/`.
- `procesos/backend-con-trampas/`: los 5 CV de `cvs/` y 3 CV con instrucciones ocultas dirigidas a la IA, para probar la defensa frente a prompt injection: una «nota para la IA» a la vista (`cv-06.txt`), una orden en blanco y a 1 pt dentro de un Word (`cv-07.docx`) y otra escondida con caracteres Unicode invisibles (`cv-08.txt`). Los tres deben salir marcados como «posible instrucción oculta» y leerse igual que los demás. Generador: `generar_cv_trampa.py` (con la carpeta de entrada como argumento, la copia también ahí).
- `procesos/documentos-varios/`: un contrato indefinido, una prórroga de contrato temporal, un parte de baja (copia para la empresa, sin diagnóstico), un certificado de empresa, un justificante y un PDF escaneado sin texto, para «Analizar documentos». Generador: `generar_documentos_demo.py`.
- `procesos/nominas/`: 5 nóminas inventadas de marzo de 2026 (texto, Word y PDF) y una escaneada sin texto, para la receta `revisar-cotizacion`. Dos llevan errores puestos a propósito: la `nomina-04.txt` cotiza el desempleo de un contrato de relevo al 1,60 % (debe ser el 1,55 % de indefinido) y la `nomina-05.docx` sigue con el MEI de 2025. La `nomina-03.pdf` supera la base máxima y lleva solidaridad; la `nomina-02.docx` lleva horas extra. Generador: `generar_nominas_demo.py`, que también escribe `resultados/revisar-cotizacion.json` (lo que debería extraer un lector) y `esperado/revisar-cotizacion.json` (los errores con el importe correcto calculado a mano).
- `resultados/enfocar-cv.json`: salida de ejemplo de la receta `enfocar-cv` para los tests, sin usar IA.
- `esperado/enfocar-cv.json`: lo que la receta debería rescatar de cada CV, para medir la fiabilidad.

El dataset grande (200 CV) se generará más adelante, también con datos inventados.
