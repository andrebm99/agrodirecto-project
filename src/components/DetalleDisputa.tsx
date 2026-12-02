"use client";

import { useEffect } from "react";
import { EstadoError } from "@/components/EstadoError";
import { useConsulta } from "@/hooks/useConsulta";
import { confianzaApi } from "@/services/api";
import { fecha } from "@/utils/format";
import { MOTIVO_RECLAMO, etiquetaDisputa, sugerencia } from "@/utils/pedido";

export function DetalleDisputa({ pedidoId, version }: { pedidoId: number; version: number }) {
  const { datos, error, regla, cargando, recargar } = useConsulta(
    `disputa:${pedidoId}:${version}`,
    (signal) => confianzaApi.disputaDePedido(pedidoId, signal),
    { mantenerAnteriores: true },
  );
  useEffect(() => {
    if (datos?.estado !== "ABIERTA" || cargando || error) return;
    // Los descargos pueden llegar sin un evento de cambio de pedido.
    const espera = window.setTimeout(recargar, 15_000);
    return () => window.clearTimeout(espera);
  }, [datos, cargando, error, recargar]);

  const etiqueta = datos ? etiquetaDisputa(datos.estado, Boolean(datos.descargo)) : null;
  return (
    <section className="panel-accion" aria-label="Estado de la disputa">
      <h3 className="form-seccion">Disputa del pedido</h3>
      {error && (
        <EstadoError mensaje={error} sugerencia={sugerencia(regla)} reintentar={recargar} />
      )}
      {datos && etiqueta ? (
        <div aria-live="polite">
          <span className={`status-badge status-${etiqueta.tono}`}>{etiqueta.texto}</span>
          <dl className="desglose mb-0 mt-2">
            <div>
              <dt>Motivo</dt>
              <dd>{MOTIVO_RECLAMO[datos.motivo].texto}</dd>
            </div>
            <div>
              <dt>Descargo del agricultor</dt>
              <dd>{datos.descargo ?? "Pendiente de respuesta"}</dd>
            </div>
            {datos.estado !== "ABIERTA" && (
              <div>
                <dt>Resolución{datos.resueltaEn ? ` · ${fecha(datos.resueltaEn)}` : ""}</dt>
                <dd>{datos.resolucion ?? etiqueta.texto}</dd>
              </div>
            )}
          </dl>
        </div>
      ) : (
        cargando && <p role="status">Cargando la disputa…</p>
      )}
    </section>
  );
}
