import type { IconName } from "@/components/Icon";
import type { Role, View } from "@/types/domain";

/** Una entrada del menú. `ancla` lleva a una sección de la pantalla de inicio. */
export type ItemMenu = {
  id: string;
  etiqueta: string;
  vista: View;
  icono: IconName;
  ancla?: string;
};

const INICIO: ItemMenu = { id: "inicio", etiqueta: "Inicio", vista: "inicio", icono: "home" };
const CATALOGO: ItemMenu = { id: "catalogo", etiqueta: "Productos", vista: "catalogo", icono: "grid" };
const PRODUCTORES: ItemMenu = {
  id: "productores",
  etiqueta: "Productores",
  vista: "productores",
  icono: "sprout",
};

/**
 * Lo que cada rol puede hacer, igual que en el backend:
 * - Compra, paga, reclama y reseña: solo el comprador.
 * - Publica y atiende pedidos: productor, agente (en nombre del agricultor) y administración.
 * - Administra cuentas, disputas y precios: solo la administración.
 * El menú solo ofrece lo que la persona puede usar; la ruta privada sigue protegida aparte (accesoA).
 */
const MENUS: Record<Role | "visitante", ItemMenu[]> = {
  visitante: [
    INICIO,
    CATALOGO,
    PRODUCTORES,
    { id: "como-funciona", etiqueta: "Cómo funciona", vista: "inicio", icono: "info", ancla: "como-funciona" },
  ],
  comprador: [
    INICIO,
    CATALOGO,
    PRODUCTORES,
    { id: "pedidos", etiqueta: "Mis pedidos", vista: "pedidos", icono: "package" },
  ],
  productor: [
    INICIO,
    { id: "panel", etiqueta: "Mis productos", vista: "productor", icono: "wheat" },
    { id: "recibidos", etiqueta: "Pedidos recibidos", vista: "recibidos", icono: "package" },
    { id: "publicar", etiqueta: "Publicar", vista: "publicar", icono: "plus" },
  ],
  agente: [
    INICIO,
    { id: "panel", etiqueta: "Mis agricultores", vista: "productor", icono: "user" },
    { id: "recibidos", etiqueta: "Pedidos recibidos", vista: "recibidos", icono: "package" },
    { id: "publicar", etiqueta: "Publicar", vista: "publicar", icono: "plus" },
  ],
  administrador: [
    INICIO,
    { id: "admin", etiqueta: "Administración", vista: "admin", icono: "settings" },
    CATALOGO,
    PRODUCTORES,
  ],
};

export function menuDe(rol: Role | null): ItemMenu[] {
  return MENUS[rol ?? "visitante"];
}

/** Carrito y favoritos son del comprador (y del visitante que explora antes de ingresar). */
export function puedeComprar(rol: Role | null): boolean {
  return rol === null || rol === "comprador";
}

/** Vistas que resaltan una entrada del menú (por ejemplo, la ficha de producto resalta Productos). */
export function entradaActiva(vista: View): string {
  if (vista === "producto") return "catalogo";
  if (vista === "perfil") return "productores";
  if (vista === "confirmar") return "pedidos";
  if (vista === "productor") return "panel";
  return vista;
}
