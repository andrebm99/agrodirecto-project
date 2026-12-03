import type { View } from "@/types/domain";

export const VIEW_LABELS: Record<View, string> = {
  inicio: "Inicio",
  login: "Iniciar sesión",
  olvide: "Recuperar contraseña",
  restablecer: "Restablecer contraseña",
  registro: "Crear cuenta",
  catalogo: "Catálogo",
  producto: "Detalle del producto",
  carrito: "Carrito",
  confirmar: "Confirmar pedido",
  pedidos: "Mis pedidos",
  productor: "Panel del productor",
  publicar: "Publicar producto",
  recibidos: "Pedidos recibidos",
  admin: "Administración",
  seguridad: "Seguridad de la cuenta",
  productores: "Productores",
  perfil: "Perfil del productor",
  "no-encontrada": "Página no encontrada",
};

/** Direcciones alternativas que la gente escribe sin pensarlo: el menú dice «Productos». */
const ALIAS: Record<string, View> = { productos: "catalogo" };

export function leerRuta(hash: string): { vista: View; id?: number } {
  const ruta = hash.replace(/^#/, "").split("?", 1)[0];
  if (!ruta) return { vista: "inicio" };
  const [nombreCrudo, segmento, extra] = ruta.split("/");
  const nombre = ALIAS[nombreCrudo] ?? nombreCrudo;
  if (!Object.hasOwn(VIEW_LABELS, nombre) || extra !== undefined) {
    return { vista: "no-encontrada" };
  }
  const vista = nombre as View;
  if (segmento === undefined) return { vista };
  const id = Number(segmento);
  if (
    !["producto", "perfil", "publicar"].includes(vista) ||
    !/^\d+$/.test(segmento) ||
    !Number.isSafeInteger(id) ||
    id < 1
  ) {
    return { vista: "no-encontrada" };
  }
  return { vista, id };
}

export function tituloDeVista(vista: View): string {
  return `${VIEW_LABELS[vista]} · AgroDirecto`;
}

export function leerTokenRestablecer(hash: string, query = ""): string | null {
  if (leerRuta(hash).vista !== "restablecer") return null;
  const consultaHash = hash.includes("?") ? hash.slice(hash.indexOf("?") + 1) : "";
  return (
    (
      new URLSearchParams(consultaHash).get("token") ?? new URLSearchParams(query).get("token")
    )?.trim() || null
  );
}
