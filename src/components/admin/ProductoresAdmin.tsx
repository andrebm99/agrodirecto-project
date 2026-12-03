"use client";

import { useState, type FormEvent } from "react";
import { Auditoria } from "@/components/admin/Auditoria";
import { EstadoError } from "@/components/EstadoError";
import { useConsulta } from "@/hooks/useConsulta";
import type { GestionState } from "@/hooks/useGestion";
import { ApiError, adminApi } from "@/services/api";

const ETIQUETAS = { suspender: "Suspender", reactivar: "Reactivar", reasignar: "Reasignar agente" };
type Operacion = keyof typeof ETIQUETAS;

export function ProductoresAdmin({
  gestion,
  version,
  alCambiar,
  setToast,
}: {
  gestion: GestionState;
  version: number;
  alCambiar: () => void;
  setToast: (mensaje: string) => void;
}) {
  const [accion, setAccion] = useState<{ tipo: Operacion; productorId: number } | null>(null);
  const [auditoriaId, setAuditoriaId] = useState<number | null>(null);
  const [agenteId, setAgenteId] = useState("");
  const [motivo, setMotivo] = useState("");
  const [error, setError] = useState("");
  const [enviando, setEnviando] = useState(false);
  const agentes = useConsulta(
    accion?.tipo === "reasignar" ? "admin-agentes-activos" : null,
    (signal) => adminApi.usuarios({ rol: "AGENTE", estado: "ACTIVO", verificado: true }, signal),
  );

  const abrir = (tipo: Operacion, productorId: number) => {
    setAccion({ tipo, productorId });
    setAgenteId("");
    setMotivo("");
    setError("");
  };
  const confirmar = async (evento: FormEvent<HTMLFormElement>) => {
    evento.preventDefault();
    if (!accion || enviando || !motivo.trim() || (accion.tipo === "reasignar" && !agenteId)) return;
    setEnviando(true);
    setError("");
    try {
      const id = accion.productorId;
      const razon = motivo.trim();
      if (accion.tipo === "reasignar") {
        await adminApi.reasignarAgente(id, Number(agenteId), razon);
      } else if (accion.tipo === "suspender") {
        await adminApi.suspenderProductor(id, razon);
      } else {
        await adminApi.reactivarProductor(id, razon);
      }
      setAccion(null);
      setAuditoriaId(id);
      alCambiar();
      setToast("El cambio quedó registrado en la auditoría.");
    } catch (fallo) {
      setError(fallo instanceof ApiError ? fallo.message : "No pudimos actualizar al productor.");
    } finally {
      setEnviando(false);
    }
  };

  if (gestion.error) return <EstadoError mensaje={gestion.error} reintentar={gestion.recargar} />;
  return (
    <>
      {gestion.cargando && <p role="status">Cargando productores…</p>}
      {!gestion.cargando && !gestion.productores.length && <p>No hay productores registrados.</p>}
      <ul className="lista-pedidos">
        {gestion.productores.map((productor) => {
          const suspendido = productor.estado === "SUSPENDIDO";
          return (
            <li className="producto-gestion" key={productor.id}>
              <div className="pedido-cabecera">
                <div>
                  <h2>{productor.nombreComercial}</h2>
                  <p>
                    {productor.provincia}, {productor.region} · Agente:{" "}
                    {productor.agente ?? "Sin asignar"}
                  </p>
                </div>
                <span className={`status-badge status-${suspendido ? "danger" : "success"}`}>
                  {suspendido ? "Suspendido" : "Activo"}
                </span>
              </div>
              <div className="acciones-fila mt-3 mb-0">
                <button
                  type="button"
                  className="btn btn-claro"
                  disabled={enviando || gestion.cargando}
                  onClick={() => abrir(suspendido ? "reactivar" : "suspender", productor.id)}
                >
                  {suspendido ? "Reactivar" : "Suspender"}
                </button>
                <button
                  type="button"
                  className="btn btn-claro"
                  disabled={enviando}
                  onClick={() => abrir("reasignar", productor.id)}
                >
                  Reasignar agente
                </button>
                <button
                  type="button"
                  className="btn btn-claro"
                  aria-expanded={auditoriaId === productor.id}
                  onClick={() => setAuditoriaId(auditoriaId === productor.id ? null : productor.id)}
                >
                  {auditoriaId === productor.id ? "Ocultar auditoría" : "Ver auditoría"}
                </button>
              </div>
              {accion?.productorId === productor.id && (
                <form className="panel-accion" onSubmit={confirmar}>
                  <h3 className="form-seccion">
                    {ETIQUETAS[accion.tipo]} · {productor.nombreComercial}
                  </h3>
                  {accion.tipo === "reasignar" && (
                    <>
                      <label className="campo">
                        Agente responsable
                        <select
                          className="form-select"
                          value={agenteId}
                          required
                          disabled={enviando || agentes.cargando}
                          onChange={(evento) => setAgenteId(evento.target.value)}
                        >
                          <option value="">Elige un agente verificado</option>
                          {agentes.datos?.map((agente) => (
                            <option key={agente.id} value={agente.id}>
                              {agente.nombre} · {agente.email}
                            </option>
                          ))}
                        </select>
                      </label>
                      {agentes.cargando && <p role="status">Cargando agentes…</p>}
                      {agentes.error && (
                        <EstadoError mensaje={agentes.error} reintentar={agentes.recargar} />
                      )}
                      {!agentes.error && !agentes.cargando && !agentes.datos?.length && (
                        <p>No hay agentes activos y verificados.</p>
                      )}
                    </>
                  )}
                  <label className="campo">
                    Motivo para la auditoría
                    <textarea
                      className="form-control"
                      required
                      maxLength={400}
                      value={motivo}
                      onChange={(evento) => setMotivo(evento.target.value)}
                    />
                  </label>
                  {error && <EstadoError mensaje={error} />}
                  <div className="acciones-fila mb-0">
                    <button
                      type="submit"
                      className={`btn ${accion.tipo === "suspender" ? "btn-danger" : "btn-brand"}`}
                      disabled={
                        enviando || !motivo.trim() || (accion.tipo === "reasignar" && !agenteId)
                      }
                    >
                      {enviando ? "Guardando…" : "Confirmar cambio"}
                    </button>
                    <button
                      type="button"
                      className="btn btn-claro"
                      disabled={enviando}
                      onClick={() => setAccion(null)}
                    >
                      Cancelar
                    </button>
                  </div>
                </form>
              )}
              {auditoriaId === productor.id && (
                <div className="panel-accion">
                  <h3 className="form-seccion">Auditoría de {productor.nombreComercial}</h3>
                  <Auditoria productorId={productor.id} version={version} />
                </div>
              )}
            </li>
          );
        })}
      </ul>
    </>
  );
}
