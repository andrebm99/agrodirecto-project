"use client";

import { useRef, useState } from "react";

import { Icon } from "@/components/Icon";
import { EstadoError } from "@/components/EstadoError";
import { Pestanas } from "@/components/Pestanas";
import { EditorZonas } from "@/components/gestion/EditorZonas";
import { FormularioProductor } from "@/components/gestion/FormularioProductor";
import { MensajesProductor } from "@/components/gestion/MensajesProductor";
import { MisAgricultores, type AccesoAgricultor } from "@/components/gestion/MisAgricultores";
import { PedidosRecibidos } from "@/components/gestion/PedidosRecibidos";
import type { EstadoApp } from "@/hooks/estadoApp";
import { useConsulta } from "@/hooks/useConsulta";
import { ApiError, gestionProductosApi, productoresApi } from "@/services/api";
import type { EstadoProducto, ProductoGestion } from "@/types/api";
import { money } from "@/utils/format";

type Props = Pick<
  EstadoApp,
  "navigate" | "setToast" | "gestion" | "catalogo" | "sessionRole" | "view" | "tiempoReal"
>;
const SECCIONES = [
  ["productos", "Productos"],
  ["pedidos", "Pedidos"],
  ["entregas", "Entregas y cobro"],
  ["mensajes", "Mensajes"],
] as const;
type Pestana = (typeof SECCIONES)[number][0];

const ESTADO: Record<EstadoProducto, { texto: string; tono: string }> = {
  ACTIVO: { texto: "Publicado", tono: "success" },
  BORRADOR: { texto: "Borrador", tono: "warning" },
  RETIRADO: { texto: "Retirado", tono: "danger" },
};

/** Panel del productor y del agente de campo: productos, pedidos, entregas y mensajes de cada agricultor. */
export function ProducerDashboard({
  navigate,
  setToast,
  gestion,
  catalogo,
  sessionRole,
  view,
  tiempoReal,
}: Props) {
  const [pestana, setPestana] = useState<Pestana>(view === "recibidos" ? "pedidos" : "productos");
  const [registrando, setRegistrando] = useState(false);
  const [editando, setEditando] = useState<number | null>(null);
  const activo = gestion.activo;
  const esAgente = sessionRole === "agente";
  const esPortadaAgente = esAgente && view === "productor";
  const panelSeleccionado = useRef<HTMLDivElement>(null);
  const abrirAgricultor = (id: number, acceso: AccesoAgricultor) => {
    gestion.elegir(id);
    if (acceso === "publicar" || acceso === "pedidos") {
      navigate(acceso === "publicar" ? "publicar" : "recibidos");
    } else if (acceso === "gestionar") {
      setEditando(id);
    } else {
      setPestana(acceso === "mensajes" ? "mensajes" : "productos");
      panelSeleccionado.current?.focus();
    }
  };
  const portadaAgente = (
    <MisAgricultores
      productores={gestion.productores}
      registrar={() => setRegistrando(true)}
      abrir={abrirAgricultor}
    />
  );

  if (gestion.cargando && !gestion.productores.length)
    return <main className="cargando-pantalla">Cargando tu panel…</main>;

  if (gestion.error) {
    return (
      <main className="content-page">
        <div className="container">
          <EstadoError mensaje={gestion.error} reintentar={gestion.recargar} />
        </div>
      </main>
    );
  }

  if (esAgente && !activo && !registrando) {
    return (
      <main className="content-page">
        <div className="container">
          {esPortadaAgente ? (
            portadaAgente
          ) : (
            <div className="page-title compact">
              <h1>Pedidos recibidos</h1>
              <p>Aún no tienes agricultores a tu cargo.</p>
              <button type="button" className="btn btn-brand" onClick={() => navigate("productor")}>
                Ir a Mis agricultores
              </button>
            </div>
          )}
        </div>
      </main>
    );
  }

  if (activo && editando === activo.id) {
    return (
      <main className="content-page">
        <div className="container narrow-container">
          <FormularioProductor
            key={activo.id}
            modo="edicion"
            productor={activo}
            regiones={catalogo.regiones}
            onCancelar={() => setEditando(null)}
            onListo={(productor) => {
              setToast(`Guardaste el perfil de ${productor.nombreComercial}.`);
              setEditando(null);
              gestion.recargar();
              catalogo.recargarProductos();
            }}
          />
        </div>
      </main>
    );
  }

  if (registrando || !activo) {
    const modo = sessionRole === "productor" ? "propio" : "asistido";
    return (
      <main className="content-page">
        <div className="container narrow-container">
          {sessionRole === "administrador" && !activo ? (
            <p className="aviso aviso-info">No hay productores registrados todavía.</p>
          ) : (
            <FormularioProductor
              modo={modo}
              regiones={catalogo.regiones}
              onCancelar={activo || registrando ? () => setRegistrando(false) : undefined}
              onListo={(p) => {
                setToast(
                  modo === "propio"
                    ? "Tu perfil está listo."
                    : `Registraste a ${p.nombreComercial}.`,
                );
                setRegistrando(false);
                gestion.recargar();
                gestion.elegir(p.id);
              }}
            />
          )}
        </div>
      </main>
    );
  }

  const verificar = async () => {
    try {
      await productoresApi.verificar(activo.id);
      setToast(`Verificaste a ${activo.nombreComercial}. Ya puede publicar productos.`);
      gestion.recargar();
    } catch (e) {
      setToast(e instanceof ApiError ? e.message : "No se pudo verificar.");
    }
  };

  const Encabezado = esPortadaAgente ? "h2" : "h1";
  return (
    <main className="content-page">
      <div className="container">
        {esPortadaAgente && portadaAgente}
        <div className="panel-cabecera" ref={panelSeleccionado} tabIndex={-1}>
          <div>
            <Encabezado className="perfil-nombre">{activo.nombreComercial}</Encabezado>
            <p>
              {activo.nombreTitular} · {activo.provincia}, {activo.region}
              {activo.tieneCuentaPropia ? "" : " · sin cuenta propia, lo gestionas tú"}
            </p>
          </div>
          <div className="acciones-fila mb-0">
            {gestion.productores.length > 1 ? (
              <label className="filtro-region">
                Agricultor
                <select
                  className="form-select"
                  value={activo.id}
                  onChange={(e) => gestion.elegir(Number(e.target.value))}
                >
                  {gestion.productores.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.nombreComercial}
                    </option>
                  ))}
                </select>
              </label>
            ) : null}
            {(esAgente || sessionRole === "productor") && (
              <button className="btn btn-claro" onClick={() => setEditando(activo.id)}>
                Editar perfil
              </button>
            )}
            {esAgente && !esPortadaAgente ? (
              <button className="btn btn-claro" onClick={() => setRegistrando(true)}>
                <Icon name="plus" size={16} /> Registrar agricultor
              </button>
            ) : null}
          </div>
        </div>

        {!activo.verificado ? (
          <div className="aviso aviso-atencion">
            <Icon name="info" size={18} />
            <div>
              <p className="mb-1">
                Falta verificar su identidad en persona: puede preparar borradores, pero no
                publicar.
              </p>
              {sessionRole !== "productor" ? (
                <button className="btn btn-claro" onClick={verificar}>
                  Comprobé su DNI en persona: verificar
                </button>
              ) : (
                <p className="mb-0">Un agente de AgroDirecto te visitará para comprobar tu DNI.</p>
              )}
            </div>
          </div>
        ) : null}

        <Pestanas
          etiqueta="Secciones del panel"
          opciones={SECCIONES}
          activa={pestana}
          elegir={setPestana}
        >
          {pestana === "productos" ? (
            <Productos productorId={activo.id} navigate={navigate} setToast={setToast} />
          ) : null}
          {pestana === "pedidos" ? (
            <PedidosRecibidos
              productorId={activo.id}
              setToast={setToast}
              version={tiempoReal.version}
            />
          ) : null}
          {pestana === "entregas" ? (
            <>
              <dl className="desglose">
                <div>
                  <dt>Cobra en</dt>
                  <dd>
                    {activo.metodoCobro.replace("_", " ")} ···{activo.numeroCobro.slice(-3)}
                  </dd>
                </div>
                <div>
                  <dt>Celular para SMS</dt>
                  <dd>{activo.telefono}</dd>
                </div>
                <div>
                  <dt>Comprobante</dt>
                  <dd>{activo.emiteFactura ? "Factura o boleta" : "Boleta"}</dd>
                </div>
                <div>
                  <dt>Verificación</dt>
                  <dd>
                    {activo.verificado
                      ? `Por ${activo.verificadoPor ?? "AgroDirecto"}`
                      : "Pendiente"}
                  </dd>
                </div>
              </dl>
              <h2 className="form-seccion">¿A dónde entrega?</h2>
              <EditorZonas
                key={activo.id}
                productor={activo}
                regiones={catalogo.regiones}
                onGuardado={gestion.recargar}
              />
            </>
          ) : null}
          {pestana === "mensajes" ? <MensajesProductor productorId={activo.id} /> : null}
        </Pestanas>
      </div>
    </main>
  );
}

function Productos({
  productorId,
  navigate,
  setToast,
}: { productorId: number } & Pick<Props, "navigate" | "setToast">) {
  const consulta = useConsulta(`productos-gestion:${productorId}`, () =>
    gestionProductosApi.listar(productorId),
  );
  const cambiar = async (p: ProductoGestion, estado: EstadoProducto) => {
    try {
      await gestionProductosApi.cambiarEstado(p.id, estado);
      setToast(`${p.nombre}: ${ESTADO[estado].texto.toLowerCase()}.`);
      consulta.recargar();
    } catch (e) {
      setToast(e instanceof ApiError ? e.message : "No se pudo cambiar el estado.");
    }
  };
  const productos = consulta.datos ?? [];
  return (
    <>
      <div className="acciones-fila">
        <button className="btn btn-brand" onClick={() => navigate("publicar")}>
          <Icon name="plus" size={16} /> Nuevo producto
        </button>
      </div>
      {consulta.error ? (
        <EstadoError mensaje={consulta.error} reintentar={consulta.recargar} />
      ) : !productos.length ? (
        <p className="text-muted">
          {consulta.cargando ? "Cargando productos…" : "Todavía no hay productos. Crea el primero."}
        </p>
      ) : (
        <ul className="lista-pedidos">
          {productos.map((p) => (
            <li key={p.id} className="tarjeta-pedido producto-gestion">
              <div className="pedido-cabecera">
                <div>
                  <h2>{p.nombre}</h2>
                  <p>
                    {p.formatos
                      .filter((f) => f.activo)
                      .map((f) => `${f.nombre}: ${money(f.precio)} · ${f.stock} disp.`)
                      .join(" · ")}
                  </p>
                </div>
                <span className={`status-badge status-${ESTADO[p.estado].tono} estado-pedido`}>
                  {ESTADO[p.estado].texto}
                </span>
              </div>
              {p.alertas.map((a) => (
                <p key={a} className="aviso aviso-atencion mt-2 mb-0">
                  <Icon name="warning" size={18} /> {a}
                </p>
              ))}
              <div className="acciones-fila mt-3 mb-0">
                <button className="btn btn-claro" onClick={() => navigate("publicar", p.id)}>
                  Editar
                </button>
                {p.estado !== "ACTIVO" ? (
                  <button className="btn btn-claro" onClick={() => cambiar(p, "ACTIVO")}>
                    Publicar
                  </button>
                ) : null}
                {p.estado === "ACTIVO" ? (
                  <button className="btn btn-claro" onClick={() => cambiar(p, "RETIRADO")}>
                    Retirar
                  </button>
                ) : null}
              </div>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
