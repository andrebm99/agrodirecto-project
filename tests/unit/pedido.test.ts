import { describe, expect, it } from "vitest";

import { EN_CURSO, ESTADO_PEDIDO, etiquetaDisputa, sugerencia } from "@/utils/pedido";

describe("textos del pedido", () => {
  it("todos los estados tienen nombre en español", () => {
    expect(Object.keys(ESTADO_PEDIDO)).toHaveLength(11);
    expect(EN_CURSO).not.toContain("COMPLETADO");
  });
  it("sugiere qué hacer ante una regla de negocio", () => {
    expect(sugerencia("RN-10")).toMatch(/recojo en chacra/);
    expect(sugerencia("RN-99")).toBeNull();
  });
});
describe("estado de una disputa", () => {
  it("distingue una disputa abierta del descargo recibido", () => {
    expect(etiquetaDisputa("ABIERTA", false)).toMatchObject({ texto: "Abierta" });
    expect(etiquetaDisputa("ABIERTA", true)).toMatchObject({ texto: "Con descargo" });
  });

  it("dice a favor de quién se resolvió", () => {
    expect(etiquetaDisputa("A_FAVOR_COMPRADOR", true).texto).toBe("Resuelta a favor del comprador");
    expect(etiquetaDisputa("A_FAVOR_PRODUCTOR", false).texto).toBe(
      "Resuelta a favor del agricultor",
    );
  });
});
