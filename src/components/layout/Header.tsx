"use client";

import { useEffect, useRef, useState } from "react";

import { Icon } from "@/components/Icon";
import { FranjaRol, MarcaTejido } from "@/components/layout/Marca";
import { Campana } from "@/components/layout/Campana";
import { entradaActiva, menuDe, puedeComprar, type ItemMenu } from "@/config/menu";
import type { EstadoApp } from "@/hooks/estadoApp";
import { ETIQUETA_ROL } from "@/utils/sesion";

type Props = Pick<
  EstadoApp,
  | "navigate"
  | "setMobileOpen"
  | "mobileOpen"
  | "view"
  | "sessionRole"
  | "catalogo"
  | "cartCount"
  | "logout"
  | "usuario"
  | "tiempoReal"
>;

/** Lleva a la pantalla de una entrada del menú; «Cómo funciona» baja a su sección del inicio. */
export function irAEntrada(item: ItemMenu, navigate: Props["navigate"], limpiarFavoritos?: () => void) {
  if (item.vista === "catalogo") limpiarFavoritos?.();
  navigate(item.vista);
  if (item.ancla) {
    window.setTimeout(
      () => document.getElementById(item.ancla!)?.scrollIntoView({ behavior: "smooth" }),
      120,
    );
  }
}

export function Header({
  navigate,
  setMobileOpen,
  mobileOpen,
  view,
  sessionRole,
  catalogo,
  cartCount,
  logout,
  usuario,
  tiempoReal,
}: Props) {
  // Solo un panel flotante a la vez: abrir avisos cierra la cuenta y al revés.
  const [panel, setPanel] = useState<"cuenta" | "avisos" | null>(null);
  const cuentaAbierta = panel === "cuenta";
  const setCuentaAbierta = (abierta: boolean) => setPanel(abierta ? "cuenta" : null);
  const cuentaRef = useRef<HTMLDivElement>(null);
  const menu = menuDe(sessionRole);
  const activa = entradaActiva(view);
  const compra = puedeComprar(sessionRole);

  useEffect(() => {
    if (!cuentaAbierta) return;
    const fuera = (e: MouseEvent) => {
      if (!cuentaRef.current?.contains(e.target as Node)) setCuentaAbierta(false);
    };
    const escape = (e: KeyboardEvent) => {
      if (e.key === "Escape") setCuentaAbierta(false);
    };
    document.addEventListener("mousedown", fuera);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("mousedown", fuera);
      document.removeEventListener("keydown", escape);
    };
  }, [cuentaAbierta]);

  const nombre = usuario?.nombre.split(" ")[0] ?? "";

  return (
    <header className="cabecera" data-rol={sessionRole ?? "visitante"}>
      <FranjaRol rol={sessionRole} />
      <div className="container cabecera-interior">
        <button
          className="marca"
          onClick={() => navigate("inicio")}
          aria-label="AgroDirecto, ir al inicio"
        >
          <MarcaTejido />
          <span className="marca-nombre">
            Agro<b>Directo</b>
          </span>
        </button>

        <button
          className="menu-toggle"
          onClick={() => setMobileOpen(!mobileOpen)}
          aria-expanded={mobileOpen}
          aria-controls="menu-principal"
          aria-label={mobileOpen ? "Cerrar menú" : "Abrir menú"}
        >
          <Icon name={mobileOpen ? "close" : "menu"} size={22} />
        </button>

        <nav
          id="menu-principal"
          className={`menu-principal ${mobileOpen ? "is-open" : ""}`}
          aria-label="Navegación principal"
        >
          {menu.map((item) => (
            <button
              key={item.id}
              className={!item.ancla && activa === item.id ? "active" : ""}
              aria-current={!item.ancla && activa === item.id ? "page" : undefined}
              onClick={() => irAEntrada(item, navigate, () => catalogo.setSoloFavoritos(false))}
            >
              {item.etiqueta}
            </button>
          ))}
          {usuario ? (
            <div className="menu-cuenta-movil">
              <button onClick={() => navigate("seguridad")}>Seguridad de la cuenta</button>
              <button onClick={logout}>Cerrar sesión</button>
            </div>
          ) : (
            <div className="menu-cuenta-movil">
              <button onClick={() => navigate("login")}>Ingresar</button>
              <button onClick={() => navigate("registro")}>Crear cuenta</button>
            </div>
          )}
        </nav>

        <div className="cabecera-acciones">
          {compra && catalogo.idsFavoritos.size ? (
            <button
              className="accion-icono"
              onClick={() => {
                catalogo.limpiarFiltros();
                catalogo.setSoloFavoritos(true);
                navigate("catalogo");
              }}
              aria-label={`${catalogo.idsFavoritos.size} productos favoritos`}
            >
              <Icon name="heart" size={19} fill="currentColor" />
              <span className="contador">{catalogo.idsFavoritos.size}</span>
            </button>
          ) : null}
          {usuario ? <Campana
              usuario={usuario}
              version={tiempoReal.version}
              navigate={navigate}
              abierta={panel === "avisos"}
              onCambiar={(abierta) => setPanel(abierta ? "avisos" : null)}
            /> : null}
          {compra ? (
            <button
              className="accion-icono"
              onClick={() => navigate("carrito")}
              aria-label={`Carrito con ${cartCount} productos`}
            >
              <Icon name="cart" size={20} />
              {cartCount ? <span className="contador">{cartCount}</span> : null}
            </button>
          ) : null}

          {usuario && sessionRole ? (
            <div className="cuenta" ref={cuentaRef}>
              <button
                className={`cuenta-boton rol-${sessionRole}`}
                aria-expanded={cuentaAbierta}
                aria-haspopup="menu"
                onClick={() => setCuentaAbierta(!cuentaAbierta)}
              >
                <span className="cuenta-nombre">{nombre}</span>
                <small>{ETIQUETA_ROL[sessionRole]}</small>
              </button>
              {cuentaAbierta ? (
                <div className="cuenta-menu" role="menu">
                  <button
                    role="menuitem"
                    onClick={() => {
                      setCuentaAbierta(false);
                      navigate("seguridad");
                    }}
                  >
                    Seguridad de la cuenta
                  </button>
                  <button
                    role="menuitem"
                    onClick={() => {
                      setCuentaAbierta(false);
                      logout();
                    }}
                  >
                    Cerrar sesión
                  </button>
                </div>
              ) : null}
            </div>
          ) : (
            <div className="cuenta-visitante">
              <button className="enlace-ingresar" onClick={() => navigate("login")}>
                Ingresar
              </button>
              <button className="btn btn-brand" onClick={() => navigate("registro")}>
                Crear cuenta
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
