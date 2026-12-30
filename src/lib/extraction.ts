import { gerarJson } from "./llm"
import { ErroApp } from "./textos"
import { selecionarPaginas } from "./pdfExtract"
import type { DREYear, ExtractedDocument } from "@/types/financial"

const lineItemsSchema = {
  type: "object" as const,
  additionalProperties: { type: "number" as const },
  description: "Mapa de rótulo da linha (como aparece no documento) para o valor. Use os nomes das linhas tal como aparecem no PDF.",
}

const balancoYearSchema = {
  type: "object",
  properties: {
    ativoCirculante: lineItemsSchema,
    totalAtivoCirculante: { type: "number" },
    ativoNaoCirculante: lineItemsSchema,
    totalAtivoNaoCirculante: { type: "number" },
    totalAtivo: { type: "number" },
    passivoCirculante: lineItemsSchema,
    totalPassivoCirculante: { type: "number" },
    passivoNaoCirculante: lineItemsSchema,
    totalPassivoNaoCirculante: { type: "number" },
    patrimonioLiquido: lineItemsSchema,
    totalPatrimonioLiquido: { type: "number" },
  },
  required: [
    "ativoCirculante", "totalAtivoCirculante", "ativoNaoCirculante", "totalAtivoNaoCirculante",
    "totalAtivo", "passivoCirculante", "totalPassivoCirculante", "passivoNaoCirculante",
    "totalPassivoNaoCirculante", "patrimonioLiquido", "totalPatrimonioLiquido",
  ],
}

const dreYearSchema = {
  type: "object",
  properties: {
    receitaLiquida: { type: "number" },
    custos: { type: "number", description: "Custo dos produtos/serviços, valor negativo ou positivo conforme reportado (negativo é o mais comum)." },
    lucroBruto: { type: "number" },
    despesasOperacionais: lineItemsSchema,
    ajustesNaoCaixa: {
      ...lineItemsSchema,
      description: "Itens não-caixa dentro do resultado operacional, como reversão/perda de impairment (ex: 'Ajuste de Recuperabilidade do Ativo Imobilizado'). Vazio se não houver.",
    },
    resultadoOperacional: { type: "number", description: "Lucro ou prejuízo operacional antes do resultado financeiro (EBIT reportado), como está no documento." },
    receitasFinanceiras: { type: "number" },
    despesasFinanceiras: { type: "number" },
    resultadoFinanceiro: { type: "number" },
    lucroAntesIR: { type: "number" },
    impostos: { type: "number" },
    lucroLiquido: { type: "number" },
  },
  required: [
    "receitaLiquida", "custos", "lucroBruto", "despesasOperacionais", "ajustesNaoCaixa",
    "resultadoOperacional", "receitasFinanceiras", "despesasFinanceiras", "resultadoFinanceiro",
    "lucroAntesIR", "impostos", "lucroLiquido",
  ],
}

const dfcYearSchema = {
  type: "object",
  properties: {
    lucroLiquido: { type: "number" },
    depreciacaoAmortizacao: { type: "number" },
    ajustesNaoCaixa: lineItemsSchema,
    caixaOperacional: { type: "number", description: "Caixa líquido gerado/aplicado nas atividades operacionais." },
    capex: { type: "number", description: "Valor positivo de adições ao imobilizado e intangível (investimento em ativo fixo)." },
    caixaInvestimento: { type: "number" },
    caixaFinanciamento: { type: "number" },
    variacaoCaixa: { type: "number" },
    caixaInicio: { type: "number" },
    caixaFim: { type: "number" },
  },
  required: [
    "lucroLiquido", "depreciacaoAmortizacao", "ajustesNaoCaixa", "caixaOperacional", "capex",
    "caixaInvestimento", "caixaFinanciamento", "variacaoCaixa", "caixaInicio", "caixaFim",
  ],
}

const qualitativoSchema = {
  type: "object",
  properties: {
    visaoGeral: { type: "string", description: "Descrição do negócio, histórico, setor de atuação." },
    controleSocietario: { type: "string", description: "Quem controla a empresa, estrutura acionária." },
    contratosRelevantes: { type: "string", description: "Contratos, marcas, parcerias operacionais relevantes." },
    estruturaDivida: { type: "string", description: "Detalhes de empréstimos, debêntures, garantias, prazos e taxas." },
    eventosSocietarios: { type: "string", description: "Fusões, incorporações, aumentos/reduções de capital, reestruturações." },
    regimeTributario: { type: "string", description: "Regime tributário e benefícios fiscais relevantes, se mencionados." },
    riscos: { type: "string", description: "Riscos e incertezas mencionados nas notas explicativas." },
  },
  required: ["visaoGeral", "controleSocietario", "contratosRelevantes", "estruturaDivida", "eventosSocietarios", "regimeTributario", "riscos"],
}

const extractionSchema = {
  type: "object",
  properties: {
    empresaNome: { type: "string" },
    empresaCnpj: { type: ["string", "null"] },
    unidade: { type: "string", enum: ["reais", "milhares", "milhoes"], description: "Unidade dos valores no documento." },
    anos: {
      type: "array",
      // Sem minItems, modelos menores às vezes devolvem a lista vazia mesmo com as tabelas no texto.
      minItems: 1,
      description: "Um item por ano fiscal presente no documento (normalmente o ano corrente auditado e o ano comparativo anterior).",
      items: {
        type: "object",
        properties: {
          anoFiscal: { type: "number" },
          auditado: { type: "boolean", description: "true se este é o exercício corrente/auditado deste documento; false se é apenas o comparativo do exercício anterior." },
          balanco: balancoYearSchema,
          dre: dreYearSchema,
          dfc: dfcYearSchema,
        },
        required: ["anoFiscal", "auditado", "balanco", "dre", "dfc"],
      },
    },
    qualitativo: qualitativoSchema,
  },
  required: ["empresaNome", "empresaCnpj", "unidade", "anos", "qualitativo"],
}

type RespostaExtracao = ExtractedDocument & { unidade: string }

// A conversão para R$ mil é feita no código: os modelos erram ao dividir, ou não convertem quando o
// documento não traz a unidade no cabeçalho.
const REGRAS_UNIDADE =
  "Transcreva os valores EXATAMENTE na unidade do documento, sem converter nem dividir nada, e " +
  "informe essa unidade em 'unidade', conforme o cabeçalho das demonstrações: '(Em milhares de " +
  "reais)' ou 'R$ mil' = milhares; '(Em milhões de reais)' = milhoes; '(Em reais)', valores com " +
  "centavos ou nenhum cabeçalho de unidade = reais. "

const REGRAS_GERAIS =
  "Não faça nenhum outro cálculo, apenas transcreva os valores das linhas para os " +
  "campos correspondentes. Se um valor não existir no documento, use 0. Extraia também um resumo " +
  "qualitativo objetivo (2-5 frases por campo) baseado nas notas explicativas, " +
  "citando valores com a unidade do documento (ex: 'R$ 240.000,00' se ele está em reais). Só retorne o array " +
  "'anos' vazio se o documento anexado genuinamente não for uma demonstração financeira."

export async function extractStructuredData(texto: string): Promise<ExtractedDocument> {
  if (texto.trim().length <= 200) {
    throw new ErroApp("erroSemTexto")
  }
  const resposta = await gerarJson<RespostaExtracao>({
    nome: "registrar_demonstracoes",
    schema: extractionSchema,
    sistema:
      "Você é um analista contábil. Extraia com precisão os valores do Balanço Patrimonial, " +
      "Demonstração do Resultado (DRE) e Demonstração dos Fluxos de Caixa (DFC) de uma demonstração " +
      "financeira brasileira (DCC), preservando o sinal como reportado: valores entre parênteses são " +
      "negativos. O texto foi extraído de um PDF: cada linha traz o rótulo e, em seguida, uma coluna por " +
      "exercício (e às vezes o número da nota explicativa e colunas separadas de Controladora e " +
      "Consolidado; nesse caso use sempre o Consolidado). Inclua em 'anos' todos os exercícios que têm " +
      "coluna no documento. O ponto é separador de milhar e a vírgula é decimal; no JSON escreva números " +
      "puros, sem separador de milhar (1.424.436,76 vira 1424436.76). " +
      REGRAS_UNIDADE +
      REGRAS_GERAIS,
    montarTexto: (maxChars) => `Texto do documento:\n\n${selecionarPaginas(texto, maxChars)}`,
  })
  return normalizar(resposta)
}

/** Converte os valores para R$ mil e descarta exercícios vazios. */
function normalizar({ unidade, ...extraido }: RespostaExtracao): ExtractedDocument {
  const fator = unidade === "reais" ? 1 / 1000 : unidade === "milhoes" ? 1000 : 1
  const converter = <T,>(valor: T): T => {
    if (typeof valor === "number") return (Math.round(valor * fator * 1e5) / 1e5) as T
    if (!valor || typeof valor !== "object") return valor
    return Object.fromEntries(
      Object.entries(valor)
        // Os totais já têm campo próprio; repetidos entre as linhas, contariam em dobro.
        .filter(([rotulo]) => !/^total\s/i.test(rotulo))
        .map(([rotulo, v]) => [rotulo, converter(v)])
    ) as T
  }

  return {
    ...extraido,
    anos: (extraido.anos ?? [])
      // Um exercício todo zerado significa que o documento não é uma demonstração financeira.
      .filter((ano) => ano.anoFiscal && (ano.balanco?.totalAtivo || ano.dre?.receitaLiquida || ano.dre?.lucroLiquido))
      .map((ano) => ({
        ...ano,
        balanco: converter(ano.balanco),
        dre: conferirDre(converter(ano.dre)),
        dfc: converter(ano.dfc),
      })),
  }
}

/** Corrige pelas próprias contas da DRE o que o modelo costuma omitir ou trocar de sinal. */
function conferirDre(dre: DREYear): DREYear {
  const financeiro = dre.resultadoFinanceiro || dre.receitasFinanceiras - Math.abs(dre.despesasFinanceiras)
  const esperado = dre.lucroAntesIR - financeiro
  const tolerancia = Math.max(1, Math.abs(esperado) * 0.01)
  const sinalTrocado =
    Math.abs(dre.resultadoOperacional - esperado) > tolerancia &&
    Math.abs(dre.resultadoOperacional + esperado) <= tolerancia
  return {
    ...dre,
    lucroBruto: dre.lucroBruto || Math.round((dre.receitaLiquida - Math.abs(dre.custos)) * 1e5) / 1e5,
    resultadoFinanceiro: Math.round(financeiro * 1e5) / 1e5,
    resultadoOperacional: sinalTrocado ? -dre.resultadoOperacional : dre.resultadoOperacional,
  }
}
