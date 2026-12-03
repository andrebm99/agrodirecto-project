"use client";

import { useEffect, useState } from "react";
import { pedidosApi } from "@/services/api/pedidos";

const PLAZO_MS = 120_000;
const INTERVALO_MS = 3_000;
type Seguimiento = { pedidoId: number; hasta: number | null };
type Confirmacion = { compradorId: number; pedidoId: number; vencida: boolean };
const clave = (compradorId: number) => `agrodirecto-pago-en-confirmacion:${compradorId}`;

function guardar(compradorId: number, dato: Seguimiento | null) {
  try {
    if (dato) window.sessionStorage.setItem(clave(compradorId), JSON.stringify(dato));
    else window.sessionStorage.removeItem(clave(compradorId));
  } catch {
    // El pedido sigue visible en Mis pedidos si el navegador bloquea el almacenamiento.
  }
}

function leer(compradorId: number): Seguimiento | null {
  try {
    const valor = JSON.parse(window.sessionStorage.getItem(clave(compradorId)) ?? "null");
    return valor && Number.isSafeInteger(valor.pedidoId) ? valor : null;
  } catch {
    return null;
  }
}

export function registrarPagoPorConfirmar(compradorId: number, pedidoId: number) {
  guardar(compradorId, { pedidoId, hasta: null });
}

export function useConfirmacionPago(
  compradorId: number | undefined,
  alActualizar: () => void,
  version: number,
) {
  const [estado, setEstado] = useState<Confirmacion | null>(null);
  const [regresos, setRegresos] = useState(0);
  useEffect(() => {
    const alRegresar = (evento: PageTransitionEvent) => {
      if (evento.persisted) setRegresos((valor) => valor + 1);
    };
    window.addEventListener("pageshow", alRegresar);
    return () => window.removeEventListener("pageshow", alRegresar);
  }, []);
  useEffect(() => {
    if (!compradorId) return;
    const control = new AbortController();
    let espera: number | undefined;
    let limite: number | undefined;
    const inicio = window.setTimeout(() => {
      const seguimiento = leer(compradorId);
      if (!seguimiento) return;
      const { pedidoId } = seguimiento;
      const hasta = seguimiento.hasta ?? Date.now() + PLAZO_MS;
      guardar(compradorId, { pedidoId, hasta });

      const finalizar = (vencida: boolean) => {
        control.abort();
        window.clearTimeout(espera);
        window.clearTimeout(limite);
        guardar(compradorId, null);
        setEstado(vencida ? { compradorId, pedidoId, vencida } : null);
        alActualizar();
      };
      if (hasta <= Date.now()) {
        finalizar(true);
        return;
      }
      const revisar = async () => {
        try {
          const pedido = await pedidosApi.detalle(pedidoId, control.signal);
          if (control.signal.aborted) return;
          if (pedido.estado !== "PENDIENTE_PAGO" || pedido.pago?.estado === "RETENIDO") {
            finalizar(false);
            return;
          }
        } catch {
          if (control.signal.aborted) return;
        }
        espera = window.setTimeout(revisar, INTERVALO_MS);
      };
      setEstado({ compradorId, pedidoId, vencida: false });
      limite = window.setTimeout(() => finalizar(true), hasta - Date.now());
      void revisar();
    }, 0);
    return () => {
      control.abort();
      window.clearTimeout(inicio);
      window.clearTimeout(espera);
      window.clearTimeout(limite);
    };
  }, [compradorId, alActualizar, version, regresos]);

  return estado?.compradorId === compradorId ? estado : null;
}
