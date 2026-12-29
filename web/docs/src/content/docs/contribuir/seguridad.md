---
title: "Política de seguridad"
description: "Cómo informar de una vulnerabilidad en privado y qué protege Kaizen RRHH."
---

Kaizen RRHH trata datos personales de candidaturas y personas trabajadoras. Un fallo puede exponer el CV o la nómina de alguien, así que nos tomamos en serio cada aviso.

## Informar de una vulnerabilidad

**No abras un issue, un pull request ni un debate público.** Usa una de estas vías:

1. **GitHub** (preferida): pestaña *Security* del [repositorio](https://github.com/Lean-Improvements/kaizen-rrhh/security) → *Report a vulnerability*.
2. **Correo**: `security@leanimprovements.es`.

Cuéntanos qué ocurre, cómo reproducirlo, qué impacto tiene y qué versión usaste, en español o en inglés. **No adjuntes nunca documentos reales**: reproduce el fallo con datos inventados.

Respondemos en un plazo de 5 días laborables, te informamos mientras lo corregimos y te citamos en las notas de la versión si quieres. Danos un tiempo razonable para publicar la corrección antes de divulgarlo.

## Versiones con soporte

Solo recibe correcciones la última versión publicada.

## Lo que más importa

- Que lleguen a Claude datos identificativos sin ocultar.
- Que un documento lea o cambie el documento o el resultado de otra persona.
- Que un CV o una oferta consigan que la IA haga algo ajeno a su tarea.
- Que se lean o escriban ficheros fuera de la carpeta de trabajo.
- Que un informe envíe datos o ejecute código escondido en un documento.

## Qué protege y qué no

| Riesgo | Qué hace Kaizen RRHH | Lo que no cubre |
|---|---|---|
| Que Claude reciba datos identificativos | Oculta por patrones nombre, contacto, documentos de identidad, edad, dirección, nacionalidad, sexo y situación familiar antes de entregar el texto | Un formato poco habitual puede escaparse, sobre todo el nombre: «Comprobar» avisa si no encuentra ninguno. La empresa, el puesto o los estudios siguen en el texto y pueden identificar a alguien |
| Que un documento arrastrado llegue a Claude sin anonimizar | Con el panel `/rrhh` abierto, el mensaje se para aunque falle el guardado | Con el panel sin abrir, un archivo arrastrado al chat llega a Claude tal cual |
| Instrucciones ocultas en un CV o una oferta | El documento se entrega como dato entre delimitadores aleatorios, se avisa a la persona, el lector solo tiene tres herramientas y no conoce los identificadores de otros documentos | No hay defensa completa frente a esto: revisa los documentos marcados con el aviso |
| Que otra persona lea los ficheros | Carpetas y ficheros nuevos con permisos solo para tu usuario (Linux y macOS) | **No se cifran.** Activa el cifrado de disco (BitLocker, FileVault o LUKS). En Windows se aplican los permisos de tu carpeta |
| Un documento preparado para bloquear el ordenador | Límites de tamaño (25 MB), páginas, texto y descompresión. Lo que los supera queda para lectura manual | Un PDF muy complejo puede tardar en leerse |
| Fugas al compartir un informe | El informe no hace peticiones externas, y su política de seguridad (CSP) impide que el navegador las haga o ejecute código ajeno | El HTML lleva dentro el documento completo y los datos personales, **también en modo ciego**: el modo ciego solo cambia lo que se ve |

El servidor es local, habla con Claude por stdio y no abre puertos.

## Buenas prácticas

- No uses una carpeta de trabajo sincronizada con OneDrive, Google Drive o similar.
- No abras a la vez el mismo proceso en dos ventanas de Claude: no hay bloqueo entre ellas.
- Al cerrar un proceso, sigue los pasos de borrado de [Conservación y borrado](/kaizen-rrhh/uso/privacidad-rgpd/#conservación-y-borrado).
