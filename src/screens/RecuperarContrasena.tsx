"use client";

import { useId, useState, type FormEvent, type ReactNode } from "react";
import { EstadoError } from "@/components/EstadoError";
import type { EstadoApp } from "@/hooks/estadoApp";
import { ApiError, authApi } from "@/services/api";
import { erroresPorCampo } from "@/utils/sesion";

function Contenedor({ titulo, children }: { titulo: string; children: ReactNode }) {
  return (
    <main className="content-page">
      <div className="container narrow-container">
        <div className="page-title compact">
          <h1>{titulo}</h1>
        </div>
        <section className="surface-card form-card">
          {children}
          <a className="enlace-texto d-inline-block mt-3" href="#login">
            Volver a iniciar sesión
          </a>
        </section>
      </div>
    </main>
  );
}

function mensajeRecuperacion(error: unknown) {
  if (!(error instanceof ApiError)) return "No se pudo completar la solicitud. Inténtalo de nuevo.";
  if ([404, 405, 501].includes(error.estado))
    return "La recuperación por correo aún no está disponible.";
  return error.message;
}

export function PedirRecuperacion() {
  const [email, setEmail] = useState("");
  const [enviando, setEnviando] = useState(false);
  const [enviado, setEnviado] = useState(false);
  const [error, setError] = useState("");
  const [errorEmail, setErrorEmail] = useState("");
  const id = useId();
  const solicitar = async (evento: FormEvent<HTMLFormElement>) => {
    evento.preventDefault();
    if (enviando) return;
    setEnviando(true);
    setError("");
    setErrorEmail("");
    try {
      await authApi.olvideContrasena(email.trim());
      setEnviado(true);
    } catch (fallo) {
      setError(mensajeRecuperacion(fallo));
      if (fallo instanceof ApiError) setErrorEmail(erroresPorCampo(fallo.detalles).email ?? "");
    } finally {
      setEnviando(false);
    }
  };
  return (
    <Contenedor titulo="Recuperar contraseña">
      {!enviado ? (
        <form onSubmit={solicitar}>
          <div className="campo">
            <label htmlFor={`${id}-correo`}>Correo electrónico</label>
            <input
              id={`${id}-correo`}
              className="form-control"
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(evento) => setEmail(evento.target.value)}
              aria-invalid={Boolean(errorEmail)}
              aria-describedby={errorEmail ? `${id}-error` : undefined}
            />
            {errorEmail && (
              <span className="campo-error" id={`${id}-error`} role="alert">
                {errorEmail}
              </span>
            )}
          </div>
          {error && <EstadoError mensaje={error} />}
          <button type="submit" className="btn btn-brand" disabled={enviando}>
            {enviando ? "Enviando…" : "Enviar enlace"}
          </button>
        </form>
      ) : (
        <p className="aviso aviso-info" role="status">
          Si el correo existe, te enviamos un enlace.
        </p>
      )}
    </Contenedor>
  );
}

export function RestablecerContrasena({
  tokenRestablecer,
  navigate,
  setToast,
}: Pick<EstadoApp, "tokenRestablecer" | "navigate" | "setToast">) {
  const [contrasena, setContrasena] = useState("");
  const [confirmacion, setConfirmacion] = useState("");
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState("");
  const [errores, setErrores] = useState<Record<string, string>>({});
  const [tokenInvalido, setTokenInvalido] = useState<string | null>(null);
  const id = useId();
  const longitudValida = contrasena.length >= 8 && contrasena.length <= 72;
  const guardar = async (evento: FormEvent<HTMLFormElement>) => {
    evento.preventDefault();
    if (!tokenRestablecer || enviando) return;
    const validacion: Record<string, string> = {};
    if (!longitudValida) validacion.nuevaContrasena = "Usa entre 8 y 72 caracteres.";
    if (contrasena !== confirmacion) validacion.confirmacion = "Las contraseñas no coinciden.";
    setError("");
    setErrores(validacion);
    if (Object.keys(validacion).length) return;
    setEnviando(true);
    try {
      await authApi.restablecer(tokenRestablecer, contrasena);
      setToast("Contraseña actualizada. Ya puedes iniciar sesión.");
      navigate("login");
    } catch (fallo) {
      if (fallo instanceof ApiError && fallo.regla === "TOKEN_INVALIDO") {
        setTokenInvalido(tokenRestablecer);
      } else {
        if (fallo instanceof ApiError) setErrores(erroresPorCampo(fallo.detalles));
        setError(mensajeRecuperacion(fallo));
      }
    } finally {
      setEnviando(false);
    }
  };

  return (
    <Contenedor titulo="Restablecer contraseña">
      {!tokenRestablecer || tokenInvalido === tokenRestablecer ? (
        <>
          <EstadoError mensaje="El enlace no es válido, ya se usó o caducó." />
          <a className="btn btn-brand" href="#olvide">
            Pedir otro enlace
          </a>
        </>
      ) : (
        <form onSubmit={guardar}>
          <div className="campo">
            <label htmlFor={`${id}-nueva`}>Nueva contraseña</label>
            <input
              id={`${id}-nueva`}
              type="password"
              autoComplete="new-password"
              className="form-control"
              required
              minLength={8}
              maxLength={72}
              value={contrasena}
              onChange={(evento) => setContrasena(evento.target.value)}
              aria-invalid={Boolean(errores.nuevaContrasena)}
              aria-describedby={`${id}-longitud${errores.nuevaContrasena ? ` ${id}-clave` : ""}`}
            />
            <span id={`${id}-longitud`} className="campo-ayuda" role="status">
              {longitudValida ? "La longitud cumple el requisito." : "Usa entre 8 y 72 caracteres."}
            </span>
            {errores.nuevaContrasena && (
              <span id={`${id}-clave`} className="campo-error" role="alert">
                {errores.nuevaContrasena}
              </span>
            )}
          </div>
          <div className="campo">
            <label htmlFor={`${id}-repetida`}>Confirma la contraseña</label>
            <input
              id={`${id}-repetida`}
              type="password"
              autoComplete="new-password"
              className="form-control"
              required
              maxLength={72}
              value={confirmacion}
              onChange={(evento) => setConfirmacion(evento.target.value)}
              aria-invalid={Boolean(errores.confirmacion)}
              aria-describedby={errores.confirmacion ? `${id}-confirmacion` : undefined}
            />
            {errores.confirmacion && (
              <span id={`${id}-confirmacion`} className="campo-error" role="alert">
                {errores.confirmacion}
              </span>
            )}
          </div>
          {error && <EstadoError mensaje={error} />}
          <button type="submit" className="btn btn-brand" disabled={enviando}>
            {enviando ? "Guardando…" : "Guardar nueva contraseña"}
          </button>
        </form>
      )}
    </Contenedor>
  );
}
