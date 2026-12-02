import { ApiError, api } from "./cliente";

const TIPOS = ["image/jpeg", "image/png", "image/webp"];
const LIMITE_BYTES = 5 * 1024 * 1024;
const TIPO_INVALIDO = "Elige una imagen JPEG, PNG o WebP.";
const TAMANO_INVALIDO = "La imagen debe pesar como máximo 5 MB.";
export const ACCEPT_IMAGEN = TIPOS.join(",");

export type PropositoImagen = "PRODUCTO" | "DISPUTA" | "DESCARGO";
type ArchivoSubido = { url: string; tipo: string; tamanoBytes: number };

export function validarImagen(archivo: Pick<File, "type" | "size">): string | null {
  if (!TIPOS.includes(archivo.type)) return TIPO_INVALIDO;
  if (archivo.size > LIMITE_BYTES) return TAMANO_INVALIDO;
  if (archivo.size <= 0) return "La imagen está vacía. Elige otro archivo.";
  return null;
}

export function mensajeArchivo(error: unknown): string {
  if (!(error instanceof ApiError)) return "No pudimos subir la imagen. Inténtalo de nuevo.";
  if (error.regla === "ARCHIVO_TIPO_INVALIDO") return TIPO_INVALIDO;
  if (error.regla === "ARCHIVO_DEMASIADO_GRANDE" || error.estado === 413) return TAMANO_INVALIDO;
  if ([404, 405, 501].includes(error.estado))
    return "La subida de imágenes aún no está disponible.";
  return error.message;
}

export const archivosApi = {
  subir: async (archivo: File, proposito: PropositoImagen, signal?: AbortSignal) => {
    const problema = validarImagen(archivo);
    if (problema) throw new ApiError(400, problema);
    const cuerpo = new FormData();
    cuerpo.append("archivo", archivo);
    cuerpo.append("proposito", proposito);
    return api.subir<ArchivoSubido>("/api/archivos", cuerpo, { signal });
  },
};
