import { useEffect, useState } from "react";
import type { EstadoLocal } from "./tipos";

/** Estados y notas manuales: solo en este navegador. Sin almacenamiento, el informe sigue funcionando. */
export function useEstadoLocal(idInforme: string) {
  const clave = `kaizen-rrhh:informe:${idInforme}`;
  const [estado, setEstado] = useState<EstadoLocal>(() => {
    const inicial: EstadoLocal = { ciego: true, revisiones: {} };
    try {
      const guardado = localStorage.getItem(clave);
      return guardado ? { ...inicial, ...(JSON.parse(guardado) as EstadoLocal) } : inicial;
    } catch {
      return inicial;
    }
  });
  useEffect(() => {
    try {
      localStorage.setItem(clave, JSON.stringify(estado));
    } catch {
      /* navegador sin almacenamiento: las notas viven mientras la pestaña esté abierta */
    }
  }, [clave, estado]);
  return [estado, setEstado] as const;
}
