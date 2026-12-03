"use client";

import { Icon } from "@/components/Icon";
import { ProductCard } from "@/components/ProductCard";
import type { EstadoApp } from "@/hooks/estadoApp";
import { useConsulta } from "@/hooks/useConsulta";
import { catalogoApi } from "@/services/api";
import { money } from "@/utils/format";
import { RutaProducto } from "./RutaProducto";

type Props = Pick<EstadoApp, "navigate" | "setRole" | "catalogo" | "setToast">;

/** Pedido de ejemplo: producto S/ 268, flete S/ 25 y comisión del 5% sobre el producto, que paga el comprador. */
const EJEMPLO = { producto: 268, flete: 25, comision: 13.4 };
const EJEMPLO_TOTAL = EJEMPLO.producto + EJEMPLO.flete + EJEMPLO.comision;
const EJEMPLO_AGRICULTOR = EJEMPLO.producto + EJEMPLO.flete;

const CATEGORIAS = ["Tubérculos", "Hortalizas", "Frutas", "Granos"];

export function InicioPublico({ navigate, setRole, catalogo, setToast }: Props) {
  const publicados = useConsulta("inicio:productos", (signal) => catalogoApi.buscar({}, signal));
  const productos = publicados.datos ?? [];

  const vender = () => {
    setRole("productor");
    navigate("registro");
  };
  const comprar = () => {
    setRole("comprador");
    navigate("registro");
  };
  const acompanar = () => {
    setRole("agente");
    navigate("registro");
  };

  return (
    <main className="inicio">
      <section className="portada">
        <div className="container portada-grid">
          <div className="portada-texto">
            <h1>
              Del campo a tu negocio, <span>sin tantos intermediarios.</span>
            </h1>
            <p>Compra directo a pequeños agricultores del Perú, al precio que ellos fijan.</p>
            <div className="portada-acciones">
              <button className="btn btn-brand btn-lg" onClick={() => navigate("catalogo")}>
                Ver productos
                <Icon name="arrow-right" size={18} />
              </button>
              <button className="btn btn-claro btn-lg" onClick={vender}>
                Quiero vender
              </button>
            </div>
          </div>
          <figure className="portada-foto">
            <div className="mosaico" role="img" aria-label="Papa, tomate y palta de productores peruanos">
              <img src="/images/products/potatoes.jpg" alt="" fetchPriority="high" />
              <img src="/images/products/tomatoes.jpg" alt="" fetchPriority="high" />
              <img src="/images/products/avocados.jpg" alt="" />
            </div>
          </figure>
        </div>
        <div className="tejido" aria-hidden="true">
          <i />
          <i />
          <i />
          <i />
          <i />
        </div>
      </section>

      <RutaProducto />

      <section className="bloque bloque-pago" id="como-funciona">
        <div className="container pago-grid">
          <div className="pago-texto">
            <h2>El agricultor recibe su precio completo</h2>
            <p>
              La comisión de servicio es del 5% y la paga quien compra. Tu dinero queda retenido
              hasta que confirmas la entrega.
            </p>
            <ol className="pasos-tejido">
              <li>Eliges productos de un mismo agricultor.</li>
              <li>Pagas; el dinero queda protegido.</li>
              <li>El agricultor acepta y entrega.</li>
              <li>Confirmas y se libera su pago.</li>
            </ol>
          </div>
          <figure className="pago-barra" aria-labelledby="pago-ejemplo">
            <figcaption id="pago-ejemplo">
              Ejemplo: de los <strong>{money(EJEMPLO_TOTAL)}</strong> que paga el comprador,{" "}
              <strong>{money(EJEMPLO_AGRICULTOR)}</strong> llegan íntegros al agricultor.
            </figcaption>
            <div className="barra-tejida" role="img" aria-label="Reparto del pago de ejemplo">
              <span className="b-producto" style={{ flexGrow: EJEMPLO.producto }}>
                Productos
              </span>
              <span className="b-flete" style={{ flexGrow: EJEMPLO.flete }}>
                Flete
              </span>
              <span className="b-comision" style={{ flexGrow: EJEMPLO.comision }}>
                5%
              </span>
            </div>
            <dl className="barra-leyenda">
              <div>
                <dt>Productos</dt>
                <dd>{money(EJEMPLO.producto)}</dd>
              </div>
              <div>
                <dt>Flete</dt>
                <dd>{money(EJEMPLO.flete)}</dd>
              </div>
              <div>
                <dt>Comisión del servicio</dt>
                <dd>{money(EJEMPLO.comision)}</dd>
              </div>
            </dl>
          </figure>
        </div>
      </section>

      <section className="puertas" aria-label="Elige cómo quieres usar AgroDirecto">
        <button className="puerta puerta-comprador" onClick={comprar}>
          <div>
            <h2>Compro</h2>
            <p>Restaurantes, bodegas y negocios que piden fresco, directo del campo.</p>
          </div>
          <span>
            Crear cuenta de comprador <Icon name="arrow-right" size={17} />
          </span>
        </button>
        <button className="puerta puerta-productor" onClick={vender}>
          <div>
            <h2>Vendo</h2>
            <p>Fijas tu precio, recibes tu pedido y cobras al entregar.</p>
          </div>
          <span>
            Crear cuenta de productor <Icon name="arrow-right" size={17} />
          </span>
        </button>
        <button className="puerta puerta-agente" onClick={acompanar}>
          <div>
            <h2>Acompaño</h2>
            <p>Promotores y cooperativas que venden en nombre de agricultores sin computadora.</p>
          </div>
          <span>
            Crear cuenta de agente <Icon name="arrow-right" size={17} />
          </span>
        </button>
      </section>

      <section className="bloque bloque-sms">
        <div className="container sms-grid">
          <div className="sms-texto">
            <h2>Sin computadora también se vende</h2>
            <p>
              El agricultor recibe cada pedido por mensaje de texto y responde <b>1</b> para aceptar
              o <b>2</b> para rechazar. No necesita internet ni una cuenta en la web.
            </p>
          </div>
          <div className="telefono" role="img" aria-label="Ejemplo de conversación por mensaje de texto">
            <p className="sms-entrante">
              AgroDirecto: nuevo pedido AG-2526 de Restaurante Sabor Andino: 2 x Saco de 50 kg de
              Papa amarilla. Recibirás S/ 261.00 (pago asegurado). Responde 1 AG-2526 para ACEPTAR o
              2 AG-2526 para RECHAZAR.
            </p>
            <p className="sms-saliente">1 AG-2526</p>
            <small>Ejemplo de mensaje</small>
          </div>
        </div>
      </section>

      <section className="bloque bloque-vitrina">
        <div className="container">
          <div className="vitrina-titulo">
            <h2>Esta semana en el campo</h2>
            <div className="chips-categoria">
              {CATEGORIAS.map((c) => (
                <button
                  key={c}
                  onClick={() => {
                    catalogo.setCategoria(c);
                    catalogo.setSoloFavoritos(false);
                    navigate("catalogo");
                  }}
                >
                  {c}
                </button>
              ))}
            </div>
          </div>
          <div className="row g-4">
            {productos.slice(0, 4).map((producto) => (
              <div className="col-12 col-sm-6 col-lg-3" key={producto.id}>
                <ProductCard
                  producto={producto}
                  favorito={catalogo.idsFavoritos.has(producto.id)}
                  onAbrir={(id) => navigate("producto", id)}
                  onFavorito={async (id) => {
                    if (!(await catalogo.alternarFavorito(id)))
                      setToast("Inicia sesión para guardar tus productos favoritos.");
                  }}
                />
              </div>
            ))}
          </div>
          <button className="btn btn-brand btn-lg mt-4" onClick={() => navigate("catalogo")}>
            Ver todo el catálogo
            <Icon name="arrow-right" size={18} />
          </button>
        </div>
      </section>
    </main>
  );
}
