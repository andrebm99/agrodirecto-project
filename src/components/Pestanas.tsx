"use client";

import { useId, type KeyboardEvent, type ReactNode } from "react";

export function Pestanas<T extends string>({
  etiqueta,
  opciones,
  activa,
  elegir,
  children,
}: {
  etiqueta: string;
  opciones: readonly (readonly [T, string])[];
  activa: T;
  elegir: (valor: T) => void;
  children: ReactNode;
}) {
  const prefijo = useId();
  const controlarTecla = (evento: KeyboardEvent<HTMLButtonElement>, indice: number) => {
    const ultimo = opciones.length - 1;
    const destinos: Record<string, number> = {
      ArrowLeft: indice === 0 ? ultimo : indice - 1,
      ArrowRight: indice === ultimo ? 0 : indice + 1,
      Home: 0,
      End: ultimo,
    };
    if (!Object.hasOwn(destinos, evento.key)) return;
    evento.preventDefault();
    const [destino] = opciones[destinos[evento.key]];
    elegir(destino);
    document.getElementById(`${prefijo}-tab-${destino}`)?.focus();
  };

  return (
    <>
      <div className="pestanas" role="tablist" aria-label={etiqueta}>
        {opciones.map(([valor, texto], indice) => (
          <button
            type="button"
            key={valor}
            id={`${prefijo}-tab-${valor}`}
            role="tab"
            aria-controls={`${prefijo}-panel-${valor}`}
            aria-selected={activa === valor}
            tabIndex={activa === valor ? 0 : -1}
            className={activa === valor ? "active" : ""}
            onClick={() => elegir(valor)}
            onKeyDown={(evento) => controlarTecla(evento, indice)}
          >
            {texto}
          </button>
        ))}
      </div>
      {opciones.map(([valor]) => (
        <section
          key={valor}
          id={`${prefijo}-panel-${valor}`}
          className="surface-card form-card"
          role="tabpanel"
          aria-labelledby={`${prefijo}-tab-${valor}`}
          hidden={activa !== valor}
          tabIndex={0}
        >
          {activa === valor ? children : null}
        </section>
      ))}
    </>
  );
}
