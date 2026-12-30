import type { Indicators, LineItems, MergedFinancialYear, YearIndicators } from "@/types/financial"

const DEBT_KEYWORDS = ["empr", "financiamento", "debênture", "debenture", "arrendamento", "cri", "cra"]

function sumLineItems(items: LineItems): number {
  return Object.values(items).reduce((acc, v) => acc + v, 0)
}

function sumDebtLike(items: LineItems): number {
  return Object.entries(items)
    .filter(([label]) => DEBT_KEYWORDS.some((kw) => label.toLowerCase().includes(kw)))
    .reduce((acc, [, v]) => acc + v, 0)
}

function safeDiv(a: number, b: number): number {
  if (!b) return 0
  return a / b
}

export function computeIndicators(years: MergedFinancialYear[]): Indicators {
  const sorted = [...years].sort((a, b) => a.fiscalYear - b.fiscalYear)

  const anos: YearIndicators[] = sorted.map((year, idx) => {
    const { balanco, dre, dfc } = year
    const prev = idx > 0 ? sorted[idx - 1] : null

    const ajustesNaoCaixaTotal = sumLineItems(dre.ajustesNaoCaixa)
    const ebitAjustado = dre.resultadoOperacional - ajustesNaoCaixaTotal

    const passivoOneroso =
      sumDebtLike(balanco.passivoCirculante) + sumDebtLike(balanco.passivoNaoCirculante)

    const crescimentoReceita = prev
      ? safeDiv(dre.receitaLiquida - prev.dre.receitaLiquida, prev.dre.receitaLiquida)
      : null

    return {
      fiscalYear: year.fiscalYear,
      receitaLiquida: dre.receitaLiquida,
      crescimentoReceita,
      lucroBruto: dre.lucroBruto,
      margemBruta: safeDiv(dre.lucroBruto, dre.receitaLiquida),
      ebitReportado: dre.resultadoOperacional,
      margemOperacional: safeDiv(dre.resultadoOperacional, dre.receitaLiquida),
      ajustesNaoCaixaTotal,
      ebitAjustado,
      margemOperacionalAjustada: safeDiv(ebitAjustado, dre.receitaLiquida),
      lucroLiquido: dre.lucroLiquido,
      margemLiquida: safeDiv(dre.lucroLiquido, dre.receitaLiquida),
      totalAtivo: balanco.totalAtivo,
      totalAtivoCirculante: balanco.totalAtivoCirculante,
      totalPassivoCirculante: balanco.totalPassivoCirculante,
      totalPassivoNaoCirculante: balanco.totalPassivoNaoCirculante,
      totalPatrimonioLiquido: balanco.totalPatrimonioLiquido,
      liquidezCorrente: safeDiv(balanco.totalAtivoCirculante, balanco.totalPassivoCirculante),
      passivoOneroso,
      endividamentoTotal: safeDiv(
        balanco.totalPassivoCirculante + balanco.totalPassivoNaoCirculante,
        balanco.totalPatrimonioLiquido
      ),
      endividamentoOneroso: safeDiv(passivoOneroso, balanco.totalPatrimonioLiquido),
      // O modelo às vezes retorna o capex com o sinal impresso no DFC (negativo, entre
      // parênteses) em vez do valor absoluto pedido no prompt — normalizamos aqui para não
      // inflar o FCFF aproximado por engano.
      capex: Math.abs(dfc.capex),
      caixaOperacional: dfc.caixaOperacional,
      fcffAproximado: dfc.caixaOperacional - Math.abs(dfc.capex),
      caixaFim: dfc.caixaFim,
    }
  })

  return { anos }
}
