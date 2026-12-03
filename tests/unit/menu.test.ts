import { describe, expect, it } from "vitest";

import { entradaActiva, menuDe, puedeComprar } from "@/config/menu";
import type { RolApi, Usuario } from "@/types/api";
import type { Role } from "@/types/domain";
import { accesoA } from "@/utils/sesion";

const ROLES: [Role, RolApi][] = [
  ["comprador", "COMPRADOR"],
  ["productor", "PRODUCTOR"],
  ["agente", "AGENTE"],
  ["administrador", "ADMINISTRADOR"],
];

function usuario(rol: RolApi): Usuario {
  return {
    id: 1,
    nombre: "Prueba",
    email: "prueba@agrodirecto.pe",
    rol,
    verificado: true,
    estado: "ACTIVO",
    dobleFactorActivo: true,
  } as Usuario;
}

describe("menú por rol", () => {
  it.each(ROLES)("%s solo ve entradas a las que tiene acceso", (rol, rolApi) => {
    for (const item of menuDe(rol)) {
      expect(accesoA(item.vista, usuario(rolApi)), `${rol} → ${item.id}`).toBe("permitido");
    }
  });

  it("el visitante solo ve pantallas públicas", () => {
    for (const item of menuDe(null)) {
      expect(accesoA(item.vista, null), item.id).toBe("permitido");
    }
  });

  it("solo el comprador (y el visitante) compra", () => {
    expect(puedeComprar(null)).toBe(true);
    expect(puedeComprar("comprador")).toBe(true);
    for (const rol of ["productor", "agente", "administrador"] as Role[]) {
      expect(puedeComprar(rol)).toBe(false);
      expect(menuDe(rol).some((i) => i.vista === "pedidos" || i.vista === "carrito")).toBe(false);
    }
  });

  it("solo la administración ve su panel y solo quien gestiona ve pedidos recibidos", () => {
    expect(menuDe("administrador").some((i) => i.vista === "admin")).toBe(true);
    for (const rol of ["comprador", "productor", "agente"] as Role[]) {
      expect(menuDe(rol).some((i) => i.vista === "admin")).toBe(false);
    }
    expect(menuDe("comprador").some((i) => i.vista === "recibidos")).toBe(false);
    expect(menuDe(null).some((i) => i.vista === "recibidos")).toBe(false);
  });

  it("el agente ve «Mis agricultores» y el productor «Mis productos»", () => {
    expect(menuDe("agente").find((i) => i.id === "panel")?.etiqueta).toBe("Mis agricultores");
    expect(menuDe("productor").find((i) => i.id === "panel")?.etiqueta).toBe("Mis productos");
  });

  it("resalta la entrada que corresponde a pantallas relacionadas", () => {
    expect(entradaActiva("producto")).toBe("catalogo");
    expect(entradaActiva("perfil")).toBe("productores");
    expect(entradaActiva("confirmar")).toBe("pedidos");
    expect(entradaActiva("productor")).toBe("panel");
  });
});
