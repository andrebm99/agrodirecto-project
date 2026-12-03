import type { Metadata } from "next";
import "@/styles/globals.css";
// Extensiones por funcionalidad: se cargan después para extender el sistema base.
import "@/styles/sesion.css";
import "@/styles/catalogo.css";
import "@/styles/compra.css";

export const metadata: Metadata = {
  metadataBase: new URL("https://agrodirecto-avance-1.agrodirecto-fullstack.workers.dev"),
  title: {
    default: "AgroDirecto",
    template: "%s | AgroDirecto",
  },
  description: "Del campo a tu negocio, sin tantos intermediarios.",
  openGraph: {
    title: "AgroDirecto",
    description: "Del campo a tu negocio, sin tantos intermediarios.",
    images: [{ url: "/og.png", width: 1200, height: 630, alt: "AgroDirecto" }],
    locale: "es_PE",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "AgroDirecto",
    description: "Del campo a tu negocio, sin tantos intermediarios.",
    images: ["/og.png"],
  },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="es">
      <body>{children}</body>
    </html>
  );
}
