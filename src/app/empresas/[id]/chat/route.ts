import { NextRequest, NextResponse } from "next/server"
import { buildCompanyContext } from "@/lib/chatContext"
import { INSTRUCAO_IDIOMA } from "@/lib/narrative"
import { lerIdioma, mensagemErro, texto } from "@/lib/textos"
import { conversar, type LlmMessage } from "@/lib/llm"

const MAX_HISTORY = 10

export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const idioma = lerIdioma(request.cookies.get("idioma")?.value)
  const { id } = await params
  const companyId = Number(id)
  if (Number.isNaN(companyId)) {
    return NextResponse.json({ error: texto(idioma, "erroId") }, { status: 400 })
  }

  const body = await request.json().catch(() => null)
  const question = typeof body?.question === "string" ? body.question.trim() : ""
  const history = Array.isArray(body?.history) ? (body.history as LlmMessage[]) : []

  if (!question) {
    return NextResponse.json({ error: texto(idioma, "erroPergunta") }, { status: 400 })
  }

  const context = await buildCompanyContext(companyId, idioma)
  if (!context) {
    return NextResponse.json({ error: texto(idioma, "erroEmpresa") }, { status: 404 })
  }

  const systemPrompt =
    "Você é um assistente financeiro que responde perguntas sobre a análise de balanço de UMA " +
    "empresa específica. Use exclusivamente os dados fornecidos abaixo (indicadores calculados, " +
    "relatório de análise e demonstrações financeiras brutas). Se a pergunta não puder ser respondida " +
    "com esses dados, diga claramente que a informação não está disponível na análise, em vez de " +
    "inventar. Responda " +
    `${INSTRUCAO_IDIOMA[idioma]}, ` +
    "de forma direta e objetiva, citando números quando " +
    "relevante. Use listas em vez de tabelas. Os valores já vêm com a unidade (milhares ou milhões de reais): copie-os como " +
    "estão, sem converter.\n\n" +
    context

  const messages: LlmMessage[] = [
    { role: "system", content: systemPrompt },
    ...history.slice(-MAX_HISTORY),
    { role: "user", content: question },
  ]

  try {
    const answer = await conversar(messages)
    return NextResponse.json({ answer })
  } catch (err) {
    return NextResponse.json({ error: mensagemErro(err, idioma) }, { status: 502 })
  }
}
