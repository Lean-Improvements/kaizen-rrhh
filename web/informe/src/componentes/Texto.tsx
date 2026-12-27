import { ocultar, type Segmento } from "../util";

export function Segmentos({ segmentos }: { segmentos: Segmento[] }) {
  return (
    <>
      {segmentos.map((s, i) => {
        const contenido = s.oculto ? (
          <span key={i} className="oculto" title="Oculto por el modo ciego">
            {s.texto}
          </span>
        ) : (
          s.texto
        );
        return s.marca ? (
          <mark key={i} data-cita>
            {contenido}
          </mark>
        ) : (
          <span key={i}>{contenido}</span>
        );
      })}
    </>
  );
}

/** Texto que tacha los datos personales cuando el modo ciego está activo. */
export function Texto({ texto, pii, ciego }: { texto: string; pii: string[]; ciego: boolean }) {
  return <Segmentos segmentos={ocultar(texto, pii, ciego)} />;
}
