import type { Metadata } from "next"
import { idiomaAtual } from "@/lib/idioma"
import { LOCALE, texto } from "@/lib/textos"
import "./globals.css"

export async function generateMetadata(): Promise<Metadata> {
  const idioma = await idiomaAtual()
  return { title: texto(idioma, "titulo"), description: texto(idioma, "descricao") }
}

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang={LOCALE[await idiomaAtual()]}>
      <body className="min-h-screen antialiased bg-neutral-50 text-neutral-900">{children}</body>
    </html>
  )
}
