import type { Elemento, EstadoFila, FilaComparacion, RevisionCotizacion } from "../tipos";
import { citaDeFila, DATOS_NOMINA, detalleCalculo, diferencia, ETIQUETAS_CONCEPTO, euros, filasVisibles, obtener } from "../util";
import { Texto } from "./Texto";

interface Props {
  elemento: Elemento;
  cotizacion: RevisionCotizacion;
  ciego: boolean;
  onCita: (cita: string) => void;
}

const ESTADO: Record<EstadoFila, [etiqueta: string, clase: string]> = {
  cuadra: ["Cuadra", "bg-ok-bg text-ok"],
  revisar: ["Revisar", "bg-revisar-bg text-revisar"],
  no_calculable: ["Sin calcular", "bg-surface-alt text-muted"],
  no_figura: ["No figura", "bg-warn-bg text-warn"],
};

const PARTES = [
  ["trabajador", "Cuotas de la persona trabajadora"],
  ["empresa", "Aportación de la empresa"],
] as const;

function Etiqueta({ estado }: { estado: EstadoFila }) {
  const [texto, clase] = ESTADO[estado];
  return <span className={`pildora px-2 text-[11.5px] ${clase}`}>{texto}</span>;
}

function BotonCita({ cita, onCita, texto = "Ver en la nómina" }: { cita: string; onCita: (c: string) => void; texto?: string }) {
  return (
    <button type="button" onClick={() => onCita(cita)} className="cursor-pointer text-[12.5px] whitespace-nowrap text-body underline decoration-primary decoration-2 underline-offset-3 hover:text-ink">
      {texto}
    </button>
  );
}

function Fila({ fila, cotizacion, elemento, ciego, onCita }: Omit<Props, "cotizacion"> & { fila: FilaComparacion; cotizacion: RevisionCotizacion }) {
  const cita = citaDeFila(elemento.salida, fila);
  const detalle = detalleCalculo(cotizacion, fila);
  const revisar = fila.estado === "revisar";
  return (
    <tr className={`border-t border-line align-top ${revisar ? "bg-revisar-bg" : ""}`}>
      <td className="py-2.5 pr-3 pl-1">
        <div className={revisar ? "font-semibold" : ""}>{ETIQUETAS_CONCEPTO[fila.concepto] ?? fila.concepto}</div>
        {cita ? <BotonCita cita={cita} onCita={onCita} /> : null}
      </td>
      <td className="py-2.5 pr-3 text-right font-mono tabular-nums whitespace-nowrap">{euros(fila.nomina)}</td>
      <td className="py-2.5 pr-3 text-right font-mono tabular-nums">
        <span className="whitespace-nowrap">{euros(fila.calculado)}</span>
        {detalle ? <div className="text-[11.5px] text-muted">{detalle}</div> : null}
      </td>
      <td className={`py-2.5 pr-3 text-right font-mono tabular-nums whitespace-nowrap ${revisar ? "font-semibold text-revisar" : "text-muted"}`}>
        {revisar ? <span className="subrayado">{diferencia(fila.diferencia)}</span> : diferencia(fila.diferencia)}
      </td>
      <td className="py-2.5 pr-1">
        <Etiqueta estado={fila.estado} />
        {fila.nota && fila.estado !== "cuadra" ? <div className="mt-1 max-w-[30ch] text-[12.5px] text-body"><Texto texto={fila.nota} pii={elemento.pii} ciego={ciego} /></div> : null}
      </td>
    </tr>
  );
}

/** Revisión de una nómina: lo que dice la nómina frente a lo que calcula el código, con las citas. */
export function Cotizacion({ elemento, cotizacion, ciego, onCita }: Props) {
  const fuente = cotizacion.calculo?.fuente;
  const t = (s: string) => <Texto texto={s} pii={elemento.pii} ciego={ciego} />;
  const visibles = filasVisibles(cotizacion);
  const avisos = cotizacion.calculo?.avisos ?? [];
  const grupos = PARTES.map(([parte, titulo]) => ({ parte, titulo, filas: visibles.filter((f) => f.parte === parte) })).filter((g) => g.filas.length);
  const sinEmpresa = !grupos.some((g) => g.parte === "empresa");
  const datos = DATOS_NOMINA.filter(([clave]) => obtener(elemento.salida, `datos.${clave}`) != null);

  return (
    <div className="grid">
      <section className="px-4.5 pt-3.5 pb-4">
        <h3 className="eyebrow m-0 mb-2">La nómina frente al cálculo del código</h3>
        {cotizacion.estado === "no_calculable" ? (
          <p className="m-0 rounded-md bg-warn-bg px-3 py-2 text-sm text-warn">
            No se ha podido calcular: {t(cotizacion.motivo)} Revisa la nómina a mano.
          </p>
        ) : (
          <div className="overflow-x-auto">
            {avisos.length ? (
              <ul className="mt-0 mb-3 list-none rounded-md bg-warn-bg px-3 py-2 text-sm text-warn">{avisos.map((a, i) => <li key={i}>{t(a)}</li>)}</ul>
            ) : null}
            <table className="w-full min-w-[600px] border-collapse text-sm">
              <thead>
                <tr className="text-left text-[12px] text-muted">
                  <th scope="col" className="pb-1.5 pl-1 font-normal">Concepto</th>
                  <th scope="col" className="pb-1.5 pr-3 text-right font-normal">Dice la nómina</th>
                  <th scope="col" className="pb-1.5 pr-3 text-right font-normal">Calcula el código</th>
                  <th scope="col" className="pb-1.5 pr-3 text-right font-normal">Diferencia</th>
                  <th scope="col" className="pb-1.5 font-normal">Estado</th>
                </tr>
              </thead>
              {grupos.map((g) => (
                <tbody key={g.parte}>
                  {grupos.length > 1 ? (
                    <tr>
                      <th scope="colgroup" colSpan={5} className="pt-3 pb-1 pl-1 text-left text-[12.5px] font-semibold text-ink">{g.titulo}</th>
                    </tr>
                  ) : null}
                  {g.filas.map((f, i) => (
                    <Fila key={`${f.concepto}-${f.parte}-${i}`} fila={f} cotizacion={cotizacion} elemento={elemento} ciego={ciego} onCita={onCita} />
                  ))}
                </tbody>
              ))}
            </table>
            {sinEmpresa ? <p className="mt-2 mb-0 text-[12.5px] text-muted">La nómina no muestra la aportación de la empresa: esa parte no se compara.</p> : null}
          </div>
        )}
      </section>

      <details className="group border-t border-line">
        <summary className="cursor-pointer px-4.5 py-2.5 text-[13px] text-body hover:text-ink">
          Datos que ha copiado Claude ({datos.length}) y cómo se ha calculado
        </summary>
        <div className="grid gap-3 px-4.5 pb-4">
          <dl className="m-0 grid grid-cols-[max-content_minmax(0,1fr)] gap-x-4 gap-y-1.5 text-sm max-[560px]:grid-cols-1">
            {DATOS_NOMINA.map(([clave, etiqueta, esImporte]) => {
              const dato = obtener(elemento.salida, `datos.${clave}`) as { valor: string | number | null; cita: string | null; cita_verificada?: boolean } | undefined;
              const valor = dato?.valor;
              return (
                <div key={clave} className="contents">
                  <dt className="text-muted">{etiqueta}</dt>
                  <dd className="m-0 [overflow-wrap:anywhere]">
                    {valor == null ? <span className="italic text-muted">No consta</span> : <span className="font-semibold">{esImporte && typeof valor === "number" ? euros(valor) : t(String(valor))}</span>}
                    {dato?.cita ? (
                      <span className="ml-2 text-[12.5px] text-body">
                        <mark>«{t(dato.cita)}»</mark>{" "}
                        {dato.cita_verificada === false ? <span className="rounded bg-err-bg px-1 font-mono text-[10.5px] uppercase text-err">Cita no verificada</span> : null}{" "}
                        <BotonCita cita={dato.cita} onCita={onCita} texto="Ver" />
                      </span>
                    ) : null}
                  </dd>
                </div>
              );
            })}
          </dl>
          {cotizacion.notas.length ? (
            <ul className="m-0 pl-4.5 text-[13px] text-body">
              <li>No se comprueban: contingencias profesionales (AT y EP), bonificaciones, incapacidad temporal, atrasos, pluriempleo, regímenes especiales ni IRPF.</li>
              {cotizacion.notas.map((n, i) => <li key={i}>{t(n)}</li>)}</ul>
          ) : null}
        </div>
      </details>

      <p className="m-0 border-t border-line px-4.5 py-2.5 text-[12.5px] text-muted">
        {fuente ? (
          <>
            Tipos y bases de la{" "}
            <a href={fuente.url} target="_blank" rel="noreferrer" className="text-ink underline decoration-primary underline-offset-3">{fuente.norma.split(",").slice(0, 2).join(",")}</a>{" "}
            ({fuente.boe}).{fuente.revisada ? "" : " Cifras pendientes de revisión humana."}{" "}
          </>
        ) : null}
        El cálculo lo hace el código, no la IA. «Revisar» es un aviso, no una conclusión: decides tú.
      </p>
    </div>
  );
}
