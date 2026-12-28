import { Copy, Download, Search } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { Dialogo } from "./componentes/Dialogo";
import { ESTADOS, nombreVisible, Tarjeta } from "./componentes/Tarjeta";
import { Segmentos } from "./componentes/Texto";
import { useEstadoLocal } from "./estado";
import type { Datos, Elemento, EstadoManual, Filtros, Revision } from "./tipos";
import { avisoVisible, csv, filtrar, fuentesCotizacion, resumenInforme, segmentosDocumento, valoresFaceta } from "./util";

const REVISION_VACIA: Revision = { estado: "", nota: "" };
// La AGPL obliga a ofrecer el código a quien recibe el informe, que lleva la aplicación dentro.
// Si distribuyes una versión modificada, pon aquí la dirección de TU repositorio.
const CODIGO_FUENTE = "https://github.com/Lean-Improvements/kaizen-rrhh";
const FILTROS_VACIOS: Filtros = { q: "", facetas: {}, estado: "*" };

export default function App({ datos }: { datos: Datos }) {
  const { informe, vista, elementos } = datos;
  const facetas = vista.facetas ?? [];
  const [local, setLocal] = useEstadoLocal(informe.id);
  const [filtros, setFiltros] = useState<Filtros>(FILTROS_VACIOS);
  const [documento, setDocumento] = useState<{ elemento: Elemento; cita: string | null } | null>(null);
  const [csvAbierto, setCsvAbierto] = useState(false);
  const [aviso, setAviso] = useState("");
  const [facetasAbiertas, setFacetasAbiertas] = useState<Record<string, boolean>>({});
  const VISIBLES = 10; // etiquetas por filtro antes de «+N más»: la barra no debe tapar el informe

  useEffect(() => {
    document.title = informe.titulo;
  }, [informe.titulo]);

  // Siempre en orden de llegada: el servidor ya los envía así y aquí nunca se reordenan.
  const visibles = useMemo(() => filtrar(elementos, filtros, facetas, local.revisiones), [elementos, filtros, facetas, local.revisiones]);
  const ocultas = elementos.length - visibles.length;
  const revision = (id: string) => local.revisiones[id] ?? REVISION_VACIA;
  const recuento = (estado: EstadoManual) => elementos.filter((e) => revision(e.id).estado === estado).length;
  const estados = ESTADOS(vista);
  const fuentes = useMemo(() => fuentesCotizacion(elementos), [elementos]);
  const resumen = useMemo(() => resumenInforme(elementos), [elementos]);
  // Ficha de control: lo que hay que saber antes de empezar a leer. Solo cifras de hechos del proceso.
  const celdas: { etiqueta: string; valor: number; clase?: string; subrayar?: boolean }[] = [
    { etiqueta: resumen.nominas ? "Nóminas" : "Documentos", valor: resumen.total },
    ...(resumen.nominas
      ? [
          { etiqueta: "Para revisar", valor: resumen.paraRevisar, clase: resumen.paraRevisar ? "text-revisar" : "text-ink", subrayar: resumen.paraRevisar > 0 },
          { etiqueta: "Todo cuadra", valor: resumen.cuadran, clase: "text-ok" },
          ...(resumen.sinConfirmar ? [{ etiqueta: "Sin confirmar", valor: resumen.sinConfirmar, clase: "text-warn" }] : []),
        ]
      : [{ etiqueta: "Leídos por Claude", valor: resumen.leidos }]),
    ...(resumen.conAviso ? [{ etiqueta: "Con posible instrucción oculta", valor: resumen.conAviso, clase: "text-warn", subrayar: true }] : []),
    { etiqueta: "Lectura manual", valor: resumen.manual, clase: resumen.manual ? "text-warn" : "text-muted" },
    ...(resumen.pendientes ? [{ etiqueta: "Sin leer todavía", valor: resumen.pendientes, clase: "text-muted" }] : []),
  ];

  const alternarFaceta = (ruta: string, valor: string) =>
    setFiltros((f) => {
      const actuales = f.facetas[ruta] ?? [];
      const nuevos = actuales.includes(valor) ? actuales.filter((v) => v !== valor) : [...actuales, valor];
      return { ...f, facetas: { ...f.facetas, [ruta]: nuevos } };
    });

  const textoCsv = csv(elementos, local.revisiones, local.ciego);
  const descargar = () => {
    try {
      const url = URL.createObjectURL(new Blob([`﻿${textoCsv}`], { type: "text/csv;charset=utf-8" }));
      const a = Object.assign(document.createElement("a"), { href: url, download: `notas-${informe.id.slice(0, 8)}.csv` });
      document.body.append(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch {
      setAviso("No se pudo descargar. Usa Copiar.");
    }
  };
  const copiar = () =>
    navigator.clipboard
      ?.writeText(textoCsv)
      .then(() => setAviso("Copiado."))
      .catch(() => setAviso("Selecciona el texto y copia con Ctrl+C."));

  const gutter = "mx-auto max-w-[1080px] pl-[max(16px,env(safe-area-inset-left))] pr-[max(16px,env(safe-area-inset-right))]";

  return (
    <>
      <div className="bg-band text-[13px] text-band-ink">
        <div className={`${gutter} flex flex-wrap justify-between gap-x-4 gap-y-1 py-2`}>
          <span><strong className="text-[11px] font-semibold uppercase tracking-[0.24em]">Confidencial</strong> · Contiene datos personales. Uso exclusivo del equipo de RRHH.</span>
          <span>Borra este fichero cuando cierres el proceso.</span>
        </div>
      </div>

      <header className={`${gutter} pt-7 pb-6`}>
        <div className="flex items-center gap-2.5">
          <div aria-hidden className="grid size-7 flex-none place-items-center rounded-[7px] bg-ink">
            <i className="block size-[11px] rotate-45 bg-primary" />
          </div>
          <div>
            <div className="text-base leading-none tracking-[-0.04em]">Lean Improvements</div>
            <div className="eyebrow mt-1">Kaizen RRHH</div>
          </div>
        </div>

        <div className="eyebrow mt-8">{informe.eyebrow}{informe.modo === "piloto" && " · Prueba"}</div>
        <h1 className="mt-2 mb-0 text-[clamp(28px,4.6vw,46px)] font-semibold leading-[1.04] tracking-[-0.04em] text-balance">{informe.titulo}</h1>
        <p className="mt-3.5 mb-0 max-w-[64ch] text-[15.5px] leading-relaxed text-body">
          Los documentos están en <span className="subrayado text-ink">orden de llegada</span>. La IA no puntúa, no ordena y no filtra: señala lo importante con la cita literal y el documento completo está a un clic.{" "}
          {resumen.nominas ? <>De cada nómina, Claude solo ha copiado los datos; <span className="text-ink">las cuotas las calcula el código</span>. </> : null}
          <b className="font-semibold text-ink">Las decisiones son tuyas.</b>
        </p>

        <dl className="mt-6 mb-0 grid grid-cols-[repeat(auto-fit,minmax(132px,1fr))] gap-px overflow-hidden rounded-xl border border-line bg-line">
          {celdas.map((c) => (
            <div key={c.etiqueta} className="bg-surface px-4 py-3">
              <dt className="text-[12.5px] text-muted">{c.etiqueta}</dt>
              <dd className={`m-0 mt-1.5 font-mono text-[30px] leading-none tracking-[-0.04em] tabular-nums ${c.clase ?? "text-ink"}`}>
                <span className={c.subrayar ? "subrayado" : ""}>{c.valor}</span>
              </dd>
            </div>
          ))}
        </dl>

        <div className="mt-3 flex flex-wrap items-baseline gap-x-4 gap-y-1 text-[13px] text-muted">
          <span>Generado el <span className="font-mono tabular-nums">{informe.generado}</span></span>
          {fuentes.map((f) => (
            <span key={f.boe}>
              Tipos y bases:{" "}
              <a href={f.url} target="_blank" rel="noreferrer" className="text-ink underline decoration-primary underline-offset-3">{f.norma.split(",").slice(0, 2).join(",")}</a>{" "}
              ({f.boe}){f.revisada ? "" : " · cifras pendientes de revisión humana"}
            </span>
          ))}
        </div>

        {informe.avisos.length > 0 && (
          <details className="mt-4 rounded-lg border border-line bg-warn-bg px-3.5 py-2 text-sm text-warn">
            <summary className="cursor-pointer font-semibold">Avisos de la entrada ({informe.avisos.length})</summary>
            <ul className="mt-1.5 mb-1 pl-4.5">{informe.avisos.map((a, i) => <li key={i}>{avisoVisible(a, elementos, vista.elemento ?? "Documento", local.ciego)}</li>)}</ul>
          </details>
        )}
      </header>

      <div className="sticky top-0 z-10 border-y border-line bg-surface">
        <div className={`${gutter} grid gap-2.5 py-2.5`}>
          <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
            <label className="relative min-w-0 flex-[1_1_260px]">
              <Search size={16} aria-hidden className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-muted" />
              <input
                id="buscar"
                type="search"
                value={filtros.q}
                onChange={(ev) => setFiltros((f) => ({ ...f, q: ev.target.value }))}
                placeholder="Buscar en el informe y en los documentos"
                aria-label="Buscar"
                className="w-full rounded-md border border-line-strong bg-bg py-2 pr-3 pl-9"
              />
            </label>
            <label className="inline-flex cursor-pointer items-center gap-2 select-none" title="Oculta nombre, foto, edad y datos de contacto">
              <input
                id="modo-ciego"
                type="checkbox"
                checked={local.ciego}
                onChange={(ev) => setLocal((s) => ({ ...s, ciego: ev.target.checked }))}
                className="size-4 accent-ink"
              />
              Modo ciego
            </label>
            <button type="button" className="btn" onClick={() => { setAviso(""); setCsvAbierto(true); }}>
              <Download size={16} aria-hidden /> Exportar notas (CSV)
            </button>
          </div>
          <div className="flex flex-wrap items-baseline gap-x-3.5 gap-y-1.5 text-[13px]">
            {facetas.map((f) => {
              const valores = valoresFaceta(elementos, f.ruta);
              if (!valores.length) return null;
              const elegidos = filtros.facetas[f.ruta] ?? [];
              const abierta = facetasAbiertas[f.ruta] || valores.length <= VISIBLES + 2;
              // Siempre se ven las elegidas, aunque queden más allá de las primeras.
              const mostradas = abierta ? valores : [...new Set([...valores.slice(0, VISIBLES), ...elegidos])];
              return (
                <div key={f.ruta} className="flex flex-wrap items-center gap-1.5">
                  <span className="text-muted">{f.etiqueta}</span>
                  {mostradas.map((v) => (
                    <button key={v} type="button" className="chip" aria-pressed={(filtros.facetas[f.ruta] ?? []).includes(v)} onClick={() => alternarFaceta(f.ruta, v)}>
                      {v}
                    </button>
                  ))}
                  {valores.length > mostradas.length || facetasAbiertas[f.ruta] ? (
                    <button type="button" className="cursor-pointer px-1 text-[13px] text-body underline decoration-primary underline-offset-3" onClick={() => setFacetasAbiertas((s) => ({ ...s, [f.ruta]: !s[f.ruta] }))}>
                      {facetasAbiertas[f.ruta] ? "Ver menos" : `+${valores.length - mostradas.length} más`}
                    </button>
                  ) : null}
                </div>
              );
            })}
            <label className="flex items-center gap-1.5">
              <span className="text-muted">Tu estado:</span>
              <select
                id="filtro-estado"
                value={filtros.estado}
                onChange={(ev) => setFiltros((f) => ({ ...f, estado: ev.target.value as Filtros["estado"] }))}
                className="rounded-md border border-line-strong bg-surface px-1.5 py-0.5"
              >
                <option value="*">Todos</option>
                {estados.map(([v, l]) => <option key={v} value={v}>{`${l} (${recuento(v)})`}</option>)}
              </select>
            </label>
          </div>
          {ocultas > 0 && (
            <div className="flex flex-wrap items-center gap-2 rounded-md bg-warn-bg px-2.5 py-1.5 text-sm text-warn">
              <span><b>{ocultas} de {elementos.length}</b> {ocultas === 1 ? "oculta" : "ocultas"} por tu filtro.</span>
              <button type="button" className="cursor-pointer underline" onClick={() => setFiltros(FILTROS_VACIOS)}>Mostrar todas</button>
            </div>
          )}
        </div>
      </div>

      <main className={`${gutter} grid gap-4 pt-4.5 pb-10`}>
        {visibles.length ? (
          visibles.map((e) => (
            <Tarjeta
              key={e.id}
              elemento={e}
              vista={vista}
              ciego={local.ciego}
              revision={revision(e.id)}
              onRevision={(r) => setLocal((s) => ({ ...s, revisiones: { ...s.revisiones, [e.id]: r } }))}
              onDocumento={(cita) => setDocumento({ elemento: e, cita })}
            />
          ))
        ) : (
          <p className="text-muted italic">
            Nada coincide con el filtro. Los {elementos.length} documentos siguen ahí.{" "}
            <button type="button" className="btn not-italic" onClick={() => setFiltros(FILTROS_VACIOS)}>Mostrar todos</button>
          </p>
        )}
      </main>

      <footer className={`${gutter} grid gap-2 border-t border-line pt-5 pb-9 text-[13px] text-muted`}>
        <dl className="m-0 grid grid-cols-[max-content_minmax(0,1fr)] gap-x-3.5 gap-y-0.5">
          {[["Receta", informe.receta], ["Modelo", informe.modelo], ["Lote", informe.lote], ["Anonimización", informe.anonimizacion], ["Generado", informe.generado]].map(([k, v]) => (
            <div key={k} className="contents">
              <dt>{k}</dt>
              <dd className="m-0 text-ink [overflow-wrap:anywhere]">{v}</dd>
            </div>
          ))}
        </dl>
        <div>Informe generado sin IA a partir de los resultados del lote, con una plantilla fija. Las notas y estados se guardan solo en este navegador. No es asesoramiento legal.</div>
        <div>Kaizen RRHH es software libre (AGPL-3.0), sin ninguna garantía. <a href={CODIGO_FUENTE} target="_blank" rel="noreferrer" className="text-ink underline decoration-primary underline-offset-3">Código fuente</a></div>
      </footer>

      <Dialogo
        abierto={!!documento}
        titulo={documento ? `${nombreVisible(documento.elemento, vista, local.ciego)} · documento original` : ""}
        onCerrar={() => setDocumento(null)}
      >
        {documento && <VisorDocumento elemento={documento.elemento} cita={documento.cita} ciego={local.ciego} />}
      </Dialogo>

      <Dialogo abierto={csvAbierto} titulo="Exportar notas y estados" onCerrar={() => setCsvAbierto(false)}>
        <p className="mt-0 mb-2.5 text-sm text-muted">Una fila por documento, en orden de llegada. En modo ciego la columna de nombre sale vacía.</p>
        <textarea id="csv" readOnly value={textoCsv} aria-label="CSV" className="min-h-50 w-full rounded-md border border-line-strong bg-bg p-2.5 font-mono text-[12.5px]" />
        <div className="mt-2.5 flex flex-wrap items-center gap-2">
          <button type="button" className="btn-primario" onClick={descargar}><Download size={16} aria-hidden /> Descargar .csv</button>
          <button type="button" className="btn" onClick={copiar}><Copy size={16} aria-hidden /> Copiar</button>
          <span className="text-[13px] text-ok">{aviso}</span>
        </div>
      </Dialogo>
    </>
  );
}

function VisorDocumento({ elemento, cita, ciego }: { elemento: Elemento; cita: string | null; ciego: boolean }) {
  useEffect(() => {
    // En el siguiente fotograma: el <dialog> se abre en un efecto del padre, que se ejecuta después de este.
    const id = requestAnimationFrame(() => document.querySelector("mark[data-cita]")?.scrollIntoView({ block: "center" }));
    return () => cancelAnimationFrame(id);
  }, [elemento.id, cita]);
  return (
    <pre className="m-0 font-mono text-[13px] leading-[1.7] whitespace-pre-wrap">
      <Segmentos segmentos={segmentosDocumento(elemento.cv, cita, elemento.pii, ciego)} />
    </pre>
  );
}
