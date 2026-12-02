import { Icon } from "@/components/Icon";
import type { ProductorGestion } from "@/types/api";

export type AccesoAgricultor = "gestionar" | "verificar" | "publicar" | "pedidos" | "mensajes";

export function MisAgricultores({
  productores,
  registrar,
  abrir,
}: {
  productores: ProductorGestion[];
  registrar: () => void;
  abrir: (id: number, acceso: AccesoAgricultor) => void;
}) {
  return (
    <section className="mb-4" aria-label="Agricultores a mi cargo">
      <div className="panel-cabecera">
        <h1>Mis agricultores</h1>
        <button type="button" className="btn btn-brand" onClick={registrar}>
          <Icon name="plus" size={16} /> Registrar agricultor
        </button>
      </div>
      {!productores.length ? (
        <p className="aviso aviso-info">Aún no tienes agricultores a tu cargo.</p>
      ) : (
        <ul className="lista-pedidos">
          {productores.map((productor) => (
            <li key={productor.id} className="surface-card tarjeta-pedido">
              <div className="pedido-cabecera">
                <div>
                  <h2>{productor.nombreComercial}</h2>
                  <p>
                    {productor.provincia}, {productor.region}
                  </p>
                </div>
                <span
                  className={`status-badge status-${productor.verificado ? "success" : "warning"}`}
                >
                  {productor.verificado ? "Verificado" : "Por verificar"}
                </span>
              </div>
              <div className="acciones-fila mb-0">
                <button
                  type="button"
                  className="btn btn-claro"
                  onClick={() => abrir(productor.id, "gestionar")}
                >
                  Gestionar perfil
                </button>
                {!productor.verificado && (
                  <button
                    type="button"
                    className="btn btn-claro"
                    onClick={() => abrir(productor.id, "verificar")}
                  >
                    Verificar identidad
                  </button>
                )}
                <button
                  type="button"
                  className="btn btn-claro"
                  onClick={() => abrir(productor.id, "publicar")}
                >
                  {productor.verificado ? "Publicar producto" : "Preparar producto"}
                </button>
                <button
                  type="button"
                  className="btn btn-claro"
                  onClick={() => abrir(productor.id, "pedidos")}
                >
                  Ver pedidos
                </button>
                <button
                  type="button"
                  className="btn btn-claro"
                  onClick={() => abrir(productor.id, "mensajes")}
                >
                  Mensajes
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
