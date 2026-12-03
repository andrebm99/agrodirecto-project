import type { Metadata } from "next";
import "@fontsource-variable/bricolage-grotesque";
import "@fontsource-variable/atkinson-hyperlegible-next";
import "@/styles/globals.css";
// Extensiones por funcionalidad: se cargan después para extender el sistema base.
import "@/styles/sesion.css";
import "@/styles/catalogo.css";
import "@/styles/compra.css";
// Marca nueva (textil andino): cabecera, pie, inicio y navegación por rol. Va al final para prevalecer.
import "@/styles/marca.css";

export const metadata: Metadata = {
  metadataBase: new URL("https://agrodirecto-avance-1.proyects-test.workers.dev"),
  title: {
    default: "AgroDirecto",
    template: "%s | AgroDirecto",
  },
  description: "Del campo a tu negocio, sin tantos intermediarios.",
  icons: { icon: [{ url: "/favicon.svg", type: "image/svg+xml" }] },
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
    <html lang="es" suppressHydrationWarning>
      <body suppressHydrationWarning>{children}</body>
    </html>
  );
}
