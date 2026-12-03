export function EstadoError({
  mensaje,
  reintentar,
  sugerencia,
}: {
  mensaje: string;
  reintentar?: () => void;
  sugerencia?: string | null;
}) {
  return (
    <div className="aviso aviso-error mb-3">
      <div role="alert">
        <p className="mb-0">{mensaje}</p>
        {sugerencia && <p className="mb-0 mt-1">{sugerencia}</p>}
      </div>
      {reintentar && (
        <button type="button" className="btn btn-claro mt-2" onClick={reintentar}>
          Reintentar
        </button>
      )}
    </div>
  );
}
