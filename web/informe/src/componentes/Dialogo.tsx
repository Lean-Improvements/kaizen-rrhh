import { X } from "lucide-react";
import { useEffect, useRef, type ReactNode } from "react";

/** <dialog> nativo: accesible, con foco atrapado y cierre con Escape. */
export function Dialogo({ abierto, titulo, onCerrar, children }: { abierto: boolean; titulo: string; onCerrar: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (abierto && !d.open) d.showModal();
    if (!abierto && d.open) d.close();
  }, [abierto]);
  return (
    <dialog
      ref={ref}
      onClose={onCerrar}
      onClick={(ev) => ev.target === ref.current && onCerrar()}
      aria-label={titulo}
      className="m-auto max-h-[calc(100vh-48px)] w-[min(760px,calc(100vw-32px))] rounded-xl border border-line bg-surface p-0 text-ink"
    >
      <div className="sticky top-0 flex items-center justify-between gap-3 border-b border-line bg-surface px-4 py-3">
        <h2 className="m-0 text-base font-semibold">{titulo}</h2>
        <button type="button" className="btn" onClick={onCerrar}>
          <X size={16} aria-hidden /> Cerrar
        </button>
      </div>
      <div className="overflow-auto px-5 py-4">{children}</div>
    </dialog>
  );
}
