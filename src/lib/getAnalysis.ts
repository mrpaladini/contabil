import { prisma } from "./db"
import type { Indicators } from "@/types/financial"
import type { NarrativeSections } from "./narrative"
import { relatorioNoIdioma, type RelatorioSalvo } from "./traducao"
import type { Idioma } from "./textos"

export interface CompanyAnalysisData {
  company: { id: number; name: string; cnpj: string | null }
  indicators: Indicators
  narrative: NarrativeSections
  /** false quando o relatório ainda não existe no idioma pedido e veio no original. */
  traduzido: boolean
  generatedAt: Date
  modelUsed: string
}

export async function getLatestAnalysis(companyId: number, idioma: Idioma): Promise<CompanyAnalysisData | null> {
  const company = await prisma.company.findUnique({ where: { id: companyId } })
  if (!company) return null

  const analysis = await prisma.analysis.findFirst({
    where: { companyId },
    orderBy: { generatedAt: "desc" },
  })
  if (!analysis) return null

  return {
    company: { id: company.id, name: company.name, cnpj: company.cnpj },
    indicators: JSON.parse(analysis.indicators) as Indicators,
    ...relatorioNoIdioma(JSON.parse(analysis.sections) as RelatorioSalvo, idioma),
    generatedAt: analysis.generatedAt,
    modelUsed: analysis.modelUsed,
  }
}
