"use client";

import { useState } from "react";
import { useConsulta } from "@/hooks/useConsulta";
import { confianzaApi } from "@/services/api";
import type { Pedido } from "@/types/api";

export type EstadoResena = "disponible" | "publicada" | "error" | null;

/** Las reseñas públicas incluyen el código del pedido. Se consultan una vez por productor. */
export function useResenasPedidos(pedidos: Pedido[], compradorId?: number) {
  const [publicadas, setPublicadas] = useState<Set<number>>(() => new Set());
  const productores = Array.from(
    new Set(
      pedidos
        .filter((pedido) => pedido.acciones.includes("CALIFICAR"))
        .map((pedido) => pedido.productor.id),
    ),
  ).sort((a, b) => a - b);
  const historial = useConsulta(
    compradorId && productores.length
      ? `resenas-pedidos:${compradorId}:${productores.join(",")}`
      : null,
    async (signal) => {
      const resultados = await Promise.allSettled(
        productores.map((id) => confianzaApi.resenas(id, signal)),
      );
      return new Map(
        resultados.map((resultado, indice) => [
          productores[indice],
          resultado.status === "fulfilled"
            ? new Set(resultado.value.map((resena) => resena.pedido))
            : null,
        ]),
      );
    },
    { mantenerAnteriores: true },
  );

  const estado = (pedido: Pedido): EstadoResena => {
    if (publicadas.has(pedido.id)) return "publicada";
    if (!pedido.acciones.includes("CALIFICAR")) return null;
    const codigos = historial.datos?.get(pedido.productor.id);
    if (codigos === null) return "error";
    if (!codigos) return null;
    return codigos.has(pedido.codigo) ? "publicada" : "disponible";
  };

  const registrar = (pedidoId: number) => {
    setPublicadas((actual) => new Set(actual).add(pedidoId));
  };

  return { estado, registrar, recargar: historial.recargar };
}
