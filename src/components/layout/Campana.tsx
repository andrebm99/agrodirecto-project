"use client";

import { useEffect, useId, useRef, useState } from "react";

import { EstadoError } from "@/components/EstadoError";
import { Icon } from "@/components/Icon";
import { useConsulta } from "@/hooks/useConsulta";
import { ApiError, notificacionesApi } from "@/services/api";
import type { Usuario } from "@/types/api";
import { fecha } from "@/utils/format";

/** Avisos del usuario. Se actualiza con cada evento en tiempo real (`version`). */
export function Campana({ usuario, version }: { usuario: Usuario | null; version: number }) {
  const [abierta, setAbierta] = useState(false);
  const [marcando, setMarcando] = useState(false);
  const [errorAccion, setErrorAccion] = useState("");
  const disparador = useRef<HTMLButtonElement>(null);
  const cerrarBoton = useRef<HTMLButtonElement>(null);
  const panelId = useId();
  const bandeja = useConsulta(
    usuario ? `bandeja:${usuario.id}:${version}` : null,
    (signal) => notificacionesApi.bandeja(signal),
    {
      mantenerAnteriores: true,
    },
  );
  useEffect(() => {
    if (!abierta || !usuario) return;
    cerrarBoton.current?.focus();
    const alPulsar = (evento: KeyboardEvent) => {
      if (evento.key === "Escape") {
        evento.preventDefault();
        setAbierta(false);
        disparador.current?.focus();
      }
    };
    window.addEventListener("keydown", alPulsar);
    return () => window.removeEventListener("keydown", alPulsar);
  }, [abierta, usuario]);

  if (!usuario) return null;
  const datos = bandeja.datos;
  const noLeidas = datos?.noLeidas ?? 0;
  const cerrar = () => {
    setAbierta(false);
    disparador.current?.focus();
  };
  const marcar = async () => {
    if (marcando) return;
    setMarcando(true);
    setErrorAccion("");
    try {
      await notificacionesApi.marcarTodas();
      bandeja.recargar();
    } catch (error) {
      setErrorAccion(
        error instanceof ApiError ? error.message : "No pudimos marcar los avisos como leídos.",
      );
    } finally {
      setMarcando(false);
    }
  };

  return (
    <div className="campana">
      <button
        className="cart-link"
        ref={disparador}
        type="button"
        onClick={() => (abierta ? cerrar() : setAbierta(true))}
        aria-expanded={abierta}
        aria-controls={abierta ? panelId : undefined}
        aria-haspopup="dialog"
        aria-label={noLeidas ? `${noLeidas} avisos sin leer` : "Avisos"}
      >
        <Icon name="bell" size={20} />
        {noLeidas ? <span className="cart-badge">{noLeidas}</span> : null}
      </button>
      {abierta ? (
        <div className="campana-panel" id={panelId} role="dialog" aria-label="Avisos">
          <div className="campana-cabecera">
            <strong>Avisos</strong>
            <button type="button" ref={cerrarBoton} className="enlace-texto" onClick={cerrar}>
              Cerrar
            </button>
          </div>
          {noLeidas > 0 && !errorAccion && (
            <button
              type="button"
              className="enlace-texto mb-2"
              disabled={marcando}
              onClick={marcar}
            >
              {marcando ? "Marcando…" : "Marcar como leídos"}
            </button>
          )}
          {errorAccion && <EstadoError mensaje={errorAccion} reintentar={marcar} />}
          {bandeja.error ? (
            <EstadoError mensaje={bandeja.error} reintentar={bandeja.recargar} />
          ) : datos?.notificaciones.length ? (
            <ul>
              {datos.notificaciones.slice(0, 12).map((n) => (
                <li key={n.id} className={n.leida ? "" : "nueva"}>
                  <p>{n.mensaje}</p>
                  <small>{fecha(n.creadaEn)}</small>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-muted mb-0">
              {bandeja.cargando ? "Cargando avisos…" : "No tienes avisos todavía."}
            </p>
          )}
        </div>
      ) : null}
    </div>
  );
}
