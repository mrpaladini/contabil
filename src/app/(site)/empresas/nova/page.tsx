import { NovaAnaliseForm } from "@/components/NovaAnaliseForm"
import { idiomaAtual } from "@/lib/idioma"
import { texto } from "@/lib/textos"

export default async function NovaAnalisePage() {
  const idioma = await idiomaAtual()
  return (
    <div className="max-w-2xl mx-auto">
      <h1 className="text-2xl font-bold text-neutral-900 mb-1">{texto(idioma, "novaAnalise")}</h1>
      <p className="text-neutral-500 text-sm mb-6">
        {texto(idioma, "novaAnaliseTexto")}
      </p>
      <NovaAnaliseForm idioma={idioma} />
    </div>
  )
}
