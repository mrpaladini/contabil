import { notFound } from "next/navigation"
import Link from "next/link"
import { getLatestAnalysis } from "@/lib/getAnalysis"
import { AnalysisReport } from "@/components/AnalysisReport"
import { ExcluirAnalise } from "@/components/ExcluirAnalise"
import { ChatAssistant } from "@/components/ChatAssistant"
import { TraduzirRelatorio } from "@/components/TraduzirRelatorio"
import { idiomaAtual } from "@/lib/idioma"
import { texto } from "@/lib/textos"

export default async function EmpresaPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const companyId = Number(id)
  if (Number.isNaN(companyId)) notFound()

  const idioma = await idiomaAtual()
  const data = await getLatestAnalysis(companyId, idioma)
  if (!data) notFound()

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <Link href="/" className="text-sm text-neutral-500 hover:text-neutral-700">
          {texto(idioma, "voltar")}
        </Link>
        <div className="flex items-center gap-3">
          <ExcluirAnalise
            companyId={companyId}
            nome={data.company.name}
            idioma={idioma}
            voltarParaLista
            className="border border-danger-100 bg-white text-danger-700 text-sm font-semibold px-4 py-2 rounded-xl hover:bg-danger-50 transition-colors"
          />
          <a
            href={`/empresas/${companyId}/pdf`}
            className="bg-neutral-900 text-white text-sm font-semibold px-4 py-2 rounded-xl hover:bg-neutral-700 transition-colors"
          >
            {texto(idioma, "baixarPdf")}
          </a>
        </div>
      </div>
      {!data.traduzido && <TraduzirRelatorio key={idioma} companyId={companyId} idioma={idioma} />}
      <AnalysisReport data={data} idioma={idioma} />
      <div className="mt-6">
        <ChatAssistant companyId={companyId} idioma={idioma} />
      </div>
    </div>
  )
}
