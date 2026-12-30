import { prisma } from "./db"
import type { Indicators } from "@/types/financial"
import { formatarDinheiro, formatarIndicadores } from "./narrative"
import { relatorioNoIdioma, type RelatorioSalvo } from "./traducao"
import type { Idioma } from "./textos"

/** Números crus como 30.51461 (R$ mil) eram lidos pelo modelo como 30.514; com a unidade, não há dúvida. */
function comUnidade(json: string, idioma: Idioma): string {
  return JSON.stringify(JSON.parse(json), (_, v) => (typeof v === "number" ? formatarDinheiro(v, idioma) : v))
}

export async function buildCompanyContext(companyId: number, idioma: Idioma): Promise<string | null> {
  const company = await prisma.company.findUnique({ where: { id: companyId } })
  if (!company) return null

  const analysis = await prisma.analysis.findFirst({
    where: { companyId },
    orderBy: { generatedAt: "desc" },
  })
  const years = await prisma.financialYear.findMany({
    where: { companyId },
    orderBy: { fiscalYear: "asc" },
  })

  const parts: string[] = []
  parts.push(`Empresa: ${company.name}${company.cnpj ? ` (CNPJ ${company.cnpj})` : ""}`)

  if (analysis) {
    const indicators = JSON.parse(analysis.indicators) as Indicators
    const { narrative } = relatorioNoIdioma(JSON.parse(analysis.sections) as RelatorioSalvo, idioma)

    parts.push("\n## Indicadores calculados por ano")
    parts.push(JSON.stringify(formatarIndicadores(indicators, idioma), null, 2))

    parts.push("\n## Relatório de análise (texto já gerado sobre esta empresa)")
    parts.push(`### Visão Geral\n${narrative.visaoGeral}`)
    parts.push(`### Evolução do Desempenho\n${narrative.evolucaoDesempenho}`)
    parts.push(`### Saúde Financeira\n${narrative.saudeFinanceira}`)
    parts.push(`### Qualidade do Lucro\n${narrative.qualidadeLucro}`)
    parts.push(`### Endividamento e Liquidez\n${narrative.endividamentoLiquidez}`)
    parts.push(`### Fluxo de Caixa e Investimentos\n${narrative.fluxoCaixaInvestimentos}`)
    parts.push(`### Conclusão\n${narrative.conclusao}`)
    parts.push(`### Veredito geral: ${narrative.veredito}`)
  }

  parts.push("\n## Dados brutos das demonstrações financeiras por exercício")
  for (const year of years) {
    parts.push(`\n### Exercício ${year.fiscalYear} (${year.auditado ? "auditado" : "comparativo"})`)
    parts.push(`Balanço Patrimonial: ${comUnidade(year.balanco, idioma)}`)
    parts.push(`DRE: ${comUnidade(year.dre, idioma)}`)
    parts.push(`DFC: ${comUnidade(year.dfc, idioma)}`)
    const qualitativo = JSON.parse(year.qualitativo || "{}")
    if (Object.keys(qualitativo).length > 0) {
      parts.push(`Contexto qualitativo (notas explicativas): ${JSON.stringify(qualitativo)}`)
    }
  }

  return parts.join("\n")
}
