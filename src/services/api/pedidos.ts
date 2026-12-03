import type { Cotizacion, EstadoPedido, MetodoPago, Pedido, PedidoSolicitud } from "@/types/api";
import { ApiError, api, consulta } from "./cliente";

type RespuestaPago = {
  estado: "RETENIDO" | "PENDIENTE";
  urlCheckout: string | null;
};

async function pagar(
  id: number,
  metodo: MetodoPago,
  numeroOperacion?: string,
): Promise<RespuestaPago> {
  const datos = await api.post<Pedido | RespuestaPago>(`/api/pedidos/${id}/pago`, {
    metodo,
    numeroOperacion,
  });
  if (datos && "urlCheckout" in datos) {
    if (datos.estado === "RETENIDO" && !datos.urlCheckout) {
      return { estado: "RETENIDO", urlCheckout: null };
    }
    if (datos.estado === "PENDIENTE" && datos.urlCheckout) {
      const url = URL.parse(datos.urlCheckout);
      if (url?.protocol === "https:") return { estado: "PENDIENTE", urlCheckout: url.href };
    }
  } else if (datos && "pago" in datos && datos.pago?.estado === "RETENIDO") {
    // El backend simulado anterior devuelve el pedido completo.
    return { estado: "RETENIDO", urlCheckout: null };
  }
  throw new ApiError(
    0,
    "No pudimos confirmar el inicio del pago. Revisa el estado en Mis pedidos.",
  );
}

/** Lado del comprador. */
export const pedidosApi = {
  cotizar: (datos: PedidoSolicitud, signal?: AbortSignal) =>
    api.post<Cotizacion>("/api/pedidos/cotizacion", datos, { signal }),
  crear: (datos: PedidoSolicitud) => api.post<Pedido>("/api/pedidos", datos),
  misPedidos: (estado?: EstadoPedido, signal?: AbortSignal) =>
    api.get<Pedido[]>(`/api/pedidos${consulta({ estado })}`, { signal }),
  detalle: (id: number, signal?: AbortSignal) => api.get<Pedido>(`/api/pedidos/${id}`, { signal }),
  pagar,
  cancelar: (id: number, motivo?: string) =>
    api.post<Pedido>(`/api/pedidos/${id}/cancelar`, { motivo }),
  confirmarRecepcion: (id: number) => api.post<Pedido>(`/api/pedidos/${id}/confirmar-recepcion`),
};

/** Lado del agricultor, su agente o la administración. */
export const pedidosRecibidosApi = {
  listar: (filtro: { productorId?: number; estado?: EstadoPedido } = {}) =>
    api.get<Pedido[]>(`/api/gestion/pedidos${consulta(filtro)}`),
  aceptar: (id: number) => api.post<Pedido>(`/api/gestion/pedidos/${id}/aceptar`),
  rechazar: (id: number, motivo?: string) =>
    api.post<Pedido>(`/api/gestion/pedidos/${id}/rechazar`, { motivo }),
  avanzar: (
    id: number,
    estado: "EN_PREPARACION" | "LISTO_PARA_ENTREGA" | "ENTREGADO",
    comentario?: string,
  ) => api.post<Pedido>(`/api/gestion/pedidos/${id}/estado`, { estado, comentario }),
};
