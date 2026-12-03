import { afterEach, describe, expect, it, vi } from "vitest";
import { pedidosApi } from "@/services/api/pedidos";
import type { PedidoSolicitud } from "@/types/api";
import { buscarPedidoPendiente, crearOReutilizarPedido } from "@/utils/checkout";

const carrito = [
  { productoId: 2, productorId: 7, formatoId: 8, cantidad: 3 },
  { productoId: 2, productorId: 7, formatoId: 9, cantidad: 1 },
];
const pendiente = {
  id: 71,
  estado: "PENDIENTE_PAGO" as const,
  productor: { id: 7 },
  lineas: [
    { formatoId: 9, cantidad: 1 },
    { formatoId: 8, cantidad: 3 },
  ],
};
const solicitud: PedidoSolicitud = {
  items: carrito.map(({ formatoId, cantidad }) => ({ formatoId, cantidad })),
  modalidadEntrega: "ENTREGA_DEL_PRODUCTOR",
  regionDestino: "Lima",
  direccionEntrega: "Mercado",
};

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe("reutilización del pedido", () => {
  it("reutiliza las mismas cantidades y presentaciones aunque cambie su orden", () => {
    expect(buscarPedidoPendiente(carrito, [pendiente])).toBe(pendiente);
  });

  it("ignora pedidos pagados, de otro productor o con una cantidad distinta", () => {
    expect(buscarPedidoPendiente(carrito, [{ ...pendiente, estado: "PENDIENTE" }])).toBeUndefined();
    expect(
      buscarPedidoPendiente(carrito, [{ ...pendiente, productor: { id: 4 } }]),
    ).toBeUndefined();
    expect(
      buscarPedidoPendiente(carrito, [{ ...pendiente, lineas: [{ formatoId: 8, cantidad: 2 }] }]),
    ).toBeUndefined();
  });

  it("reconsulta el servidor y comparte una sola creación ante clics concurrentes", async () => {
    const fetchSimulado = vi
      .fn()
      .mockResolvedValueOnce(Response.json([]))
      .mockResolvedValueOnce(Response.json(pendiente, { status: 201 }));
    vi.stubGlobal("fetch", fetchSimulado);

    const resultados = await Promise.all([
      crearOReutilizarPedido(5, carrito, solicitud),
      crearOReutilizarPedido(5, carrito, solicitud),
    ]);
    expect(resultados).toEqual([pendiente, pendiente]);
    expect(fetchSimulado).toHaveBeenCalledTimes(2);
    expect(fetchSimulado.mock.calls[1][1].method).toBe("POST");

    fetchSimulado.mockResolvedValueOnce(Response.json([pendiente]));
    await expect(crearOReutilizarPedido(5, carrito, solicitud)).resolves.toEqual(pendiente);
    expect(fetchSimulado).toHaveBeenCalledTimes(3);
  });
});

describe("respuesta de pago", () => {
  it.each([
    [
      { pago: { estado: "RETENIDO" }, estado: "PENDIENTE" },
      { estado: "RETENIDO", urlCheckout: null },
    ],
    [
      { pagoId: 4, estado: "RETENIDO", urlCheckout: null },
      { estado: "RETENIDO", urlCheckout: null },
    ],
    [
      { pagoId: 4, estado: "PENDIENTE", urlCheckout: "https://sandbox.example/pago" },
      { estado: "PENDIENTE", urlCheckout: "https://sandbox.example/pago" },
    ],
  ])("interpreta la respuesta actual y el contrato nuevo", async (respuesta, esperado) => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(Response.json(respuesta)));
    await expect(pedidosApi.pagar(71, "YAPE")).resolves.toMatchObject(esperado);
  });
});
