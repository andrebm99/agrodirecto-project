"use client";

import { Icon } from "@/components/Icon";
import { irAEntrada } from "@/components/layout/Header";
import { entradaActiva, menuDe, puedeComprar } from "@/config/menu";
import type { EstadoApp } from "@/hooks/estadoApp";

type Props = Pick<EstadoApp, "navigate" | "view" | "sessionRole" | "cartCount" | "catalogo">;

/** Barra inferior del celular: las entradas del rol (como máximo cuatro) y el carrito si la persona compra. */
export function NavMovil({ navigate, view, sessionRole, cartCount, catalogo }: Props) {
  const compra = puedeComprar(sessionRole);
  const activa = entradaActiva(view);
  // «Cómo funciona» es una ancla del inicio: no cabe en la barra.
  const items = menuDe(sessionRole)
    .filter((i) => !i.ancla)
    .slice(0, compra ? 3 : 4);
  return (
    <nav className="nav-movil" aria-label="Navegación móvil">
      {items.map((item) => (
        <button
          key={item.id}
          className={activa === item.id ? "active" : ""}
          aria-current={activa === item.id ? "page" : undefined}
          onClick={() => irAEntrada(item, navigate, () => catalogo.setSoloFavoritos(false))}
        >
          <Icon name={item.icono} size={19} />
          {item.etiqueta === "Pedidos recibidos" ? "Recibidos" : item.etiqueta}
        </button>
      ))}
      {!sessionRole ? (
        <button className={view === "login" ? "active" : ""} onClick={() => navigate("login")}>
          <Icon name="user" size={19} />
          Ingresar
        </button>
      ) : null}
      {compra ? (
        <button
          className={view === "carrito" || view === "confirmar" ? "active" : ""}
          onClick={() => navigate("carrito")}
        >
          <Icon name="cart" size={19} />
          Carrito
          {cartCount ? <b>{cartCount}</b> : null}
        </button>
      ) : null}
    </nav>
  );
}
