import { Idiomas } from "@/components/Idiomas"
import { idiomaAtual } from "@/lib/idioma"
import { texto } from "@/lib/textos"
import { VERSAO } from "@/lib/versao"

export default async function SiteLayout({ children }: { children: React.ReactNode }) {
  const idioma = await idiomaAtual()
  return (
    <>
      <header className="border-b border-neutral-200 bg-white">
        <div className="max-w-6xl mx-auto px-6 py-4 flex flex-wrap items-center justify-between gap-3">
          <a href="/" className="font-semibold text-lg text-neutral-900">
            📊 {texto(idioma, "titulo")}
          </a>
          <div className="flex items-center gap-4">
            <Idiomas atual={idioma} />
            <a
              href="/empresas/nova"
              className="bg-primary-600 text-white text-sm font-semibold px-4 py-2 rounded-xl hover:bg-primary-700 transition-colors"
            >
              {texto(idioma, "novaAnalise")}
            </a>
          </div>
        </div>
      </header>
      <main className="max-w-6xl mx-auto px-6 py-8">{children}</main>
      <footer className="max-w-6xl mx-auto px-6 pb-6 text-right text-xs text-neutral-500">v{VERSAO}</footer>
    </>
  )
}
