import { API_URL, AVISO_CONFIGURACION_API } from "@/config/api";
import type { ErrorApi } from "@/types/api";
import { borrarToken, EVENTO_SESION_EXPIRADA, leerToken } from "./sesion";

/**
 * Error que devuelve el backend. `regla` indica la regla de negocio incumplida (por ejemplo "RN-01"),
 * para que la interfaz pueda explicar al usuario qué pasó.
 */
export class ApiError extends Error {
  readonly estado: number;
  readonly regla: string | null;
  readonly detalles: string[];

  constructor(
    estado: number,
    mensaje: string,
    regla: string | null = null,
    detalles: string[] = [],
  ) {
    super(mensaje);
    this.name = "ApiError";
    this.estado = estado;
    this.regla = regla;
    this.detalles = detalles;
  }
}

type Metodo = "GET" | "POST" | "PUT" | "PATCH" | "DELETE";

export interface OpcionesPeticion {
  /** Token distinto al guardado (por ejemplo, justo después de iniciar sesión). */
  token?: string | null;
  /** Para peticiones públicas que no deben enviar el token. */
  sinToken?: boolean;
  signal?: AbortSignal;
}

const AVISO_TRAS_MS = 4_000;
const LIMITE_PETICION_MS = 70_000;
const REINTENTO_TRAS_MS = 650;
const observadores = new Set<() => void>();
let peticionesLentas = 0;

export const hayPeticionesLentas = () => peticionesLentas > 0;

export function observarPeticionesLentas(observador: () => void) {
  observadores.add(observador);
  return () => {
    observadores.delete(observador);
  };
}

function medirEspera() {
  if (typeof window === "undefined") return () => {};
  let lenta = false;
  const aviso = setTimeout(() => {
    lenta = true;
    peticionesLentas += 1;
    if (peticionesLentas === 1) observadores.forEach((avisar) => avisar());
  }, AVISO_TRAS_MS);
  return () => {
    clearTimeout(aviso);
    if (!lenta) return;
    peticionesLentas -= 1;
    if (peticionesLentas === 0) observadores.forEach((avisar) => avisar());
  };
}

function servicioNoDisponible(estado: number) {
  return new ApiError(
    estado,
    "El servicio de AgroDirecto todavía no está disponible. Inténtalo de nuevo en unos segundos.",
    "SERVICIO_NO_DISPONIBLE",
  );
}

function esperarReintento(signal: AbortSignal) {
  return new Promise<void>((resolver, rechazar) => {
    const cancelar = () => {
      clearTimeout(espera);
      rechazar(signal.reason);
    };
    const espera = setTimeout(() => {
      signal.removeEventListener("abort", cancelar);
      resolver();
    }, REINTENTO_TRAS_MS);
    signal.addEventListener("abort", cancelar, { once: true });
  });
}

async function enviar<T>(ruta: string, init: RequestInit, token: string | null): Promise<T> {
  let respuesta: Response;
  let texto: string;
  try {
    respuesta = await fetch(`${API_URL}${ruta}`, init);
    if (respuesta.status === 204) return undefined as T;
    texto = await respuesta.text();
  } catch (error) {
    if (init.signal?.aborted || (error instanceof Error && error.name === "AbortError"))
      throw error;
    throw new ApiError(
      0,
      "No pudimos conectar con AgroDirecto. Revisa tu conexión e inténtalo de nuevo.",
    );
  }

  let datos: unknown;
  try {
    datos = texto.trim() ? JSON.parse(texto) : undefined;
  } catch {
    throw servicioNoDisponible(respuesta.status);
  }

  if (!respuesta.ok) {
    const error = (datos ?? {}) as Partial<ErrorApi>;
    if (respuesta.status === 401 && token) {
      borrarToken();
      if (typeof window !== "undefined") {
        window.dispatchEvent(new CustomEvent(EVENTO_SESION_EXPIRADA, { detail: error.mensaje }));
      }
    }
    if (!error.mensaje && (respuesta.status === 502 || respuesta.status === 503)) {
      throw servicioNoDisponible(respuesta.status);
    }
    throw new ApiError(
      respuesta.status,
      error.mensaje ?? "No pudimos completar la solicitud. Inténtalo de nuevo.",
      error.regla ?? null,
      error.detalles ?? [],
    );
  }
  return datos as T;
}

export async function peticion<T>(
  metodo: Metodo,
  ruta: string,
  cuerpo?: unknown,
  opciones: OpcionesPeticion = {},
): Promise<T> {
  if (AVISO_CONFIGURACION_API) {
    throw new ApiError(0, AVISO_CONFIGURACION_API, "API_SIN_CONFIGURAR");
  }
  opciones.signal?.throwIfAborted();
  // es-PE: el backend devuelve los mensajes de validación en español.
  const cabeceras: Record<string, string> = {
    Accept: "application/json",
    "Accept-Language": "es-PE",
  };
  const multipart = typeof FormData !== "undefined" && cuerpo instanceof FormData;
  if (cuerpo !== undefined && !multipart) cabeceras["Content-Type"] = "application/json";
  const token = opciones.sinToken ? null : (opciones.token ?? leerToken());
  if (token) cabeceras.Authorization = `Bearer ${token}`;

  const body = multipart ? cuerpo : cuerpo === undefined ? undefined : JSON.stringify(cuerpo);
  const limite = new AbortController();
  const signal = opciones.signal
    ? AbortSignal.any([opciones.signal, limite.signal])
    : limite.signal;
  const temporizador = setTimeout(() => limite.abort(), LIMITE_PETICION_MS);
  const terminarEspera = medirEspera();
  const init: RequestInit = {
    method: metodo,
    headers: cabeceras,
    body,
    signal,
  };
  try {
    try {
      return await enviar<T>(ruta, init, token);
    } catch (error) {
      signal.throwIfAborted();
      if (
        metodo !== "GET" ||
        !(error instanceof ApiError) ||
        ![0, 502, 503].includes(error.estado)
      ) {
        throw error;
      }
      await esperarReintento(signal);
      return await enviar<T>(ruta, init, token);
    }
  } catch (error) {
    if (limite.signal.aborted && !opciones.signal?.aborted) throw servicioNoDisponible(0);
    throw error;
  } finally {
    clearTimeout(temporizador);
    terminarEspera();
  }
}

export const api = {
  get: <T>(ruta: string, opciones?: OpcionesPeticion) =>
    peticion<T>("GET", ruta, undefined, opciones),
  post: <T>(ruta: string, cuerpo?: unknown, opciones?: OpcionesPeticion) =>
    peticion<T>("POST", ruta, cuerpo ?? {}, opciones),
  subir: <T>(ruta: string, cuerpo: FormData, opciones?: OpcionesPeticion) =>
    peticion<T>("POST", ruta, cuerpo, opciones),
  put: <T>(ruta: string, cuerpo: unknown, opciones?: OpcionesPeticion) =>
    peticion<T>("PUT", ruta, cuerpo, opciones),
  patch: <T>(ruta: string, cuerpo: unknown, opciones?: OpcionesPeticion) =>
    peticion<T>("PATCH", ruta, cuerpo, opciones),
  delete: <T>(ruta: string, opciones?: OpcionesPeticion) =>
    peticion<T>("DELETE", ruta, undefined, opciones),
};

/** Construye la cadena de consulta ignorando los filtros vacíos. */
export function consulta(
  parametros: Record<string, string | number | boolean | null | undefined>,
): string {
  const pares = Object.entries(parametros).filter(
    ([, valor]) => valor !== undefined && valor !== null && valor !== "",
  );
  if (!pares.length) return "";
  return `?${new URLSearchParams(pares.map(([clave, valor]) => [clave, String(valor)])).toString()}`;
}
