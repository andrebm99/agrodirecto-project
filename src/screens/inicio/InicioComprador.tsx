"use client";

import { Icon } from "@/components/Icon";
import { EstadoError } from "@/components/EstadoError";
import { EstadoPedido } from "@/components/EstadoPedido";
import type { EstadoApp } from "@/hooks/estadoApp";
import { useConsulta } from "@/hooks/useConsulta";
import { pedidosApi } from "@/services/api";
import type { Pedido } from "@/types/api";
import { fecha, money } from "@/utils/format";
import { EN_CURSO, MODALIDAD } from "@/utils/pedido";

type Props = Pick<EstadoApp, "navigate" | "usuario" | "tiempoReal">;

/** Lo que el comprador debe hacer ahora, según las acciones que el backend permite en cada pedido. */
function pendiente(p: Pedido): string | null {
  if (p.acciones.includes("PAGAR")) return "Falta pagar";
  if (p.acciones.includes("CONFIRMAR_RECEPCION")) return "Confirma que lo recibiste";
  if (p.acciones.includes("CALIFICAR")) return "Cuéntanos cómo te fue";
  return null;
}

export function InicioComprador({ navigate, usuario, tiempoReal }: Props) {
  const { datos, cargando, error, recargar } = useConsulta(
    `inicio:mis-pedidos:${tiempoReal.version}`,
    (signal) => pedidosApi.misPedidos(undefined, signal),
    { mantenerAnteriores: true },
  );
  const pedidos = datos ?? [];
  const enCurso = pedidos.filter((p) => EN_CURSO.includes(p.estado));
  const porAtender = pedidos.filter((p) => pendiente(p));
  const terminados = pedidos.filter((p) => p.estado === "COMPLETADO");
  const retenido = pedidos
    .filter((p) => p.pago?.estado === "RETENIDO" && EN_CURSO.includes(p.estado))
    .reduce((t, p) => t + p.desglose.total, 0);
  const nombre = usuario?.nombre.split(" ")[0] ?? "";

  return (
    <main className="inicio inicio-rol rol-comprador">
      <section className="saludo saludo-compacto">
        <div className="container saludo-fila">
          <div>
            <h1>Hola, {nombre}</h1>
            <p>
              {porAtender.length
                ? `${porAtender.length} ${porAtender.length === 1 ? "pedido necesita" : "pedidos necesitan"} tu atención.`
                : enCurso.length
                  ? "Tus pedidos avanzan. Te avisamos cuando haya novedades."
                  : "Aún no tienes pedidos en curso. Elige productos directo del agricultor."}
            </p>
          </div>
          <div className="portada-acciones">
            <button className="btn btn-brand" onClick={() => navigate("catalogo")}>
              Seguir comprando
              <Icon name="arrow-right" size={18} />
            </button>
            <button className="btn btn-claro" onClick={() => navigate("pedidos")}>
              Ver todos mis pedidos
            </button>
          </div>
        </div>
      </section>

      <section className="bloque">
        <div className="container">
          <dl className="resumen-tejido resumen-denso">
            <div>
              <dt>Pedidos en curso</dt>
              <dd>{enCurso.length}</dd>
            </div>
            <div>
              <dt>Necesitan tu atención</dt>
              <dd>{porAtender.length}</dd>
            </div>
            <div>
              <dt>Pago retenido hasta la entrega</dt>
              <dd>{money(retenido)}</dd>
            </div>
            <div>
              <dt>Pedidos completados</dt>
              <dd>{terminados.length}</dd>
            </div>
          </dl>
          {error ? <EstadoError mensaje={error} reintentar={recargar} /> : null}

          <div className="tablero">
            <div className="tablero-principal">
              <h2 className="titulo-lista">Pedidos en curso</h2>
              {cargando && !datos ? <p className="texto-suave">Cargando tus pedidos…</p> : null}
              {!cargando && !error && !enCurso.length ? (
                <p className="texto-suave">No hay pedidos en curso. Cuando compres, los seguirás aquí.</p>
              ) : null}
              <ul className="lista-trabajo">
                {enCurso.slice(0, 6).map((p) => (
                  <li key={p.id}>
                    <div>
                      <strong>
                        {p.codigo} · {p.productor.nombreComercial}
                      </strong>
                      <span>
                        {p.lineas
                          .map((l) => `${l.cantidad} × ${l.formato} de ${l.producto.toLowerCase()}`)
                          .join(", ")}
                      </span>
                      <span>
                        {[
                          MODALIDAD[p.modalidadEntrega]?.titulo,
                          p.fechaEntregaEstimada ? `llega hasta el ${fecha(p.fechaEntregaEstimada)}` : null,
                        ]
                          .filter(Boolean)
                          .join(" · ")}
                      </span>
                    </div>
                    <EstadoPedido estado={p.estado} />
                    <b>{money(p.desglose.total)}</b>
                    <button className="btn btn-claro" onClick={() => navigate("pedidos")}>
                      {pendiente(p) ?? "Ver"}
                    </button>
                  </li>
                ))}
              </ul>
            </div>

            <aside className="tablero-lateral" aria-label="Compras anteriores">
              <h2 className="titulo-lista">Compraste hace poco</h2>
              {!terminados.length ? (
                <p className="texto-suave">Aquí verás a los agricultores a quienes ya compraste.</p>
              ) : (
                <ul className="lista-simple">
                  {terminados.slice(0, 5).map((p) => (
                    <li key={p.id}>
                      <span>
                        {p.productor.nombreComercial}
                        <small>{p.codigo} · {fecha(p.actualizadoEn)}</small>
                      </span>
                      <b>{money(p.desglose.total)}</b>
                    </li>
                  ))}
                </ul>
              )}
              <div className="atajos">
                <button className="btn btn-claro" onClick={() => navigate("productores")}>
                  Ver productores
                </button>
                <button className="btn btn-claro" onClick={() => navigate("catalogo")}>
                  Ver productos
                </button>
              </div>
            </aside>
          </div>
        </div>
      </section>
    </main>
  );
}
