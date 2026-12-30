export type LineItems = Record<string, number>

export interface BalancoYear {
  ativoCirculante: LineItems
  totalAtivoCirculante: number
  ativoNaoCirculante: LineItems
  totalAtivoNaoCirculante: number
  totalAtivo: number
  passivoCirculante: LineItems
  totalPassivoCirculante: number
  passivoNaoCirculante: LineItems
  totalPassivoNaoCirculante: number
  patrimonioLiquido: LineItems
  totalPatrimonioLiquido: number
}

export interface DREYear {
  receitaLiquida: number
  custos: number
  lucroBruto: number
  despesasOperacionais: LineItems
  ajustesNaoCaixa: LineItems
  resultadoOperacional: number
  receitasFinanceiras: number
  despesasFinanceiras: number
  resultadoFinanceiro: number
  lucroAntesIR: number
  impostos: number
  lucroLiquido: number
}

export interface DFCYear {
  lucroLiquido: number
  depreciacaoAmortizacao: number
  ajustesNaoCaixa: LineItems
  caixaOperacional: number
  capex: number
  caixaInvestimento: number
  caixaFinanciamento: number
  variacaoCaixa: number
  caixaInicio: number
  caixaFim: number
}

export interface QualitativeInfo {
  visaoGeral: string
  controleSocietario: string
  contratosRelevantes: string
  estruturaDivida: string
  eventosSocietarios: string
  regimeTributario: string
  riscos: string
}

export interface ExtractedYear {
  anoFiscal: number
  auditado: boolean
  balanco: BalancoYear
  dre: DREYear
  dfc: DFCYear
}

export interface ExtractedDocument {
  empresaNome: string
  empresaCnpj: string | null
  anos: ExtractedYear[]
  qualitativo: QualitativeInfo
}

export interface MergedFinancialYear {
  fiscalYear: number
  auditado: boolean
  balanco: BalancoYear
  dre: DREYear
  dfc: DFCYear
  sourceDocId?: number
}

export interface YearIndicators {
  fiscalYear: number
  receitaLiquida: number
  crescimentoReceita: number | null
  lucroBruto: number
  margemBruta: number
  ebitReportado: number
  margemOperacional: number
  ajustesNaoCaixaTotal: number
  ebitAjustado: number
  margemOperacionalAjustada: number
  lucroLiquido: number
  margemLiquida: number
  totalAtivo: number
  totalAtivoCirculante: number
  totalPassivoCirculante: number
  totalPassivoNaoCirculante: number
  totalPatrimonioLiquido: number
  liquidezCorrente: number
  passivoOneroso: number
  endividamentoTotal: number
  endividamentoOneroso: number
  capex: number
  caixaOperacional: number
  fcffAproximado: number
  caixaFim: number
}

export interface Indicators {
  anos: YearIndicators[]
}
