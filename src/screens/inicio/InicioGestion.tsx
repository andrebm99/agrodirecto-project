"use client";

import { Icon } from "@/components/Icon";
import { EstadoError } from "@/components/EstadoError";
import { EstadoPedido } from "@/components/EstadoPedido";
import type { EstadoApp } from "@/hooks/estadoApp";
import { useConsulta } from "@/hooks/useConsulta";
import { gestionProductosApi, pedidosRecibidosApi } from "@/services/api";
import type { Pedido } from "@/types/api";
import { fecha, money } from "@/utils/format";
import { MODALIDAD } from "@/utils/pedido";

type Props = Pick<EstadoApp, "navigate" | "usuario" | "sessionRole" | "gestion" | "tiempoReal">;

const STOCK_BAJO = 5;
const EN_MARCHA = ["ACEPTADO", "EN_PREPARACION", "LISTO_PARA_ENTREGA"];

const resumenLineas = (p: Pedido) =>
  p.lineas.map((l) => `${l.cantidad} × ${l.formato} de ${l.producto.toLowerCase()}`).join(", ");

const detalleEntrega = (p: Pedido) =>
  [
    MODALIDAD[p.modalidadEntrega]?.titulo,
    p.regionDestino,
    p.fechaEntregaEstimada ? `hasta el ${fecha(p.fechaEntregaEstimada)}` : null,
  ]
    .filter(Boolean)
    .join(" · ");

/** Inicio del productor y del agente: qué atender hoy, cuánto ingresa y cómo está su tienda. */
export function InicioGestion({ navigate, usuario, sessionRole, gestion, tiempoReal }: Props) {
  const esAgente = sessionRole === "agente";
  const hayProductores = gestion.productores.length > 0;
  const pedidosQ = useConsulta(
    hayProductores ? `inicio:recibidos:${tiempoReal.version}` : null,
    () => pedidosRecibidosApi.listar({}),
    { mantenerAnteriores: true },
  );
  const productosQ = useConsulta(
    hayProductores ? `inicio:productos:${tiempoReal.version}` : null,
    () => gestionProductosApi.listar(),
    { mantenerAnteriores: true },
  );
  const pedidos = pedidosQ.datos ?? [];
  const productos = productosQ.datos ?? [];

  const porAceptar = pedidos.filter((p) => p.estado === "PENDIENTE");
  const enMarcha = pedidos.filter((p) => EN_MARCHA.includes(p.estado));
  const porConfirmar = pedidos.filter((p) => p.estado === "ENTREGADO");
  const enDisputa = pedidos.filter((p) => p.estado === "EN_DISPUTA");
  const suma = (lista: Pedido[]) => lista.reduce((t, p) => t + p.desglose.montoProductor, 0);
  const aseguradoPorLiberar = suma(
    pedidos.filter(
      (p) => p.pago?.estado === "RETENIDO" && !["RECHAZADO", "CANCELADO"].includes(p.estado),
    ),
  );
  const cobrado = suma(pedidos.filter((p) => p.pago?.estado === "LIBERADO"));

  const activos = productos.filter((p) => p.estado === "ACTIVO");
  const borradores = productos.filter((p) => p.estado === "BORRADOR");
  const stockBajo = productos.flatMap((p) =>
    p.estado === "ACTIVO"
      ? p.formatos
          .filter((f) => f.activo && f.stock <= STOCK_BAJO)
          .map((f) => ({ id: f.id, producto: p.nombre, formato: f.nombre, stock: f.stock }))
      : [],
  );
  const conAlertas = productos.filter((p) => p.alertas.length);
  const sinVerificar = gestion.productores.filter((p) => !p.verificado);

  const nombre = usuario?.nombre.split(" ")[0] ?? "";
  const sinPerfil = !esAgente && !gestion.cargando && !hayProductores;
  const mensaje = sinPerfil
    ? "Crea el perfil de tu chacra para empezar a vender."
    : porAceptar.length
      ? `${porAceptar.length} ${porAceptar.length === 1 ? "pedido espera" : "pedidos esperan"} tu respuesta.`
      : esAgente
        ? "No hay pedidos esperando respuesta de tus agricultores."
        : "No tienes pedidos esperando respuesta.";

  return (
    <main className={`inicio inicio-rol ${esAgente ? "rol-agente" : "rol-productor"}`}>
      <section className="saludo saludo-compacto">
        <div className="container saludo-fila">
          <div>
            <h1>{esAgente ? `Hola, ${nombre}` : `Buen día, ${nombre}`}</h1>
            <p>{mensaje}</p>
          </div>
          <div className="portada-acciones">
            {sinPerfil ? (
              <button className="btn btn-brand" onClick={() => navigate("productor")}>
                Crear mi perfil
                <Icon name="arrow-right" size={18} />
              </button>
            ) : (
              <>
                <button className="btn btn-brand" onClick={() => navigate("recibidos")}>
                  Atender pedidos
                  <Icon name="arrow-right" size={18} />
                </button>
                <button className="btn btn-claro" onClick={() => navigate("publicar")}>
                  Publicar producto
                </button>
              </>
            )}
          </div>
        </div>
      </section>

      {!sinPerfil ? (
        <section className="bloque">
          <div className="container">
            <dl className="resumen-tejido resumen-denso">
              <div>
                <dt>Esperan tu respuesta</dt>
                <dd>{porAceptar.length}</dd>
              </div>
              <div>
                <dt>Por preparar o entregar</dt>
                <dd>{enMarcha.length}</dd>
              </div>
              <div>
                <dt>Pago asegurado por liberar</dt>
                <dd>{money(aseguradoPorLiberar)}</dd>
              </div>
              <div>
                <dt>Ya cobrado</dt>
                <dd>{money(cobrado)}</dd>
              </div>
              <div>
                <dt>Productos activos</dt>
                <dd>{activos.length}</dd>
              </div>
            </dl>

            {pedidosQ.error ? (
              <EstadoError mensaje={pedidosQ.error} reintentar={pedidosQ.recargar} />
            ) : null}

            <div className="tablero">
              <div className="tablero-principal">
                <h2 className="titulo-lista">Por responder</h2>
                {pedidosQ.cargando && !pedidosQ.datos ? (
                  <p className="texto-suave">Cargando pedidos…</p>
                ) : null}
                {!pedidosQ.cargando && !pedidosQ.error && !porAceptar.length ? (
                  <p className="texto-suave">Todo al día. Cuando llegue un pedido, lo verás aquí.</p>
                ) : null}
                <ul className="lista-trabajo">
                  {porAceptar.slice(0, 5).map((p) => (
                    <li key={p.id}>
                      <div>
                        <strong>
                          {p.codigo} · {p.comprador.razonSocial ?? p.comprador.nombre}
                          {esAgente ? ` · para ${p.productor.nombreComercial}` : ""}
                        </strong>
                        <span>{resumenLineas(p)}</span>
                        <span>{detalleEntrega(p)}</span>
                      </div>
                      <b>{money(p.desglose.montoProductor)}</b>
                      <button className="btn btn-claro" onClick={() => navigate("recibidos")}>
                        Responder
                      </button>
                    </li>
                  ))}
                </ul>

                <h2 className="titulo-lista">En marcha</h2>
                {!enMarcha.length && !porConfirmar.length && !enDisputa.length ? (
                  <p className="texto-suave">No hay pedidos en preparación ni por entregar.</p>
                ) : null}
                <ul className="lista-trabajo">
                  {[...enDisputa, ...enMarcha, ...porConfirmar].slice(0, 6).map((p) => (
                    <li key={p.id}>
                      <div>
                        <strong>
                          {p.codigo} · {p.comprador.razonSocial ?? p.comprador.nombre}
                        </strong>
                        <span>{resumenLineas(p)}</span>
                        <span>{detalleEntrega(p)}</span>
                      </div>
                      <EstadoPedido estado={p.estado} />
                      <b>{money(p.desglose.montoProductor)}</b>
                      <button className="btn btn-claro" onClick={() => navigate("recibidos")}>
                        Ver
                      </button>
                    </li>
                  ))}
                </ul>
              </div>

              <aside className="tablero-lateral" aria-label="Tu tienda">
                <h2 className="titulo-lista">Tu tienda</h2>
                <p className="texto-suave">
                  {productosQ.cargando && !productosQ.datos
                    ? "Cargando productos…"
                    : `${activos.length} ${activos.length === 1 ? "producto publicado" : "productos publicados"}` +
                      (borradores.length
                        ? `, ${borradores.length} ${borradores.length === 1 ? "borrador" : "borradores"}`
                        : "")}
                </p>
                {productosQ.error ? (
                  <EstadoError mensaje={productosQ.error} reintentar={productosQ.recargar} />
                ) : null}

                {stockBajo.length ? (
                  <>
                    <h3 className="subtitulo-lista">Stock bajo</h3>
                    <ul className="lista-simple">
                      {stockBajo.slice(0, 5).map((s) => (
                        <li key={s.id}>
                          <span>
                            {s.producto} · {s.formato}
                          </span>
                          <b className={s.stock === 0 ? "agotado" : undefined}>
                            {s.stock === 0 ? "Agotado" : `Quedan ${s.stock}`}
                          </b>
                        </li>
                      ))}
                    </ul>
                  </>
                ) : null}

                {conAlertas.length ? (
                  <>
                    <h3 className="subtitulo-lista">Precio por debajo del mercado</h3>
                    <ul className="lista-simple">
                      {conAlertas.slice(0, 3).map((p) => (
                        <li key={p.id}>
                          <span>{p.nombre}</span>
                        </li>
                      ))}
                    </ul>
                  </>
                ) : null}

                {esAgente && sinVerificar.length ? (
                  <>
                    <h3 className="subtitulo-lista">Por verificar</h3>
                    <ul className="lista-simple">
                      {sinVerificar.slice(0, 4).map((p) => (
                        <li key={p.id}>
                          <span>{p.nombreComercial}</span>
                        </li>
                      ))}
                    </ul>
                  </>
                ) : null}

                <div className="atajos">
                  <button className="btn btn-claro" onClick={() => navigate("productor")}>
                    {esAgente ? "Mis agricultores" : "Mis productos"}
                  </button>
                  <button className="btn btn-claro" onClick={() => navigate("publicar")}>
                    Publicar producto
                  </button>
                </div>
              </aside>
            </div>
          </div>
        </section>
      ) : null}
    </main>
  );
}
