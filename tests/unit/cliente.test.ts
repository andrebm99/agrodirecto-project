import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { API_URL } from "@/config/api";
import {
  ApiError,
  api,
  consulta,
  hayPeticionesLentas,
  observarPeticionesLentas,
} from "@/services/api/cliente";
import { EVENTO_SESION_EXPIRADA, guardarToken, leerToken } from "@/services/api/sesion";

/** Almacenamiento en memoria para simular sessionStorage/localStorage en Node. */
function almacen(): Storage {
  const datos = new Map<string, string>();
  return {
    get length() {
      return datos.size;
    },
    clear: () => datos.clear(),
    getItem: (k) => datos.get(k) ?? null,
    key: (i) => [...datos.keys()][i] ?? null,
    removeItem: (k) => void datos.delete(k),
    setItem: (k, v) => void datos.set(k, v),
  };
}

function respuesta(estado: number, cuerpo?: unknown) {
  return new Response(cuerpo === undefined ? null : JSON.stringify(cuerpo), { status: estado });
}

describe("cliente de la API", () => {
  let eventos: EventTarget;
  let fetchSimulado: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    eventos = new EventTarget();
    vi.stubGlobal(
      "window",
      Object.assign(eventos, { sessionStorage: almacen(), localStorage: almacen() }),
    );
    fetchSimulado = vi.fn();
    vi.stubGlobal("fetch", fetchSimulado);
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it("envía el token guardado como Bearer", async () => {
    guardarToken("abc.def.ghi", false);
    fetchSimulado.mockResolvedValue(respuesta(200, { id: 1 }));

    await api.get("/api/auth/yo");

    const [url, opciones] = fetchSimulado.mock.calls[0];
    expect(url).toBe(`${API_URL}/api/auth/yo`);
    expect(opciones.headers.Authorization).toBe("Bearer abc.def.ghi");
    expect(opciones.headers["Accept-Language"]).toBe("es-PE");
  });

  it("no envía el token en peticiones públicas", async () => {
    guardarToken("abc", true);
    fetchSimulado.mockResolvedValue(respuesta(200, []));
    await api.get("/api/productos", { sinToken: true });
    expect(fetchSimulado.mock.calls[0][1].headers.Authorization).toBeUndefined();
  });

  it("traduce el error del backend con su regla de negocio", async () => {
    fetchSimulado.mockResolvedValue(
      respuesta(422, {
        estado: 422,
        regla: "RN-01",
        mensaje: "Cada pedido agrupa productos de un solo productor.",
        detalles: [],
      }),
    );

    const error = await api.post("/api/pedidos", {}).catch((e) => e);

    expect(error).toBeInstanceOf(ApiError);
    expect(error).toMatchObject({
      estado: 422,
      regla: "RN-01",
      message: "Cada pedido agrupa productos de un solo productor.",
    });
  });

  it("al recibir 401 borra la sesión y avisa a la aplicación", async () => {
    guardarToken("vencido", true);
    const aviso = vi.fn();
    eventos.addEventListener(EVENTO_SESION_EXPIRADA, aviso);
    fetchSimulado.mockResolvedValue(
      respuesta(401, { estado: 401, mensaje: "Debes iniciar sesión o tu sesión expiró." }),
    );

    await expect(api.get("/api/pedidos")).rejects.toMatchObject({ estado: 401 });
    expect(leerToken()).toBeNull();
    expect(aviso).toHaveBeenCalledOnce();
  });

  it("explica en lenguaje simple cuando no hay conexión", async () => {
    fetchSimulado.mockRejectedValue(new TypeError("Failed to fetch"));
    await expect(api.get("/api/productos")).rejects.toMatchObject({
      estado: 0,
      message: expect.stringContaining("No pudimos conectar"),
    });
  });

  it("acepta respuestas sin cuerpo (204)", async () => {
    fetchSimulado.mockResolvedValue(respuesta(204));
    await expect(api.delete("/api/favoritos/3")).resolves.toBeUndefined();
  });

  it("traduce HTML de la pasarela sin reintentar una escritura", async () => {
    fetchSimulado.mockResolvedValue(new Response("<h1>Bad Gateway</h1>", { status: 502 }));
    await expect(api.post("/api/pedidos", {})).rejects.toMatchObject({
      name: "ApiError",
      estado: 502,
      regla: "SERVICIO_NO_DISPONIBLE",
    });
    expect(fetchSimulado).toHaveBeenCalledOnce();
  });

  it("reintenta GET una vez tras un 503", async () => {
    vi.useFakeTimers();
    fetchSimulado
      .mockResolvedValueOnce(new Response("<h1>Service Unavailable</h1>", { status: 503 }))
      .mockResolvedValueOnce(respuesta(200, [{ id: 1 }]));

    const resultado = expect(api.get("/api/productos")).resolves.toEqual([{ id: 1 }]);
    await vi.advanceTimersByTimeAsync(1_000);

    await resultado;
    expect(fetchSimulado).toHaveBeenCalledTimes(2);
  });

  it("muestra y retira el aviso al cruzar cuatro segundos y agotar la espera", async () => {
    vi.useFakeTimers();
    fetchSimulado.mockImplementation(
      (_url, { signal }) =>
        new Promise((_resolve, reject) => {
          signal.addEventListener("abort", () => reject(signal.reason), { once: true });
        }),
    );
    const cambio = vi.fn();
    const dejarDeObservar = observarPeticionesLentas(cambio);
    try {
      const pendiente = api.get("/api/productos");
      const resultado = expect(pendiente).rejects.toMatchObject({
        regla: "SERVICIO_NO_DISPONIBLE",
      });
      await vi.advanceTimersByTimeAsync(3_999);
      expect(hayPeticionesLentas()).toBe(false);
      await vi.advanceTimersByTimeAsync(1);
      expect(hayPeticionesLentas()).toBe(true);
      await vi.advanceTimersByTimeAsync(70_000);
      await resultado;
      expect(hayPeticionesLentas()).toBe(false);
      expect(cambio).toHaveBeenCalledTimes(2);
    } finally {
      dejarDeObservar();
    }
  });

  it("arma la consulta ignorando filtros vacíos", () => {
    expect(consulta({ q: "café", categoria: "", organico: true, productorId: undefined })).toBe(
      "?q=caf%C3%A9&organico=true",
    );
    expect(consulta({})).toBe("");
  });
});
