import { pedidosApi } from "@/services/api/pedidos";
import type { EstadoPedido, ItemPedido, Pedido, PedidoSolicitud } from "@/types/api";

type LineaCarrito = ItemPedido & { productorId: number };

function claveLineas(lineas: readonly ItemPedido[]): string {
  const cantidades = lineas.map(({ formatoId, cantidad }) => [formatoId, cantidad]);
  cantidades.sort(([formatoA], [formatoB]) => formatoA - formatoB);
  return JSON.stringify(cantidades);
}

export function claveCarrito(lineas: readonly LineaCarrito[]): string {
  return `${lineas[0]?.productorId ?? ""}:${claveLineas(lineas)}`;
}

export function buscarPedidoPendiente<
  T extends { estado: EstadoPedido; productor: { id: number }; lineas: ItemPedido[] },
>(lineas: readonly LineaCarrito[], pedidos: T[]): T | undefined {
  if (!lineas.length) return undefined;
  const productorId = lineas[0].productorId;
  const contenido = claveLineas(lineas);
  return pedidos.find(
    (pedido) =>
      pedido.estado === "PENDIENTE_PAGO" &&
      pedido.productor.id === productorId &&
      claveLineas(pedido.lineas) === contenido,
  );
}

export async function recuperarPedidoPendiente(
  lineas: readonly LineaCarrito[],
  signal?: AbortSignal,
) {
  return (
    buscarPedidoPendiente(lineas, await pedidosApi.misPedidos("PENDIENTE_PAGO", signal)) ?? null
  );
}

const creaciones = new Map<string, Promise<Pedido>>();

export async function crearOReutilizarPedido(
  compradorId: number,
  lineas: readonly LineaCarrito[],
  solicitud: PedidoSolicitud,
): Promise<Pedido> {
  const clave = `agrodirecto-checkout:${compradorId}:${claveCarrito(lineas)}`;
  const actual = creaciones.get(clave);
  if (actual) return actual;

  const crear = async () => (await recuperarPedidoPendiente(lineas)) ?? pedidosApi.crear(solicitud);
  // Vuelve a consultar dentro del bloqueo para que dos pestañas compartan la misma reserva.
  const nueva = Promise.resolve(
    typeof navigator !== "undefined" && navigator.locks
      ? navigator.locks.request(clave, crear)
      : crear(),
  );
  creaciones.set(clave, nueva);
  try {
    return await nueva;
  } finally {
    creaciones.delete(clave);
  }
}
