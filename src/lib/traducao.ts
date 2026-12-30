import { prisma } from "./db"
import { conversar, type LlmMessage } from "./llm"
import { ErroApp, type Idioma } from "./textos"
import type { NarrativeSections } from "./narrative"

type Textos = Omit<NarrativeSections, "veredito">

/**
 * Como o relatório fica no banco: o original, sempre em português, e as traduções já feitas. Pedir o
 * relatório direto em outro idioma misturava trechos em português e números no formato errado.
 */
export type RelatorioSalvo = NarrativeSections & {
  traducoes?: Partial<Record<Idioma, Textos>>
}

const SECOES = [
  "visaoGeral", "evolucaoDesempenho", "saudeFinanceira", "qualidadeLucro",
  "endividamentoLiquidez", "fluxoCaixaInvestimentos", "conclusao",
] as const
const NOMES: Record<Idioma, string> = { pt: "português", es: "espanhol", en: "inglês" }
const PARALELO = 3

/** Escolhe a versão no idioma pedido; se ainda não existe, devolve a original. */
export function relatorioNoIdioma(salvo: RelatorioSalvo, idioma: Idioma): { narrative: NarrativeSections; traduzido: boolean } {
  if (idioma === "pt") return { narrative: salvo, traduzido: true }
  const traducao = salvo.traducoes?.[idioma]
  return traducao ? { narrative: { ...traducao, veredito: salvo.veredito }, traduzido: true } : { narrative: salvo, traduzido: false }
}

const ESCALAS: [RegExp, Record<Idioma, string>][] = [
  [/^mil$/i, { pt: "mil", es: "mil", en: "thousand" }],
  [/^(mi|milh(ão|ões))$/i, { pt: "milhões", es: "millones", en: "million" }],
  [/^(bi|bilh(ão|ões))$/i, { pt: "bilhões", es: "mil millones", en: "billion" }],
]
// CNPJ e número de lei (6.404/76) não mudam de formato.
const CODIGO = String.raw`\d{2}\.\d{3}\.\d{3}\/\d{4}-\d{2}|\d{1,3}(?:\.\d{3})+\/\d{2,4}`
const VALOR = new RegExp(
  String.raw`(${CODIGO})|(-?R\$\s*)?((?:-\s*)?\d+(?:[.,]\d+)*)(?:\s+(mil|mi|milhão|milhões|bi|bilhão|bilhões)(?![\p{L}]))?`,
  "giu"
)

/**
 * Troca os valores por marcadores antes de traduzir: assim o modelo não tem como errar um número,
 * o separador decimal ou a unidade (R$ mil, R$ milhões). Quem converte é o código.
 */
export function protegerValores(original: string, para: Idioma) {
  const valores: string[] = []
  const marcado = original.replace(VALOR, (tudo, codigo, moeda, numero: string, escala?: string) => {
    if (!codigo && !moeda && !escala && !/[.,]/.test(numero)) return tudo // anos, datas, quantidades
    const unidade = escala && ESCALAS.find(([padrao]) => padrao.test(escala))?.[1][para]
    valores.push(
      codigo ??
        (moeda ? `${moeda.trim()} ` : "") +
          (para === "en" ? numero.replace(/[.,]/g, (c) => (c === "." ? "," : ".")) : numero) +
          (unidade ? ` ${unidade}` : "")
    )
    return `[[${valores.length}]]`
  })
  return { marcado, valores }
}

async function traduzirSecao(original: string, para: Idioma): Promise<string> {
  const { marcado, valores } = protegerValores(original, para)
  const mensagens: LlmMessage[] = [
    {
      role: "system",
      content:
        `Você traduz relatórios financeiros para ${NOMES[para]}. Traduza todo o texto da mensagem, com os termos ` +
        "contábeis usuais nesse idioma. Siglas brasileiras: AFAC é adiantamento para futuro aumento de capital, " +
        "PL é patrimônio líquido, DRE é demonstração do resultado, DFC é demonstração dos fluxos de caixa, IRPJ e " +
        "CSLL são tributos sobre o lucro; mantenha como está qualquer outra sigla que não conheça. Mantenha a formatação markdown, os nomes de empresas e pessoas e as datas. " +
        "Marcadores como [[1]] representam valores: mantenha cada um exatamente como está, na posição certa da " +
        "frase. Responda somente com a tradução, sem comentários.",
    },
    { role: "user", content: marcado },
  ]
  const contar = (t: string) => (t.match(/\[\[\d+\]\]/g) ?? []).sort().join()
  for (let tentativa = 1; tentativa <= 3; tentativa++) {
    // Às vezes o modelo devolve o marcador com espaços: [ [1] ].
    const traduzido = (await conversar(mensagens)).replace(/\[\s*\[\s*(\d+)\s*\]\s*\]/g, "[[$1]]")
    if (contar(traduzido) === contar(marcado)) {
      return traduzido.replace(/\[\[(\d+)\]\]/g, (_, n) => valores[Number(n) - 1])
    }
    console.error(`Tradução para ${para}: os marcadores não conferem (tentativa ${tentativa}).`)
    if (tentativa === 1) {
      mensagens.push(
        { role: "assistant", content: traduzido },
        { role: "user", content: `Faltaram ou sobraram marcadores. Refaça a tradução com cada um de [[1]] a [[${valores.length}]], nas mesmas quantidades do original.` }
      )
    }
  }
  throw new ErroApp("erroTraducao")
}

// Global porque cada rota é empacotada à parte: a tela e o PDF não devem traduzir ao mesmo tempo.
const emAndamento = ((globalThis as unknown as { traducoes?: Map<string, Promise<void>> }).traducoes ??= new Map())

/** Traduz o relatório mais recente da empresa, se preciso, e guarda o resultado. */
export async function garantirTraducao(companyId: number, idioma: Idioma): Promise<void> {
  const analise = await prisma.analysis.findFirst({ where: { companyId }, orderBy: { generatedAt: "desc" } })
  if (!analise) throw new ErroApp("erroAnalise")
  const salvo = JSON.parse(analise.sections) as RelatorioSalvo
  if (relatorioNoIdioma(salvo, idioma).traduzido) return

  const chave = `${analise.id}:${idioma}`
  let tarefa = emAndamento.get(chave)
  if (!tarefa) {
    tarefa = traduzirESalvar(analise.id, salvo, idioma).finally(() => emAndamento.delete(chave))
    emAndamento.set(chave, tarefa)
  }
  await tarefa
}

async function traduzirESalvar(analiseId: number, salvo: RelatorioSalvo, idioma: Idioma) {
  const textos = {} as Textos
  const fila = [...SECOES]
  const trabalhador = async () => {
    for (let secao = fila.shift(); secao; secao = fila.shift()) {
      textos[secao] = await traduzirSecao(salvo[secao], idioma)
    }
  }
  await Promise.all(Array.from({ length: PARALELO }, trabalhador))

  // Relê antes de gravar: a tradução para outro idioma pode ter terminado nesse meio-tempo.
  await prisma.$transaction(async (tx) => {
    const atual = JSON.parse((await tx.analysis.findUniqueOrThrow({ where: { id: analiseId } })).sections) as RelatorioSalvo
    const sections = JSON.stringify({ ...atual, traducoes: { ...atual.traducoes, [idioma]: textos } })
    await tx.analysis.update({ where: { id: analiseId }, data: { sections } })
  })
}
