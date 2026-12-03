"use client";

import { useEffect } from "react";
import { useAgroDirecto } from "@/hooks/useAgroDirecto";
import { useSesion } from "@/hooks/useSesion";
import { useCatalogo } from "@/hooks/useCatalogo";
import { useCarrito } from "@/hooks/useCarrito";
import { useGestion } from "@/hooks/useGestion";
import { useTiempoReal } from "@/hooks/useTiempoReal";
import type { EstadoApp } from "@/hooks/estadoApp";
import { AppModal } from "@/components/AppModal";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { NavMovil } from "@/components/layout/NavMovil";
import { EstadoApi } from "@/components/layout/EstadoApi";
import { tituloDeVista } from "@/config/navigation";
import { Home } from "@/screens/Home";
import { Login } from "@/screens/Login";
import { PedirRecuperacion, RestablecerContrasena } from "@/screens/RecuperarContrasena";
import { Register } from "@/screens/Register";
import { Catalog } from "@/screens/Catalog";
import { ProductDetail } from "@/screens/ProductDetail";
import { Cart } from "@/screens/Cart";
import { Checkout } from "@/screens/Checkout";
import { Orders } from "@/screens/Orders";
import { ProducerDashboard } from "@/screens/ProducerDashboard";
import { ProductForm } from "@/screens/ProductForm";
import { ReceivedOrders } from "@/screens/ReceivedOrders";
import { Admin } from "@/screens/Admin";
import { Seguridad } from "@/screens/Seguridad";
import { Productores } from "@/screens/Productores";
import { PerfilProductor } from "@/screens/PerfilProductor";
import { accesoA, ETIQUETA_ROL } from "@/utils/sesion";
import { Icon } from "@/components/Icon";

export default function AgroDirectoApp() {
  const sesion = useSesion();
  const base = useAgroDirecto(sesion);
  const catalogo = useCatalogo(sesion, base.setToast);
  const carrito = useCarrito();
  const gestion = useGestion(sesion, base.view);
  const tiempoReal = useTiempoReal(sesion, gestion, base.setToast);
  const state: EstadoApp = {
    ...base,
    catalogo,
    carrito,
    gestion,
    tiempoReal,
    cartCount: carrito.unidades,
  };
  const { view, navigate, sessionRole, toast } = state;
  const screens = {
    inicio: Home,
    login: Login,
    olvide: PedirRecuperacion,
    restablecer: RestablecerContrasena,
    registro: Register,
    catalogo: Catalog,
    producto: ProductDetail,
    carrito: Cart,
    confirmar: Checkout,
    pedidos: Orders,
    productor: ProducerDashboard,
    publicar: ProductForm,
    recibidos: ReceivedOrders,
    admin: Admin,
    seguridad: Seguridad,
    productores: Productores,
    perfil: PerfilProductor,
    "no-encontrada": PaginaNoEncontrada,
  };
  const acceso = accesoA(view, sesion.usuario);
  // Una pantalla privada sin sesión muestra el login en su lugar (la dirección no cambia: al ingresar se continúa ahí).
  // Si falta configurar el segundo factor, se muestra la pantalla de seguridad.
  const visible =
    acceso === "requiere-sesion"
      ? "login"
      : acceso === "requiere-doble-factor"
        ? "seguridad"
        : view;
  const Screen = screens[visible];
  useEffect(() => {
    document.title =
      sessionRole === "agente" && visible === "productor"
        ? "Mis agricultores · AgroDirecto"
        : tituloDeVista(visible);
  }, [visible, sessionRole]);

  const contenido =
    acceso === "requiere-sesion" && sesion.cargandoSesion ? (
      <main className="cargando-pantalla" aria-busy="true">
        Cargando…
      </main>
    ) : acceso === "sin-permiso" && sessionRole ? (
      <main className="content-page">
        <div className="container narrow-container page-title">
          <h1>Esta sección no es para tu cuenta</h1>
          <p>
            Ingresaste como {ETIQUETA_ROL[sessionRole].toLowerCase()}. Vuelve a tu panel para
            continuar.
          </p>
          <button
            className="btn btn-brand btn-lg mt-4"
            onClick={() => navigate("inicio")}
          >
            Ir a mi inicio
          </button>
        </div>
      </main>
    ) : (
      <Screen {...state} />
    );

  return (
    <div className="site-shell">
      {visible !== "login" && <Header {...state} />}
      <EstadoApi />
      {contenido}
      {visible !== "login" && <Footer {...state} />}
      {visible !== "login" ? <NavMovil {...state} /> : null}
      {toast ? (
        <div className="toast-message" role="status">
          <Icon name="check" size={18} />
          {toast}
        </div>
      ) : null}
      <AppModal {...state} />
    </div>
  );
}

function PaginaNoEncontrada() {
  return (
    <main className="content-page">
      <div className="container narrow-container page-title">
        <h1>Página no encontrada</h1>
        <p>Revisa la dirección o vuelve al inicio de AgroDirecto.</p>
        <a className="btn btn-brand mt-3" href="#inicio">
          Volver al inicio
        </a>
      </div>
    </main>
  );
}
