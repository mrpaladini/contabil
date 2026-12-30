import { gerarJson } from "./llm"
import { formatPercent, formatRatio } from "./format"
import { ErroApp, LOCALE, type Idioma } from "./textos"
import type { Indicators, QualitativeInfo } from "@/types/financial"

export interface NarrativeSections {
  visaoGeral: string
  evolucaoDesempenho: string
  saudeFinanceira: string
  qualidadeLucro: string
  endividamentoLiquidez: string
  fluxoCaixaInvestimentos: string
  conclusao: string
  veredito: "positivo" | "atencao" | "negativo"
}

const narrativeSchema = {
  type: "object",
  properties: {
    visaoGeral: { type: "string", description: "Visão geral e contexto operacional da empresa (markdown)." },
    evolucaoDesempenho: { type: "string", description: "Evolução de receita, custos e margens ao longo dos anos (markdown)." },
    saudeFinanceira: { type: "string", description: "Saúde financeira e evolução do patrimônio líquido (markdown)." },
    qualidadeLucro: { type: "string", description: "Qualidade do lucro e efeito de ajustes não-caixa como impairment (markdown)." },
    endividamentoLiquidez: { type: "string", description: "Estrutura de endividamento e liquidez (markdown)." },
    fluxoCaixaInvestimentos: { type: "string", description: "Gestão de fluxo de caixa e investimentos/capex (markdown)." },
    conclusao: { type: "string", description: "Conclusão, pontos fortes, fatores de risco e veredito final (markdown)." },
    veredito: { type: "string", enum: ["positivo", "atencao", "negativo"], description: "Classificação geral resumida da saúde financeira." },
  },
  required: [
    "visaoGeral", "evolucaoDesempenho", "saudeFinanceira", "qualidadeLucro",
    "endividamentoLiquidez", "fluxoCaixaInvestimentos", "conclusao", "veredito",
  ],
}

/** Completa "Responda ..." no pedido do assistente. */
export const INSTRUCAO_IDIOMA: Record<Idioma, string> = {
  pt: "em português do Brasil",
  es:
    "em ESPANHOL, inclusive traduzindo os termos e as informações que estiverem em português (os valores " +
    "citados nos textos usam ponto para milhares e vírgula para decimais: mantenha esse formato)",
  en:
    "em INGLÊS, inclusive traduzindo os termos e as informações que estiverem em português (os valores " +
    "citados nesses textos usam o formato brasileiro, em que R$ 1.234,56 deve ser escrito R$ 1,234.56, e " +
    "'mil' e 'milhões' são 'thousand' e 'million')",
}

const PERCENTUAIS = ["crescimentoReceita", "margemBruta", "margemOperacional", "margemOperacionalAjustada", "margemLiquida"]
const RAZOES = ["liquidezCorrente", "endividamentoTotal", "endividamentoOneroso"]

/** O modelo erra ao converter unidades, então recebe os valores prontos para citar. */
export function formatarIndicadores(indicators: Indicators, idioma: Idioma) {
  return indicators.anos.map((ano, i) =>
    Object.fromEntries(
      Object.entries(ano).map(([chave, valor]) => {
        if (chave === "fiscalYear") return [chave, valor]
        if (valor === null) return [chave, "não disponível"]
        if (chave === "crescimentoReceita" && !indicators.anos[i - 1]?.receitaLiquida) {
          return [chave, "não se aplica (sem receita no exercício anterior)"]
        }
        if (PERCENTUAIS.includes(chave)) {
          // Sem receita no exercício a divisão não existe, e o cálculo devolve 0.
          return [chave, ano.receitaLiquida ? formatPercent(valor, idioma) : "não se aplica (sem receita)"]
        }
        if (RAZOES.includes(chave)) return [chave, `${formatRatio(valor, idioma)}x`]
        return [chave, formatarDinheiro(valor, idioma)]
      })
    )
  )
}

const ESCALA = { pt: ["mil", "milhões"], es: ["mil", "millones"], en: ["thousand", "million"] }

export function formatarDinheiro(valorEmMil: number, idioma: Idioma): string {
  const emMilhoes = Math.abs(valorEmMil) >= 1000
  const texto = Math.abs(emMilhoes ? valorEmMil / 1000 : valorEmMil).toLocaleString(LOCALE[idioma], {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  })
  return `${valorEmMil < 0 ? "-" : ""}R$ ${texto} ${ESCALA[idioma][emMilhoes ? 1 : 0]}`
}

export async function generateNarrative(
  companyName: string,
  indicators: Indicators,
  qualitativo: QualitativeInfo[]
): Promise<NarrativeSections> {
  const sistema =
    "Você é um analista financeiro sênior escrevendo um relatório de análise de balanço para um " +
    "investidor. Use exclusivamente os números fornecidos em 'Indicadores calculados' — não invente " +
    "nem recalcule valores, apenas os contextualize e interprete. Use o contexto qualitativo apenas " +
    "para embasar a narrativa (histórico, controle societário, contratos, dívida, riscos). Escreva em " +
    "português do Brasil, tom técnico e direto, em markdown (use **negrito** e listas quando útil). " +
    "Os indicadores já vêm formatados com a unidade (" +
    "R$ mil, R$ milhões, % ou x): copie-os como estão, " +
    "inclusive em tabelas, sem converter nem trocar a unidade. Valores citados no contexto qualitativo " +
    "estão em reais, salvo quando o próprio texto indicar outra unidade. Mantenha cada seção objetiva (2 a 4 " +
    "parágrafos curtos ou uma lista) — é ESSENCIAL preencher as 8 propriedades pedidas (incluindo " +
    "'conclusao' e 'veredito' por último); nunca deixe de completar o relatório por falta de espaço."
  const pedido =
    `Empresa: ${companyName}\n\n` +
    `Indicadores calculados (por ano, JSON):\n${JSON.stringify(formatarIndicadores(indicators, "pt"), null, 2)}\n\n` +
    `Contexto qualitativo extraído das notas explicativas (um objeto por documento enviado):\n${JSON.stringify(qualitativo, null, 2)}\n\n` +
    "Escreva o relatório completo nas 7 seções solicitadas."

  const narrative = await gerarJson<Partial<NarrativeSections>>({
    nome: "registrar_analise",
    schema: narrativeSchema,
    sistema,
    montarTexto: (maxChars) => pedido.slice(0, maxChars),
  })
  const requiredKeys: (keyof NarrativeSections)[] = [
    "visaoGeral", "evolucaoDesempenho", "saudeFinanceira", "qualidadeLucro",
    "endividamentoLiquidez", "fluxoCaixaInvestimentos", "conclusao", "veredito",
  ]
  const missing = requiredKeys.filter((k) => !narrative[k])
  if (missing.length > 0) {
    throw new ErroApp("erroNarrativa", { campos: missing.join(", ") })
  }

  return narrative as NarrativeSections
}
