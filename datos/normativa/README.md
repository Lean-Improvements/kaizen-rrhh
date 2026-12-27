# Normativa

Tablas de cotización, bases y convenios que usa el código determinista. Reglas:

- Un fichero por norma y año, por ejemplo `cotizacion/2027.yaml`.
- Cada fichero indica su fuente oficial (BOE o boletín autonómico, con URL y fecha de publicación) y su periodo de vigencia.
- Los importes nunca los calcula el modelo: los calcula el código con estas tablas.
- Cada fichero lleva un bloque `revision`: hasta que una persona coteje las cifras con el BOE, `revisado_por` queda vacío y el informe debe decirlo.

## Ficheros

| Fichero | Norma | Vigencia | Revisado |
|---|---|---|---|
| `cotizacion/2026.yaml` | [Orden PJC/297/2026, de 30 de marzo](https://www.boe.es/buscar/act.php?id=BOE-A-2026-7296) (BOE 31-03-2026), régimen general | 2026-01-01 a 2026-12-31 | Pendiente |

A 26-12-2026 no se ha publicado la orden de cotización de 2027. Cuando salga, se añade `cotizacion/2027.yaml` sin tocar el de 2026: una nómina se revisa con la tabla de su periodo.
