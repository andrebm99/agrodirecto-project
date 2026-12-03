"use client";

import { useState } from "react";

import { DetalleDisputa } from "@/components/DetalleDisputa";
import { EstadoError } from "@/components/EstadoError";
import { EstadoPedido } from "@/components/EstadoPedido";
import { Icon } from "@/components/Icon";
import { SelectorImagen } from "@/components/SelectorImagen";
import type { EstadoApp } from "@/hooks/estadoApp";
import { registrarPagoPorConfirmar, useConfirmacionPago } from "@/hooks/useConfirmacionPago";
import { useConsulta } from "@/hooks/useConsulta";
import { useResenasPedidos, type EstadoResena } from "@/hooks/useResenasPedidos";
import { ApiError, confianzaApi, pedidosApi } from "@/services/api";
import type { MetodoPago, MotivoDisputa, Pedido } from "@/types/api";
import { buscarPedidoPendiente } from "@/utils/checkout";
import { fecha, money } from "@/utils/format";
import {
  EN_CURSO,
  ESTADO_PEDIDO,
  METODO_PAGO,
  MODALIDAD,
  MOTIVO_RECLAMO,
  sugerencia,
} from "@/utils/pedido";

type Props = Pick<EstadoApp, "navigate" | "setToast">;
type PropsLista = Props & Pick<EstadoApp, "tiempoReal" | "usuario" | "carrito">;
type Filtro = "curso" | "terminados" | "todos";

/** Mis pedidos: estado, dinero, historial y las acciones que permite cada estado. */
export function Orders({ navigate, setToast, tiempoReal, usuario, carrito }: PropsLista) {
  const [filtro, setFiltro] = useState<Filtro>("todos");
  const consulta = useConsulta(
    `mis-pedidos:${tiempoReal.version}`,
    (signal) => pedidosApi.misPedidos(undefined, signal),
    {
      mantenerAnteriores: true,
    },
  );
  const confirmacion = useConfirmacionPago(usuario?.id, consulta.recargar, tiempoReal.version);
  const pedidos = (consulta.datos ?? []).filter((p) =>
    filtro === "todos"
      ? true
      : filtro === "curso"
        ? EN_CURSO.includes(p.estado)
        : !EN_CURSO.includes(p.estado),
  );
  const resenas = useResenasPedidos(pedidos, usuario?.id);

  return (
    <main className="content-page">
      <div className="container narrow-container">
        <div className="page-title compact">
          <h1>Mis pedidos</h1>
          <p>Tu pago queda protegido hasta que confirmas que recibiste el pedido.</p>
        </div>
        <div className="filter-pills mb-4" role="group" aria-label="Filtrar pedidos">
          {(
            [
              ["curso", "En curso"],
              ["terminados", "Terminados"],
              ["todos", "Todos"],
            ] as [Filtro, string][]
          ).map(([valor, texto]) => (
            <button
              key={valor}
              className={filtro === valor ? "active" : ""}
              aria-pressed={filtro === valor}
              onClick={() => setFiltro(valor)}
            >
              {texto}
            </button>
          ))}
        </div>
        {confirmacion &&
          (confirmacion.vencida ? (
            <p className="aviso aviso-info" role="status">
              Todavía no se confirmó el pago. Si el pedido sigue pendiente, puedes retomarlo desde
              aquí.
            </p>
          ) : (
            <p className="aviso aviso-info" role="status">
              Confirmando pago…
            </p>
          ))}
        {consulta.error ? (
          <EstadoError mensaje={consulta.error} reintentar={consulta.recargar} />
        ) : !consulta.datos ? (
          <p className="cargando-pantalla">Cargando pedidos…</p>
        ) : !pedidos.length ? (
          <div className="empty-state surface-card">
            <h2>{filtro === "curso" ? "No tienes pedidos en curso" : "Aún no hay pedidos aquí"}</h2>
            <p>Elige productos de un agricultor y haz tu primer pedido.</p>
            <button className="btn btn-brand" onClick={() => navigate("catalogo")}>
              Explorar productos
            </button>
          </div>
        ) : (
          <ul className="lista-pedidos">
            {pedidos.map((p) => (
              <TarjetaPedido
                key={p.id}
                pedido={p}
                alCambiar={consulta.recargar}
                setToast={setToast}
                navigate={navigate}
                compradorId={usuario?.id}
                version={tiempoReal.version}
                confirmando={confirmacion?.pedidoId === p.id && !confirmacion.vencida}
                estadoResena={resenas.estado(p)}
                alPublicarResena={resenas.registrar}
                alConsultarResenas={resenas.recargar}
                vaciarSiCoincide={() => {
                  if (buscarPedidoPendiente(carrito.items, [p])) carrito.vaciar();
                }}
              />
            ))}
          </ul>
        )}
      </div>
    </main>
  );
}

type Accion = null | "pagar" | "cancelar" | "reclamar" | "calificar";

function TarjetaPedido({
  pedido: p,
  alCambiar,
  setToast,
  navigate,
  compradorId,
  version,
  confirmando,
  estadoResena,
  alPublicarResena,
  alConsultarResenas,
  vaciarSiCoincide,
}: {
  pedido: Pedido;
  alCambiar: () => void;
  compradorId?: number;
  version: number;
  confirmando: boolean;
  estadoResena: EstadoResena;
  alPublicarResena: (pedidoId: number) => void;
  alConsultarResenas: () => void;
  vaciarSiCoincide: () => void;
} & Props) {
  const [accion, setAccion] = useState<Accion>(null);
  const [aperturas, setAperturas] = useState(0);
  const [metodo, setMetodo] = useState<MetodoPago>("YAPE");
  const [motivo, setMotivo] = useState<MotivoDisputa>("CALIDAD");
  const [texto, setTexto] = useState("");
  const [foto, setFoto] = useState<string | null>(null);
  const [subiendoFoto, setSubiendoFoto] = useState(false);
  const [estrellas, setEstrellas] = useState(5);
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState<{ mensaje: string; regla: string | null } | null>(null);

  const ejecutar = async (operacion: () => Promise<unknown>, aviso?: string) => {
    if (enviando) return;
    setError(null);
    setEnviando(true);
    try {
      await operacion();
      if (aviso) setToast(aviso);
      setAccion(null);
      alCambiar();
    } catch (e) {
      setError(
        e instanceof ApiError
          ? { mensaje: e.message, regla: e.regla }
          : { mensaje: "No se pudo completar la acción.", regla: null },
      );
    } finally {
      setEnviando(false);
    }
  };
  const metodoPago = p.pago?.metodo ?? metodo;
  const pagar = () =>
    ejecutar(async () => {
      if (!compradorId) return;
      const pago = await pedidosApi.pagar(p.id, metodoPago);
      vaciarSiCoincide();
      if (pago.urlCheckout) {
        registrarPagoPorConfirmar(compradorId, p.id);
        window.location.assign(pago.urlCheckout);
      } else {
        setToast(`Pago simulado del pedido ${p.codigo}. El importe quedó retenido.`);
      }
    });
  const tiene = (a: string) => p.acciones.includes(a as Pedido["acciones"][number]);
  const tieneDisputa =
    p.estado === "EN_DISPUTA" || p.historial.some((evento) => evento.estadoNuevo === "EN_DISPUTA");
  const calificar = () =>
    ejecutar(async () => {
      try {
        await confianzaApi.calificar(p.id, estrellas, texto.trim() || undefined);
        alPublicarResena(p.id);
      } finally {
        alConsultarResenas();
      }
    }, "Gracias por tu reseña.");

  return (
    <li className="surface-card tarjeta-pedido">
      <div className="pedido-cabecera">
        <div>
          <h2>
            {p.codigo} · {p.productor.nombreComercial}
          </h2>
          <p>
            {fecha(p.creadoEn)} · {MODALIDAD[p.modalidadEntrega].titulo} · {p.regionDestino}
            {p.entregadoEn ? ` · Entregado el ${fecha(p.entregadoEn)}` : ""}
          </p>
        </div>
        <EstadoPedido estado={p.estado} />
      </div>
      <p className="pedido-lineas">
        {p.lineas.map((l) => `${l.cantidad} × ${l.formato} de ${l.producto}`).join(" · ")}
      </p>
      <div className="pedido-dinero">
        <strong>{money(p.desglose.total)}</strong>
        {p.pago?.estado === "RETENIDO" && <strong>Pago retenido</strong>}
        {p.pago?.mensaje ? <span>{p.pago.mensaje}</span> : null}
      </div>
      {p.productor.telefono ? (
        <p className="pedido-contacto">
          <Icon name="user" size={15} /> {p.productor.nombreTitular} ·{" "}
          <a href={`tel:+51${p.productor.telefono}`}>{p.productor.telefono}</a>
        </p>
      ) : null}

      <div className="acciones-fila mb-0">
        {tiene("PAGAR") && !confirmando ? (
          <button className="btn btn-brand" onClick={() => setAccion("pagar")}>
            Pagar
          </button>
        ) : null}
        {tiene("CONFIRMAR_RECEPCION") ? (
          <button
            className="btn btn-brand"
            disabled={enviando}
            onClick={() =>
              ejecutar(
                () => pedidosApi.confirmarRecepcion(p.id),
                `Confirmaste la recepción. Se liberó el pago a ${p.productor.nombreComercial}.`,
              )
            }
          >
            Recibí conforme
          </button>
        ) : null}
        {tiene("REPORTAR_PROBLEMA") ? (
          <button className="btn btn-claro" onClick={() => setAccion("reclamar")}>
            Reportar un problema
          </button>
        ) : null}
        {estadoResena === "disponible" ? (
          <button className="btn btn-claro" onClick={() => setAccion("calificar")}>
            Calificar
          </button>
        ) : null}
        {estadoResena === "publicada" && (
          <span className="status-badge status-success">Reseña publicada</span>
        )}
        {tiene("CANCELAR") ? (
          <button className="btn btn-claro" onClick={() => setAccion("cancelar")}>
            Cancelar pedido
          </button>
        ) : null}
        <button className="btn btn-claro" onClick={() => navigate("perfil", p.productor.id)}>
          Ver productor
        </button>
      </div>

      {accion === "pagar" && !confirmando && tiene("PAGAR") ? (
        <div className="panel-accion">
          <label className="campo">
            Paga con
            <select
              className="form-select"
              value={metodoPago}
              disabled={Boolean(p.pago?.metodo)}
              onChange={(e) => setMetodo(e.target.value as MetodoPago)}
            >
              {(Object.keys(METODO_PAGO) as MetodoPago[]).map((m) => (
                <option key={m} value={m}>
                  {METODO_PAGO[m]}
                </option>
              ))}
            </select>
          </label>
          <button className="btn btn-brand" disabled={enviando} onClick={pagar}>
            Pagar {money(p.desglose.total)}
          </button>
        </div>
      ) : null}
      {accion === "cancelar" ? (
        <div className="panel-accion">
          <p className="mb-2">
            ¿Cancelar {p.codigo}?{" "}
            {p.pago?.estado === "RETENIDO"
              ? "Te devolvemos el pago completo."
              : "No se hizo ningún cobro."}
          </p>
          <div className="acciones-fila mb-0">
            <button className="btn btn-claro" onClick={() => setAccion(null)}>
              No, mantener
            </button>
            <button
              className="btn btn-danger"
              disabled={enviando}
              onClick={() =>
                ejecutar(() => pedidosApi.cancelar(p.id), `Cancelaste el pedido ${p.codigo}.`)
              }
            >
              Sí, cancelar
            </button>
          </div>
        </div>
      ) : null}
      {accion === "reclamar" ? (
        <form
          className="panel-accion"
          onSubmit={(e) => {
            e.preventDefault();
            if (subiendoFoto || (MOTIVO_RECLAMO[motivo].requiereFoto && !foto)) return;
            ejecutar(
              () => confianzaApi.reportarProblema(p.id, motivo, texto.trim(), foto ?? undefined),
              "Recibimos tu reclamo. Tu pago queda congelado mientras lo revisamos.",
            );
          }}
        >
          <p className="mb-2">
            Tienes 24 horas desde la entrega. El agricultor podrá dar su versión y AgroDirecto
            decidirá con las pruebas de ambos.
          </p>
          <label className="campo">
            ¿Qué pasó?
            <select
              className="form-select"
              value={motivo}
              onChange={(e) => setMotivo(e.target.value as MotivoDisputa)}
            >
              {(Object.keys(MOTIVO_RECLAMO) as MotivoDisputa[]).map((m) => (
                <option key={m} value={m}>
                  {MOTIVO_RECLAMO[m].texto}
                </option>
              ))}
            </select>
          </label>
          <label className="campo">
            Cuéntanos con detalle
            <textarea
              className="form-control"
              required
              maxLength={1000}
              value={texto}
              onChange={(e) => setTexto(e.target.value)}
            />
          </label>
          <SelectorImagen
            etiqueta="Foto del problema"
            proposito="DISPUTA"
            url={foto}
            onCambiar={setFoto}
            onSubiendo={setSubiendoFoto}
            requerido={MOTIVO_RECLAMO[motivo].requiereFoto}
            deshabilitado={enviando}
          />
          <button
            className="btn btn-brand"
            disabled={enviando || subiendoFoto || (MOTIVO_RECLAMO[motivo].requiereFoto && !foto)}
          >
            Enviar reclamo
          </button>
        </form>
      ) : null}
      {accion === "calificar" && estadoResena === "disponible" ? (
        <form
          className="panel-accion"
          onSubmit={(e) => {
            e.preventDefault();
            calificar();
          }}
        >
          <fieldset className="estrellas-elegir">
            <legend>¿Cómo te fue con {p.productor.nombreComercial}?</legend>
            {[1, 2, 3, 4, 5].map((n) => (
              <label key={n} aria-label={`${n} de 5`}>
                <input
                  type="radio"
                  name={`estrellas-${p.id}`}
                  checked={estrellas === n}
                  onChange={() => setEstrellas(n)}
                />
                <Icon name="star" size={26} fill={n <= estrellas ? "currentColor" : "none"} />
              </label>
            ))}
          </fieldset>
          <label className="campo">
            Comentario <span className="opcional">(opcional)</span>
            <textarea
              className="form-control"
              maxLength={500}
              value={texto}
              onChange={(e) => setTexto(e.target.value)}
            />
          </label>
          <button className="btn btn-brand" disabled={enviando}>
            Publicar reseña
          </button>
        </form>
      ) : null}
      {error ? <EstadoError mensaje={error.mensaje} sugerencia={sugerencia(error.regla)} /> : null}
      {estadoResena === "error" && (
        <EstadoError
          mensaje="No pudimos comprobar la reseña de este pedido."
          reintentar={alConsultarResenas}
        />
      )}

      {tieneDisputa && <DetalleDisputa pedidoId={p.id} version={version + aperturas} />}
      <details
        className="pedido-detalle"
        onToggle={(evento) => {
          if (tieneDisputa && evento.currentTarget.open) setAperturas((actual) => actual + 1);
        }}
      >
        <summary>Detalle e historial</summary>
        <dl className="desglose">
          <div>
            <dt>Productos</dt>
            <dd>{money(p.desglose.subtotal)}</dd>
          </div>
          {p.desglose.descuento > 0 ? (
            <div>
              <dt>Descuento</dt>
              <dd>−{money(p.desglose.descuento)}</dd>
            </div>
          ) : null}
          <div>
            <dt>Flete</dt>
            <dd>{money(p.desglose.costoFlete)}</dd>
          </div>
          <div>
            <dt>Servicio AgroDirecto</dt>
            <dd>{money(p.desglose.comision)}</dd>
          </div>
          <div>
            <dt>Recibe el agricultor</dt>
            <dd>{money(p.desglose.montoProductor)}</dd>
          </div>
        </dl>
        <ol className="historial">
          {p.historial.map((h, i) => (
            <li key={i}>
              <strong>{ESTADO_PEDIDO[h.estadoNuevo].texto}</strong> · {fecha(h.fecha)}
              {h.canal === "SMS"
                ? " · respondió por SMS"
                : h.canal === "SISTEMA"
                  ? " · automático"
                  : ""}
              {h.comentario ? <span> — {h.comentario}</span> : null}
            </li>
          ))}
        </ol>
      </details>
    </li>
  );
}
