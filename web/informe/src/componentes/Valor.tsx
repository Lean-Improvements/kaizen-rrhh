import type { Elemento } from "../tipos";
import { Texto } from "./Texto";

interface Props {
  valor: unknown;
  elemento: Elemento;
  ciego: boolean;
  onCita: (cita: string) => void;
}

type Citado = { texto?: string; valor?: string | number | null; nombre?: string; cita: string | null; cita_verificada?: boolean };
const esCitado = (v: unknown): v is Citado => !!v && typeof v === "object" && "cita" in v;

function ItemCitado({ item, elemento, ciego, onCita }: Omit<Props, "valor"> & { item: Citado }) {
  const t = (s: string) => <Texto texto={s} pii={elemento.pii} ciego={ciego} />;
  return (
    <li className="grid gap-1">
      <p className="m-0">
        {item.nombre && <strong className="font-semibold">{t(item.nombre)}: </strong>}
        {t(String(item.texto ?? item.valor ?? ""))}
      </p>
      {item.cita && (
        <blockquote className="m-0 border-l-2 border-line-strong pl-2.5 text-sm italic text-body [overflow-wrap:anywhere]">
          «{t(item.cita)}»
          {item.cita_verificada === false && (
            <span
              className="ml-1.5 inline-block rounded bg-err-bg px-1.5 font-mono text-[10.5px] uppercase not-italic tracking-wide text-err"
              title="El texto citado no se ha encontrado tal cual en el documento"
            >
              Cita no verificada
            </span>
          )}
          <button
            type="button"
            onClick={() => item.cita && onCita(item.cita)}
            className="ml-1 cursor-pointer whitespace-nowrap text-[12.5px] not-italic text-ink underline decoration-primary underline-offset-3"
          >
            Ver en el documento →
          </button>
        </blockquote>
      )}
    </li>
  );
}

/** Pinta cualquier salida de receta: listas de {texto|valor, cita}, objetos anidados, textos y listas de textos. */
export function Valor({ valor, elemento, ciego, onCita }: Props) {
  const comun = { elemento, ciego, onCita };
  if (valor == null || valor === "") return <p className="m-0 text-sm italic text-muted">No consta.</p>;
  if (typeof valor !== "object") return <p className="m-0"><Texto texto={String(valor)} pii={elemento.pii} ciego={ciego} /></p>;
  if (Array.isArray(valor)) {
    if (!valor.length) return <p className="m-0 text-sm italic text-muted">Nada que señalar en este apartado.</p>;
    if (valor.every((x) => typeof x !== "object"))
      return (
        <div className="flex flex-wrap gap-1.5">
          {valor.map((x, i) => <span key={i} className="etiqueta"><Texto texto={String(x)} pii={elemento.pii} ciego={ciego} /></span>)}
        </div>
      );
    return (
      <ul className="m-0 grid list-none gap-3.5 p-0">
        {valor.map((x, i) =>
          esCitado(x) ? <ItemCitado key={i} item={x} {...comun} /> : <li key={i}><Valor valor={x} {...comun} /></li>,
        )}
      </ul>
    );
  }
  if (esCitado(valor)) return <ul className="m-0 list-none p-0"><ItemCitado item={valor} {...comun} /></ul>;
  const entradas = Object.entries(valor as Record<string, unknown>);
  const simples = entradas.filter(([, x]) => x != null && x !== "" && typeof x !== "object");
  const complejos = entradas.filter(([, x]) => x && typeof x === "object");
  return (
    <div className="grid gap-1.5">
      {simples.length > 0 && (
        <strong className="font-semibold">
          <Texto texto={simples.map(([, x]) => String(x)).join(" · ")} pii={elemento.pii} ciego={ciego} />
        </strong>
      )}
      {complejos.map(([k, x]) => <Valor key={k} valor={x} {...comun} />)}
    </div>
  );
}
