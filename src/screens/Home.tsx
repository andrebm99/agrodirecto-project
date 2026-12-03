"use client";

import type { EstadoApp } from "@/hooks/estadoApp";
import { InicioAdmin } from "@/screens/inicio/InicioAdmin";
import { InicioComprador } from "@/screens/inicio/InicioComprador";
import { InicioGestion } from "@/screens/inicio/InicioGestion";
import { InicioPublico } from "@/screens/inicio/InicioPublico";

/** El inicio depende de quién entra: cada rol ve lo que tiene pendiente y solo lo que puede hacer. */
export function Home(props: EstadoApp) {
  switch (props.sessionRole) {
    case "comprador":
      return <InicioComprador {...props} />;
    case "productor":
    case "agente":
      return <InicioGestion {...props} />;
    case "administrador":
      return <InicioAdmin {...props} />;
    default:
      return <InicioPublico {...props} />;
  }
}
