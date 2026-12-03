/** Ruta del producto en tres escenas ilustradas en SVG (sin imágenes pesadas), unidas por un hilo tejido. */
export function RutaProducto() {
  return (
    <section className="bloque ruta" aria-labelledby="ruta-titulo">
      <div className="container">
        <h2 id="ruta-titulo">Un solo camino, del surco a tu negocio</h2>
        <ol className="ruta-escenas">
          <li>
            <svg viewBox="0 0 200 130" role="img" aria-label="Campo de cultivo al amanecer">
              <rect width="200" height="130" fill="#f4eee1" />
              <circle cx="150" cy="38" r="17" fill="#e3a21a" />
              <path d="M0 78 Q50 48 100 70 T200 62 V130 H0Z" fill="#2c7a4b" />
              <path d="M0 100 Q60 80 120 96 T200 90 V130 H0Z" fill="#17462f" />
              <g stroke="#e3a21a" strokeWidth="3" strokeLinecap="round">
                <path d="M22 122 L58 104" />
                <path d="M62 124 L98 106" />
                <path d="M102 124 L138 106" />
                <path d="M142 124 L178 106" />
              </g>
            </svg>
            <h3>Cosecha</h3>
            <p>El agricultor fija su precio y publica lo que tiene.</p>
          </li>
          <li>
            <svg viewBox="0 0 200 130" role="img" aria-label="Camión llevando la carga por la carretera">
              <rect width="200" height="130" fill="#e9dfca" />
              <path d="M0 96 H200 V130 H0Z" fill="#2d2a6e" />
              <path d="M0 112 H200" stroke="#f4eee1" strokeWidth="3" strokeDasharray="14 10" />
              <rect x="34" y="46" width="88" height="48" fill="#b3195f" />
              <rect x="122" y="60" width="38" height="34" fill="#17462f" />
              <rect x="130" y="66" width="18" height="12" fill="#f4eee1" />
              <g fill="#1b1830">
                <circle cx="62" cy="98" r="11" />
                <circle cx="140" cy="98" r="11" />
              </g>
              <g fill="#f4eee1">
                <circle cx="62" cy="98" r="4" />
                <circle cx="140" cy="98" r="4" />
              </g>
              <path d="M44 62 H112 M44 74 H112" stroke="#e3a21a" strokeWidth="4" />
            </svg>
            <h3>Transporte</h3>
            <p>El flete se calcula por distancia y el pago queda protegido.</p>
          </li>
          <li>
            <svg viewBox="0 0 200 130" role="img" aria-label="Puesto de mercado con cajones de productos">
              <rect width="200" height="130" fill="#f4eee1" />
              <path d="M24 28 H176 L164 58 H36Z" fill="#b3195f" />
              <path d="M24 28 H56 L52 58 H36Z M88 28 H120 L116 58 H84Z M152 28 H176 L164 58 H148Z" fill="#e3a21a" />
              <rect x="38" y="58" width="6" height="58" fill="#1b1830" />
              <rect x="156" y="58" width="6" height="58" fill="#1b1830" />
              <rect x="30" y="94" width="140" height="28" fill="#17462f" />
              <g>
                <circle cx="58" cy="90" r="9" fill="#e3a21a" />
                <circle cx="80" cy="91" r="9" fill="#b23a24" />
                <circle cx="102" cy="90" r="9" fill="#2c7a4b" />
                <circle cx="124" cy="91" r="9" fill="#e3a21a" />
                <circle cx="146" cy="90" r="9" fill="#b23a24" />
              </g>
            </svg>
            <h3>Tu negocio</h3>
            <p>Recibes el pedido, confirmas y se libera el pago al agricultor.</p>
          </li>
        </ol>
      </div>
    </section>
  );
}
