"use client";

import { MarcaTejido } from "@/components/layout/Marca";
import { menuDe, puedeComprar } from "@/config/menu";
import type { EstadoApp } from "@/hooks/estadoApp";

type Props = Pick<EstadoApp, "navigate" | "sessionRole">;

export function Footer({ navigate, sessionRole }: Props) {
  const enlaces = menuDe(sessionRole).filter((i) => i.id !== "inicio" && !i.ancla);
  return (
    <footer className="pie">
      <div className="container pie-grid">
        <div className="pie-marca">
          <MarcaTejido size={30} />
          <div>
            <strong>AgroDirecto</strong>
            <p>Del campo a tu negocio, sin tantos intermediarios.</p>
          </div>
        </div>
        <nav aria-label="Enlaces del pie">
          {enlaces.map((i) => (
            <button key={i.id} onClick={() => navigate(i.vista)}>
              {i.etiqueta}
            </button>
          ))}
          {!sessionRole ? <button onClick={() => navigate("registro")}>Crear cuenta</button> : null}
        </nav>
        <div className="pie-reglas">
          {puedeComprar(sessionRole) ? <p>Tu pago queda protegido hasta la entrega.</p> : null}
          <p>El agricultor recibe el precio que fijó, completo.</p>
          <p>Mostramos solo la zona aproximada de cada chacra.</p>
        </div>
      </div>
      <div className="container pie-base">
        <span>Proyecto académico UTP · Desarrollo Full Stack 2026. Datos de demostración.</span>
        <span>Mapas © OpenStreetMap contributors</span>
      </div>
    </footer>
  );
}
