"use client";

import { Icon } from "@/components/Icon";
import { EstadoError } from "@/components/EstadoError";
import type { EstadoApp } from "@/hooks/estadoApp";
import { useConsulta } from "@/hooks/useConsulta";
import { adminApi, confianzaApi } from "@/services/api";
import type { EstadoPedido } from "@/types/api";
import { fecha, money } from "@/utils/format";
import { ESTADO_PEDIDO, MOTIVO_RECLAMO } from "@/utils/pedido";

type Props = Pick<EstadoApp, "navigate" | "usuario">;

/** Inicio de administración: lo que necesita decisión hoy y cómo va el dinero de la plataforma. */
export function InicioAdmin({ navigate, usuario }: Props) {
  const resumenQ = useConsulta("inicio:admin", () => adminApi.resumen());
  const disputasQ = useConsulta("inicio:admin:disputas", () => confianzaApi.disputasAdmin("ABIERTA"));
  const datos = resumenQ.datos;
  const disputas = disputasQ.datos ?? [];
  const pend = datos?.pendientesDeVerificacion;
  const porVerificar = pend ? pend.agentes + pend.compradores + pend.productores : 0;
  const nombre = usuario?.nombre.split(" ")[0] ?? "";
  const estados = Object.entries(datos?.pedidosPorEstado ?? {}).filter(([, n]) => n) as [
    EstadoPedido,
    number,
  ][];

  return (
    <main className="inicio inicio-rol rol-administrador">
      <section className="saludo saludo-compacto">
        <div className="container saludo-fila">
          <div>
            <h1>Hola, {nombre}</h1>
            <p>
              {datos
                ? datos.disputasAbiertas
                  ? `${datos.disputasAbiertas} ${datos.disputasAbiertas === 1 ? "reclamo abierto" : "reclamos abiertos"}: el pago queda congelado hasta que lo resuelvas.`
                  : "No hay reclamos abiertos."
                : "Revisa cuentas, reclamos y precios de referencia."}
            </p>
          </div>
          <div className="portada-acciones">
            <button className="btn btn-brand" onClick={() => navigate("admin")}>
              Abrir administración
              <Icon name="arrow-right" size={18} />
            </button>
          </div>
        </div>
      </section>

      <section className="bloque">
        <div className="container">
          {resumenQ.error ? <EstadoError mensaje={resumenQ.error} reintentar={resumenQ.recargar} /> : null}
          {resumenQ.cargando && !datos ? <p className="texto-suave">Cargando resumen…</p> : null}
          {datos ? (
            <>
              <dl className="resumen-tejido resumen-denso">
                <div>
                  <dt>Reclamos abiertos</dt>
                  <dd>{datos.disputasAbiertas}</dd>
                </div>
                <div>
                  <dt>Cuentas por verificar</dt>
                  <dd>{porVerificar}</dd>
                </div>
                <div>
                  <dt>Dinero retenido</dt>
                  <dd>{money(datos.dinero.retenido)}</dd>
                </div>
                <div>
                  <dt>Comisiones ganadas</dt>
                  <dd>{money(datos.dinero.comisiones)}</dd>
                </div>
                <div>
                  <dt>Productos activos</dt>
                  <dd>{datos.productosActivos}</dd>
                </div>
              </dl>

              <div className="tablero">
                <div className="tablero-principal">
                  <h2 className="titulo-lista">Reclamos por resolver</h2>
                  {disputasQ.error ? (
                    <EstadoError mensaje={disputasQ.error} reintentar={disputasQ.recargar} />
                  ) : null}
                  {!disputasQ.cargando && !disputasQ.error && !disputas.length ? (
                    <p className="texto-suave">No hay reclamos abiertos.</p>
                  ) : null}
                  <ul className="lista-trabajo">
                    {disputas.slice(0, 6).map((d) => (
                      <li key={d.id}>
                        <div>
                          <strong>
                            {d.pedido} · {MOTIVO_RECLAMO[d.motivo]?.texto ?? d.motivo}
                          </strong>
                          <span>
                            {d.comprador} reclama a {d.productor}
                          </span>
                          <span>
                            Abierto el {fecha(d.creadaEn)}
                            {d.descargo ? " · el agricultor ya respondió" : " · sin respuesta del agricultor"}
                          </span>
                        </div>
                        <b>{money(d.montoEnJuego)}</b>
                        <button className="btn btn-claro" onClick={() => navigate("admin")}>
                          Resolver
                        </button>
                      </li>
                    ))}
                  </ul>

                  <h2 className="titulo-lista">Quién vende más</h2>
                  {!datos.topProductores.length ? (
                    <p className="texto-suave">Aún no hay ventas completadas.</p>
                  ) : (
                    <ul className="lista-simple">
                      {datos.topProductores.slice(0, 5).map((p) => (
                        <li key={p.productorId}>
                          <span>
                            {p.nombreComercial}
                            <small>{p.pedidos} {p.pedidos === 1 ? "pedido" : "pedidos"}</small>
                          </span>
                          <b>{money(p.ventas)}</b>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>

                <aside className="tablero-lateral" aria-label="Estado de la plataforma">
                  <h2 className="titulo-lista">Plataforma</h2>
                  <ul className="lista-simple">
                    <li>
                      <span>Total transado</span>
                      <b>{money(datos.dinero.transado)}</b>
                    </li>
                    <li>
                      <span>Pagado a agricultores</span>
                      <b>{money(datos.dinero.pagadoAgricultores)}</b>
                    </li>
                    <li>
                      <span>Llega al agricultor</span>
                      <b>
                        {datos.dinero.porcentajeAlAgricultor === null
                          ? "—"
                          : `${datos.dinero.porcentajeAlAgricultor}%`}
                      </b>
                    </li>
                    <li>
                      <span>Productores verificados</span>
                      <b>
                        {datos.productoresVerificados} de {datos.productores}
                      </b>
                    </li>
                  </ul>

                  {porVerificar ? (
                    <>
                      <h3 className="subtitulo-lista">Por verificar</h3>
                      <ul className="lista-simple">
                        {pend && pend.productores ? (
                          <li>
                            <span>Productores</span>
                            <b>{pend.productores}</b>
                          </li>
                        ) : null}
                        {pend && pend.agentes ? (
                          <li>
                            <span>Agentes</span>
                            <b>{pend.agentes}</b>
                          </li>
                        ) : null}
                        {pend && pend.compradores ? (
                          <li>
                            <span>Compradores</span>
                            <b>{pend.compradores}</b>
                          </li>
                        ) : null}
                      </ul>
                    </>
                  ) : null}

                  {estados.length ? (
                    <>
                      <h3 className="subtitulo-lista">Pedidos por estado</h3>
                      <ul className="lista-simple">
                        {estados.map(([estado, n]) => (
                          <li key={estado}>
                            <span>{ESTADO_PEDIDO[estado]?.texto ?? estado}</span>
                            <b>{n}</b>
                          </li>
                        ))}
                      </ul>
                    </>
                  ) : null}
                </aside>
              </div>
            </>
          ) : null}
        </div>
      </section>
    </main>
  );
}
