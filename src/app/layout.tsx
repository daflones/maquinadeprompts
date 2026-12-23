import type { Metadata, Viewport } from "next";
import "@fontsource-variable/geist";
import "@fontsource-variable/geist-mono";
import "@fontsource/instrument-serif/400.css";
import "@fontsource/instrument-serif/400-italic.css";
import "./globals.css";
import "./fx.css";
import { CursorFX } from "@/components/fx/CursorFX";
import { MetaPixel } from "@/components/MetaPixel";

const url = process.env.NEXT_PUBLIC_APP_URL ?? "https://maquinadeprompts.seekerai.com.br";

export const metadata: Metadata = {
  metadataBase: new URL(url),
  title: { default: "Máquina de Prompts — vídeos em motion design feitos com o Claude", template: "%s · Máquina de Prompts" },
  description: "200 roteiros de vídeo em JSON, prontos para colar no Claude: motion design em código, legendas palavra a palavra, narração com emoção no ElevenLabs, trilha e efeitos. Faça vídeos assim em segundos.",
  openGraph: { title: "Máquina de Prompts", description: "Cole um JSON no Claude. Receba um vídeo de motion design pronto.", url, siteName: "Máquina de Prompts", locale: "pt_BR", type: "website" },
};

export const viewport: Viewport = { themeColor: "#07070a", colorScheme: "dark" };

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="pt-BR">
      <body>{children}<CursorFX /><MetaPixel /></body>
    </html>
  );
}
