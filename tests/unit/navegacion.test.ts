import { describe, expect, it } from "vitest";
import { leerRuta, tituloDeVista } from "@/config/navigation";

describe("navegación por hash", () => {
  it("lee inicio, una pantalla simple y una pantalla con identificador", () => {
    expect(leerRuta("")).toEqual({ vista: "inicio" });
    expect(leerRuta("#catalogo")).toEqual({ vista: "catalogo" });
    expect(leerRuta("#producto/23")).toEqual({ vista: "producto", id: 23 });
    expect(leerRuta("#publicar/5")).toEqual({ vista: "publicar", id: 5 });
  });

  it("acepta #productos como otra forma de escribir #catalogo", () => {
    expect(leerRuta("#productos")).toEqual({ vista: "catalogo" });
  });

  it("lleva las rutas desconocidas o mal formadas a la pantalla 404", () => {
    for (const hash of [
      "#desconocido",
      "#constructor",
      "#perfil/nada",
      "#publicar/0",
      "#productor/1",
    ]) {
      expect(leerRuta(hash)).toEqual({ vista: "no-encontrada" });
    }
  });

  it("da un título a cada pantalla", () => {
    expect(tituloDeVista("catalogo")).toBe("Catálogo · AgroDirecto");
    expect(tituloDeVista("no-encontrada")).toBe("Página no encontrada · AgroDirecto");
  });
});
