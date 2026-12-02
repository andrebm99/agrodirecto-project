import { afterEach, describe, expect, it, vi } from "vitest";
import { leerTokenRestablecer, leerRuta } from "@/config/navigation";
import { authApi } from "@/services/api/auth";

afterEach(() => vi.unstubAllGlobals());

describe("recuperación de contraseña", () => {
  it("reconoce las rutas públicas y extrae el token solo desde restablecer", () => {
    expect(leerRuta("#olvide")).toEqual({ vista: "olvide" });
    expect(leerRuta("#restablecer?token=a%2Bb")).toEqual({ vista: "restablecer" });
    expect(leerTokenRestablecer("#restablecer?token=a%2Bb")).toBe("a+b");
    expect(leerTokenRestablecer("#restablecer", "?token=token-del-correo")).toBe(
      "token-del-correo",
    );
    expect(leerTokenRestablecer("#login", "?token=otro")).toBeNull();
    expect(leerTokenRestablecer("#restablecer?token=")).toBeNull();
  });

  it("envía los cuerpos acordados sin adjuntar el token de sesión", async () => {
    const almacenes = { getItem: () => "sesion-de-prueba" };
    vi.stubGlobal("window", { sessionStorage: almacenes, localStorage: almacenes });
    const simulado = vi
      .fn()
      .mockResolvedValueOnce(new Response(null, { status: 202 }))
      .mockResolvedValueOnce(new Response(null, { status: 204 }));
    vi.stubGlobal("fetch", simulado);

    await authApi.olvideContrasena("demo@example.org");
    await authApi.restablecer("token-de-prueba", "contraseña-de-prueba");
    expect(simulado.mock.calls.map(([url]) => new URL(url).pathname)).toEqual([
      "/api/auth/olvide-contrasena",
      "/api/auth/restablecer",
    ]);
    const solicitudes = simulado.mock.calls.map(([, init]) => init);
    expect(solicitudes.map(({ body }) => JSON.parse(body))).toEqual([
      { email: "demo@example.org" },
      { token: "token-de-prueba", nuevaContrasena: "contraseña-de-prueba" },
    ]);
    solicitudes.forEach(({ headers, method }) => {
      expect(method).toBe("POST");
      expect(headers.Authorization).toBeUndefined();
    });
  });

  it("conserva la regla y los detalles del backend", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        Response.json(
          {
            regla: "TOKEN_INVALIDO",
            mensaje: "El enlace expiró.",
            detalles: [],
          },
          { status: 400 },
        ),
      ),
    );
    await expect(authApi.restablecer("usado", "contraseña-de-prueba")).rejects.toMatchObject({
      estado: 400,
      regla: "TOKEN_INVALIDO",
    });
  });
});
