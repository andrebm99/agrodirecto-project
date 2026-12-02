"use client";

import { useEffect, useSyncExternalStore } from "react";
import { AVISO_CONFIGURACION_API } from "@/config/api";
import { hayPeticionesLentas, observarPeticionesLentas } from "@/services/api/cliente";

export function EstadoApi() {
  const esperando = useSyncExternalStore(
    observarPeticionesLentas,
    hayPeticionesLentas,
    () => false,
  );
  useEffect(() => {
    if (AVISO_CONFIGURACION_API) console.warn(AVISO_CONFIGURACION_API);
  }, []);

  if (AVISO_CONFIGURACION_API) {
    return (
      <p className="aviso aviso-error container mt-3" role="alert">
        {AVISO_CONFIGURACION_API}
      </p>
    );
  }
  return (
    <div role="status">
      {esperando && (
        <p className="aviso aviso-info container mt-3">
          La API está despertando, puede tardar hasta un minuto…
        </p>
      )}
    </div>
  );
}
