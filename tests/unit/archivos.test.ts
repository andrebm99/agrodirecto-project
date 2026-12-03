import { afterEach, describe, expect, it, vi } from "vitest";
import { archivosApi, mensajeArchivo, validarImagen } from "@/services/api/archivos";
import { ApiError } from "@/services/api/cliente";

afterEach(() => vi.unstubAllGlobals());

describe("subida de imágenes", () => {
  it("acepta PNG, JPEG y WebP hasta 5 MB y rechaza otros archivos", () => {
    expect(validarImagen({ type: "image/png", size: 5 * 1024 * 1024 })).toBeNull();
    expect(validarImagen({ type: "image/jpeg", size: 1 })).toBeNull();
    expect(validarImagen({ type: "image/webp", size: 1 })).toBeNull();
    expect(validarImagen({ type: "application/pdf", size: 10 })).toMatch(/JPEG, PNG o WebP/);
    expect(validarImagen({ type: "image/png", size: 6 * 1024 * 1024 })).toMatch(/5 MB/);
  });

  it("envía archivo y propósito como multipart, con el token de sesión", async () => {
    const storage = { getItem: () => "jwt-demo" };
    vi.stubGlobal("window", { sessionStorage: storage, localStorage: storage });
    const respuesta = {
      url: "https://imagenes.example/prueba.png",
      tipo: "image/png",
      tamanoBytes: 4,
    };
    const simulado = vi.fn().mockResolvedValue(Response.json(respuesta, { status: 201 }));
    vi.stubGlobal("fetch", simulado);
    const archivo = new File(["dato"], "prueba.png", { type: "image/png" });

    await expect(archivosApi.subir(archivo, "DISPUTA")).resolves.toEqual(respuesta);
    const [url, init] = simulado.mock.calls[0];
    expect(url).toMatch(/\/api\/archivos$/);
    expect(init.method).toBe("POST");
    expect(init.headers).toMatchObject({ Authorization: "Bearer jwt-demo" });
    expect(init.headers).not.toHaveProperty("Content-Type");
    expect(init.body).toBeInstanceOf(FormData);
    expect(init.body.get("archivo")).toBe(archivo);
    expect(init.body.get("proposito")).toBe("DISPUTA");
  });

  it("traduce los errores de tamaño y tipo del backend", () => {
    expect(mensajeArchivo(new ApiError(413, "límite"))).toMatch(/5 MB/);
    expect(mensajeArchivo(new ApiError(400, "tipo", "ARCHIVO_TIPO_INVALIDO"))).toMatch(
      /JPEG, PNG o WebP/,
    );
  });
});
