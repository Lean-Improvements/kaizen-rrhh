import { FileText, TriangleAlert } from "lucide-react";
import type { Elemento, EstadoManual, Revision, Vista } from "../tipos";
import { dosCifras, estadoFicha, fechaLegible, iniciales, obtener, tono, type TonoFicha } from "../util";
import { Cotizacion } from "./Cotizacion";
import { Texto } from "./Texto";
import { Valor } from "./Valor";

export const ESTADOS = (vista: Vista): [EstadoManual, string][] => [
  ["", "Sin estado"],
  ["pendiente", "Pendiente"],
  ["entrevistar", vista.estado_positivo ?? "Entrevistar"],
  ["revisado", "Revisado"],
];

const colorEstado: Record<EstadoManual, string> = {
  "": "border-line-strong",
  pendiente: "border-warn text-warn",
  entrevistar: "border-ok text-ok",
  revisado: "border-line-strong text-body",
};

interface Props {
  elemento: Elemento;
  vista: Vista;
  ciego: boolean;
  revision: Revision;
  onRevision: (r: Revision) => void;
  onDocumento: (cita: string | null) => void;
}

/** Color de la píldora y del filo de la ficha según su estado. */
const TONO: Record<TonoFicha, { pildora: string; filo: string }> = {
  cuadra: { pildora: "bg-ok-bg text-ok", filo: "border-l-ok" },
  revisar: { pildora: "bg-revisar-bg text-revisar", filo: "border-l-revisar" },
  aviso: { pildora: "bg-warn-bg text-warn", filo: "border-l-warn" },
  manual: { pildora: "bg-warn-bg text-warn", filo: "border-l-warn" },
  leido: { pildora: "bg-surface-alt text-body", filo: "border-l-line-strong" },
  pendiente: { pildora: "bg-surface-alt text-muted", filo: "border-l-line" },
};

export function nombreVisible(e: Elemento, vista: Vista, ciego: boolean) {
  return ciego || !e.nombre ? `${vista.elemento ?? "Documento"} ${dosCifras(e.orden)}` : e.nombre;
}

export function Tarjeta({ elemento: e, vista, ciego, revision, onRevision, onDocumento }: Props) {
  const secciones = vista.secciones ?? [];
  const facetas = vista.facetas ?? [];
  const subtitulo = vista.subtitulo && e.salida ? String(obtener(e.salida, vista.subtitulo) ?? "") : "";
  const hechos = facetas.flatMap((f) => {
    const v = e.salida ? obtener(e.salida, f.ruta) : null;
    return Array.isArray(v) ? v.map(String) : [];
  });
  const columnas = Math.min(Math.max(secciones.length, 1), 3);
  const estado = estadoFicha(e);
  const colores = TONO[estado.tono];

  return (
    <div>
      <div className="pestana">
        <span className="text-ink">Llegada {dosCifras(e.orden)}</span>
        <span>{fechaLegible(e.llegada)}</span>
      </div>
    <article className={`overflow-hidden rounded-xl rounded-tl-none border border-l-4 border-line bg-surface ${colores.filo}`}>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2.5 border-b border-line px-4.5 py-3.5">
        {ciego || !e.nombre ? (
          <div aria-hidden className="grid size-11 flex-none place-items-center rounded-full border border-line bg-surface-alt font-mono text-[13px] text-body">
            #{dosCifras(e.orden)}
          </div>
        ) : (
          <div aria-hidden className="grid size-11 flex-none place-items-center rounded-full font-semibold text-white" style={{ background: `hsl(${tono(e.nombre)} 22% 38%)` }}>
            {iniciales(e.nombre)}
          </div>
        )}
        <div className="min-w-0 flex-[1_1_220px]">
          <h2 className="m-0 text-[22px] font-normal leading-tight tracking-[-0.02em] [overflow-wrap:anywhere]">{nombreVisible(e, vista, ciego)}</h2>
          {!ciego && (
            <div className="flex flex-wrap gap-x-3 text-[13px] text-muted">
              <span>{e.fichero}</span>
              {subtitulo && <span>{subtitulo}</span>}
            </div>
          )}
        </div>
        <span className={`pildora ${colores.pildora}`}>{estado.texto}</span>
        <select
          id={`estado-${e.id}`}
          aria-label="Tu estado para este documento"
          value={revision.estado}
          onChange={(ev) => onRevision({ ...revision, estado: ev.target.value as EstadoManual })}
          className={`rounded-md border bg-surface px-2 py-1.5 ${colorEstado[revision.estado]}`}
        >
          {ESTADOS(vista).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
        </select>
      </div>

      {e.alertas?.length ? (
        <div role="note" className="border-b border-line bg-warn-bg px-4.5 py-3 text-sm text-warn">
          <p className="m-0 flex items-center gap-1.5 font-semibold">
            <TriangleAlert size={16} aria-hidden /> Posible instrucción oculta dirigida a la IA
          </p>
          <p className="m-0 mt-1">Se ha leído como dato, sin obedecerla. Revisa el documento completo antes de decidir.</p>
          <ul className="mt-1 mb-0 pl-4.5">
            {e.alertas.map((a, i) => <li key={i}><Texto texto={a} pii={e.pii} ciego={ciego} /></li>)}
          </ul>
        </div>
      ) : null}

      {e.estado_proceso === "ok" && e.cotizacion ? (
        <Cotizacion elemento={e} cotizacion={e.cotizacion} ciego={ciego} onCita={(c) => onDocumento(c)} />
      ) : e.estado_proceso === "ok" ? (
        <div className="grid max-[820px]:grid-cols-1!" style={{ gridTemplateColumns: `repeat(${columnas}, minmax(0, 1fr))` }}>
          {secciones.map(([ruta, titulo], i) => (
            <section key={ruta} className={`min-w-0 px-4.5 py-3.5 ${i > 0 ? "border-l border-line max-[820px]:border-l-0 max-[820px]:border-t" : ""}`}>
              <h3 className="eyebrow m-0 mb-2.5">{titulo}</h3>
              <Valor valor={obtener(e.salida, ruta)} elemento={e} ciego={ciego} onCita={(c) => onDocumento(c)} />
            </section>
          ))}
        </div>
      ) : (
        <div className={`px-4.5 py-3.5 text-sm ${e.estado_proceso === "error" ? "bg-err-bg text-err" : "bg-warn-bg text-warn"}`}>
          {e.motivo}{" "}
          {e.cv ? "El documento completo sigue disponible en «Ver documento completo»." : `Abre el fichero original${ciego ? " (quita el modo ciego para ver su nombre)" : ""}.`}
        </div>
      )}

      <div className="grid grid-cols-[minmax(0,1fr)_auto] gap-x-4 gap-y-2.5 border-t border-line bg-bg px-4.5 py-3 max-[820px]:grid-cols-1">
        <div className="flex flex-wrap items-center gap-1.5">
          {hechos.map((h, i) => <span key={i} className="etiqueta"><Texto texto={h} pii={e.pii} ciego={ciego} /></span>)}
        </div>
        <button type="button" className="btn" onClick={() => onDocumento(null)}>
          <FileText size={16} aria-hidden /> Ver documento completo
        </button>
        <div className="col-span-full">
          <label htmlFor={`nota-${e.id}`} className="mb-1 block text-xs text-muted">Tus notas (solo en este navegador)</label>
          <textarea
            id={`nota-${e.id}`}
            value={revision.nota}
            onChange={(ev) => onRevision({ ...revision, nota: ev.target.value })}
            placeholder={e.cotizacion ? "Qué has comprobado, a quién avisar, qué falta…" : "Preguntas para la entrevista, algo que la IA no ha señalado…"}
            className="min-h-14 w-full resize-y rounded-md border border-line-strong bg-surface px-2.5 py-2"
          />
        </div>
      </div>
    </article>
    </div>
  );
}
