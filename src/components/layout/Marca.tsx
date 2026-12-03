/** Rombo escalonado, el motivo de los tejidos andinos, como marca de AgroDirecto. */
export function MarcaTejido({ size = 34 }: { size?: number }) {
  return (
    <svg
      className="marca-tejido"
      width={size}
      height={size}
      viewBox="0 0 32 32"
      aria-hidden="true"
      focusable="false"
    >
      <path d="M16 1h4v4h4v4h4v4h4v6h-4v4h-4v4h-4v4h-8v-4H8v-4H4v-4H0v-6h4V9h4V5h4V1Z" fill="var(--forest)" />
      <path d="M16 8h2v3h3v3h3v4h-3v3h-3v3h-4v-3h-3v-3H8v-4h3v-3h3V8Z" fill="var(--mostaza)" />
      <path d="M15 14h2v4h-2z" fill="var(--fucsia)" />
    </svg>
  );
}

/** Franja de color: la de cada rol, o las cuatro juntas para quien aún no ingresó. */
export function FranjaRol({ rol }: { rol: "comprador" | "productor" | "agente" | "administrador" | null }) {
  return (
    <div className={`franja-rol ${rol ? `franja-${rol}` : "franja-visitante"}`} aria-hidden="true">
      <i />
      <i />
      <i />
      <i />
    </div>
  );
}
