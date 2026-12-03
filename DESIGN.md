---
name: AgroDirecto
description: Del campo a tu negocio, sin tantos intermediarios.
direction: Textil andino
colors:
  forest: "#17462f"
  forest-deep: "#0e2f20"
  leaf: "#2c7a4b"
  mostaza: "#e3a21a"
  fucsia: "#b3195f"
  indigo: "#2d2a6e"
  ink: "#1b1830"
  lana: "#faf6ee"
  cream: "#f4eee1"
  cream-deep: "#e9dfca"
  line: "#dcd2bc"
  muted: "#5c5a6e"
  danger: "#b23a24"
typography:
  display:
    fontFamily: "Bricolage Grotesque Variable"
    use: "títulos, cifras, nombre de marca"
  body:
    fontFamily: "sistema (Segoe UI, Aptos, Arial)"
    fontSize: "16px"
    lineHeight: 1.55
  scale:
    label: "14px / 700"
    control: "16px"
    list: "15px"
    help: "14px"
    page-title: "clamp(1.7rem, 3vw, 2.3rem)"
    greeting: "clamp(1.6rem, 3vw, 2.1rem)"
---

# AgroDirecto: sistema de diseño

## Idea

Textil andino. Las franjas de color de un tejido son la estructura de la interfaz, no un adorno:
separan secciones, marcan el rol de quien usa la plataforma y rematan la página. El tono es de
mercado de productores: directo, cálido y legible en un celular con poca señal.

## Un color por rol

Cada rol tiene su franja en la cabecera, su banda de saludo y su barra móvil. Se define con
`data-rol` / `.rol-*`, que fijan `--acento` y `--sobre-acento`.

| Rol | Franja |
| --- | --- |
| Comprador | mostaza |
| Productor | verde |
| Agente de campo | fucsia |
| Administración | índigo |
| Visitante | las cuatro, en tira |

## Reglas

- Menú, accesos y botones solo muestran lo que el rol puede hacer (`src/config/menu.ts`, comprobado
  contra `accesoA` en `tests/unit/menu.test.ts`). Carrito y favoritos son solo del comprador.
- Cada rol tiene su inicio: público, comprador, productor/agente y administración. Todos siguen el
  mismo tablero: banda de saludo compacta, indicadores, lista de trabajo a la izquierda y columna
  lateral a la derecha.
- Sin tarjetas dentro de tarjetas, sin etiquetas sobre los títulos, sin texto con degradado.
- Formularios: etiquetas 14 px en negrita, campos y botones 16 px, alto mínimo 46 px. Los
  botones secundarios (`.btn-claro`) son blancos con borde crema.
- Un solo panel flotante abierto a la vez en la cabecera (cuenta o avisos). Los avisos con pedido
  llevan a la pantalla donde se resuelven.
- Fotos de productos y de la chacra, nunca de supermercado: contradicen "sin intermediarios".
- Movimiento mínimo y respeta `prefers-reduced-motion`.

## Archivos

- `src/styles/globals.css`: variables y estilos de base.
- `src/styles/marca.css`: marca, cabecera, pie, inicios, tablero y escala común de formularios.
  Se carga al final y manda sobre los demás.
- `src/screens/inicio/`: los cuatro inicios por rol.
