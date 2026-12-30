import { notFound } from "next/navigation"
import { getLatestAnalysis } from "@/lib/getAnalysis"
import { idiomaAtual } from "@/lib/idioma"
import { AnalysisReport } from "@/components/AnalysisReport"

export default async function EmpresaPrintPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const companyId = Number(id)
  if (Number.isNaN(companyId)) notFound()

  const idioma = await idiomaAtual()
  const data = await getLatestAnalysis(companyId, idioma)
  if (!data) notFound()

  return (
    <div className="bg-white p-10">
      <AnalysisReport data={data} idioma={idioma} />
    </div>
  )
}
