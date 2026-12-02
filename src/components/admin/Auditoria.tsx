"use client";

import { EstadoError } from "@/components/EstadoError";
import { useConsulta } from "@/hooks/useConsulta";
import { adminApi } from "@/services/api";
import { fecha } from "@/utils/format";

export function Auditoria({ version, productorId }: { version: number; productorId?: number }) {
  const { datos, error, cargando, recargar } = useConsulta(
    `admin-auditoria:${productorId ?? "toda"}:${version}`,
    (signal) =>
      adminApi.auditoria(
        productorId ? { objetivo: "PRODUCTOR", objetivoId: productorId } : {},
        signal,
      ),
  );
  if (error) return <EstadoError mensaje={error} reintentar={recargar} />;
  if (cargando)
    return (
      <p className="text-muted" role="status">
        Cargando auditoría…
      </p>
    );
  if (!datos?.length) return <p className="text-muted">Aún no hay acciones registradas.</p>;
  return (
    <ol className="historial">
      {datos.map((accion) => (
        <li key={accion.id}>
          <strong>{accion.tipo.replaceAll("_", " ").toLowerCase()}</strong>
          {" · "}
          {accion.objetivo.toLowerCase()} {accion.objetivoId} · {accion.administrador} ·{" "}
          {fecha(accion.fecha)}
          {accion.detalle && <span> · {accion.detalle}</span>}
        </li>
      ))}
    </ol>
  );
}
