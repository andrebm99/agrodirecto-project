"use client";

import Image from "next/image";
import { useEffect, useRef, useState, type ChangeEvent } from "react";
import { EstadoError } from "@/components/EstadoError";
import {
  ACCEPT_IMAGEN,
  archivosApi,
  mensajeArchivo,
  validarImagen,
  type PropositoImagen,
} from "@/services/api/archivos";

interface Props {
  etiqueta: string;
  proposito: PropositoImagen;
  url: string | null;
  onCambiar: (url: string | null) => void;
  onSubiendo: (subiendo: boolean) => void;
  requerido?: boolean;
  deshabilitado?: boolean;
}

export function SelectorImagen({
  etiqueta,
  proposito,
  url,
  onCambiar,
  onSubiendo,
  requerido,
  deshabilitado,
}: Props) {
  const [vistaPrevia, setVistaPrevia] = useState<string | null>(null);
  const [subiendo, setSubiendo] = useState(false);
  const [error, setError] = useState("");
  const [archivoFallido, setArchivoFallido] = useState<File | null>(null);
  const solicitud = useRef<AbortController | null>(null);

  useEffect(
    () => () => {
      solicitud.current?.abort();
      onSubiendo(false);
    },
    [onSubiendo],
  );
  useEffect(
    () => () => {
      if (vistaPrevia) URL.revokeObjectURL(vistaPrevia);
    },
    [vistaPrevia],
  );

  const subir = async (archivo: File) => {
    setArchivoFallido(null);
    const problema = validarImagen(archivo);
    if (problema) {
      setError(problema);
      return;
    }
    const control = new AbortController();
    solicitud.current?.abort();
    solicitud.current = control;
    setError("");
    setVistaPrevia(URL.createObjectURL(archivo));
    setSubiendo(true);
    onSubiendo(true);
    try {
      const respuesta = await archivosApi.subir(archivo, proposito, control.signal);
      if (!control.signal.aborted) onCambiar(respuesta.url);
    } catch (fallo) {
      if (!control.signal.aborted) {
        setError(mensajeArchivo(fallo));
        setArchivoFallido(archivo);
      }
    } finally {
      if (solicitud.current === control && !control.signal.aborted) {
        solicitud.current = null;
        setVistaPrevia(null);
        setSubiendo(false);
        onSubiendo(false);
      }
    }
  };

  const elegir = (evento: ChangeEvent<HTMLInputElement>) => {
    const archivo = evento.currentTarget.files?.[0];
    evento.currentTarget.value = "";
    if (archivo) void subir(archivo);
  };

  const quitar = () => {
    solicitud.current?.abort();
    solicitud.current = null;
    setVistaPrevia(null);
    setSubiendo(false);
    onSubiendo(false);
    setArchivoFallido(null);
    setError("");
    if (!subiendo) onCambiar(null);
  };

  const imagen = vistaPrevia ?? url;
  return (
    <fieldset className="campo">
      <legend className="fs-6">
        {etiqueta} {requerido && <span className="opcional">(obligatoria)</span>}
      </legend>
      {imagen && (
        <Image
          src={imagen}
          alt="Vista previa de la imagen"
          width={180}
          height={120}
          unoptimized
          className="rounded object-fit-cover mb-2"
        />
      )}
      <label className="campo">
        Elegir archivo
        <input
          type="file"
          accept={ACCEPT_IMAGEN}
          className="form-control"
          onChange={elegir}
          disabled={subiendo || deshabilitado}
        />
      </label>
      <label className="campo d-md-none">
        Tomar foto
        <input
          type="file"
          accept={ACCEPT_IMAGEN}
          capture="environment"
          className="form-control"
          onChange={elegir}
          disabled={subiendo || deshabilitado}
        />
      </label>
      <span className="campo-ayuda">JPEG, PNG o WebP. Hasta 5 MB.</span>
      {subiendo && <p role="status">Subiendo…</p>}
      {error && (
        <EstadoError
          mensaje={error}
          reintentar={archivoFallido && !deshabilitado ? () => subir(archivoFallido) : undefined}
        />
      )}
      {imagen && (
        <button
          className="btn btn-claro align-self-start"
          type="button"
          disabled={deshabilitado}
          onClick={quitar}
        >
          {subiendo ? "Cancelar subida" : "Quitar imagen"}
        </button>
      )}
    </fieldset>
  );
}
