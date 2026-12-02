/**
 * Dirección del backend. Se define en `.env.local` (desarrollo) o en las variables del despliegue:
 *   VITE_API_URL=https://agrodirecto-backend.onrender.com
 */
const desdeEntorno = import.meta.env.VITE_API_URL?.trim().replace(/\/+$/, "");

export const API_URL = desdeEntorno || (import.meta.env.DEV ? "http://localhost:8080" : "");
export const AVISO_CONFIGURACION_API = API_URL
  ? null
  : "La API de AgroDirecto no está configurada. Falta VITE_API_URL en el despliegue.";

/** WebSocket (STOMP): misma dirección con ws:// o wss://. */
export const WS_URL = API_URL ? `${API_URL.replace(/^http/, "ws")}/ws` : "";
