import type { ExtractedDocument, MergedFinancialYear } from "@/types/financial"

export function mergeExtractedYears(
  docs: { docId: number; extracted: ExtractedDocument }[]
): MergedFinancialYear[] {
  const byYear = new Map<number, MergedFinancialYear>()

  for (const { docId, extracted } of docs) {
    for (const ano of extracted.anos) {
      const existing = byYear.get(ano.anoFiscal)
      if (!existing || (ano.auditado && !existing.auditado)) {
        byYear.set(ano.anoFiscal, {
          fiscalYear: ano.anoFiscal,
          auditado: ano.auditado,
          balanco: ano.balanco,
          dre: ano.dre,
          dfc: ano.dfc,
          sourceDocId: docId,
        })
      }
    }
  }

  return [...byYear.values()].sort((a, b) => a.fiscalYear - b.fiscalYear)
}
