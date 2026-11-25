import type { Metadata } from "next";
import { AuthProvider } from "@/contexts/AuthContext";

import "bootstrap/dist/css/bootstrap.min.css";
import "bootstrap-icons/font/bootstrap-icons.css";
import "./globals.css";

export const metadata: Metadata = {
  title: "PetAlerta | Cada pet merece voltar para casa",
  description:
    "Rede colaborativa de localização de animais perdidos e encontrados.",
  applicationName: "PetAlerta",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="pt-BR" data-scroll-behavior="smooth">
      <body>
        <AuthProvider>
          {children}
        </AuthProvider>
      </body>
    </html>
  );
}
