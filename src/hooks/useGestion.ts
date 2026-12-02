"use client";

import { useEffect, useState } from "react";

import { useConsulta } from "@/hooks/useConsulta";
import type { SesionState } from "@/hooks/useSesion";
import { productoresApi } from "@/services/api";
import type { View } from "@/types/domain";

/**
 * Agricultores que el usuario administra: el propio perfil (productor), los de sus agricultores (agente)
 * o todos (administración). Recuerda cuál se está gestionando en el panel.
 */
export function useGestion(sesion: SesionState, vista: View) {
  const rol = sesion.rol;
  const usuarioId = sesion.usuario?.id;
  const habilitado = rol === "productor" || rol === "agente" || rol === "administrador";
  const vistaAgente =
    rol === "agente" && ["productor", "recibidos", "publicar"].includes(vista) ? vista : "";
  const { datos, cargando, error, recargar } = useConsulta(
    habilitado && usuarioId ? `gestionados:${usuarioId}:${vistaAgente}` : null,
    async (signal) => ({ usuarioId, productores: await productoresApi.gestionados(signal) }),
    { mantenerAnteriores: true },
  );
  useEffect(() => {
    if (rol !== "agente" || !usuarioId) return;
    window.addEventListener("focus", recargar);
    return () => window.removeEventListener("focus", recargar);
  }, [rol, usuarioId, recargar]);
  const [elegido, setElegido] = useState<number | null>(null);
  const productores = datos?.usuarioId === usuarioId ? (datos?.productores ?? []) : [];
  const activo = productores.find((p) => p.id === elegido) ?? productores[0] ?? null;

  return {
    productores,
    activo,
    elegir: setElegido,
    cargando,
    error,
    recargar,
  };
}

export type GestionState = ReturnType<typeof useGestion>;
