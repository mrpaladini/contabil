/**
 * Cliente da LLM: um modelo NVIDIA NIM no HPE Private Cloud AI, por API compatível com OpenAI.
 * É o único modelo usado pela aplicação (extração, relatório e assistente).
 *
 *   LLM_BASE_URL        URL do endpoint, com ou sem /v1
 *   LLM_API_KEY         token do endpoint
 *   LLM_MODEL           nome do modelo; vazio = primeiro de GET /v1/models
 *   LLM_THINKING        "true"/"false" envia enable_thinking (Qwen e similares); vazio = não envia
 *   LLM_REASONING_EFFORT  valor de reasoning_effort ("none" desliga o raciocínio no Ollama); vazio = não envia
 *   LLM_TIMEOUT_S       segundos de espera por chamada
 *   LLM_CONTEXT_TOKENS  janela de contexto; vazio = usa a informada pelo endpoint, ou 32768
 *   LLM_MAX_TOKENS      limite de tokens da resposta
 */
import { ErroApp, type Chave } from "./textos"

export interface LlmMessage {
  role: "system" | "user" | "assistant"
  content: string
}

/** A mensagem é exibida ao usuário: nunca inclua o token nela. */
export class LlmError extends ErroApp {}
class LlmHttpError extends LlmError {
  constructor(dica: Chave, readonly status: number, readonly contextoExcedido: boolean) {
    super("llmHttp", { status, dica })
  }
}

const env = (nome: string) => (process.env[nome] ?? "").trim()
const numero = (nome: string, padrao: number) => {
  const n = Number(env(nome))
  return Number.isFinite(n) && n > 0 ? n : padrao
}

function baseUrl(): string {
  let url = env("LLM_BASE_URL").replace(/\/+$/, "").replace(/\/chat\/completions$/, "")
  if (url && !url.endsWith("/v1")) url += "/v1"
  return url
}

const DICAS: Record<number, Chave> = {
  401: "dica401",
  403: "dica403",
  404: "dica404",
  429: "dica429",
}

async function requisitar<T>(
  caminho: string,
  corpo: unknown,
  ler: (res: Response) => Promise<T>
): Promise<T> {
  const url = baseUrl()
  if (!url) {
    throw new LlmError("llmSemUrl")
  }
  const headers: Record<string, string> = { "Content-Type": "application/json" }
  if (env("LLM_API_KEY")) headers.Authorization = `Bearer ${env("LLM_API_KEY")}`

  const timeoutS = numero("LLM_TIMEOUT_S", 900)
  try {
    const res = await fetch(url + caminho, {
      method: corpo === undefined ? "GET" : "POST",
      headers,
      body: corpo === undefined ? undefined : JSON.stringify(corpo),
      signal: AbortSignal.timeout(timeoutS * 1000),
    })
    if (!res.ok) {
      // O corpo do erro ajuda no diagnóstico, mas só vai para o log.
      const detalhe = (await res.text()).slice(0, 1000)
      console.error(`LLM respondeu HTTP ${res.status} em ${caminho}: ${detalhe}`)
      const contexto =
        [400, 413, 422].includes(res.status) &&
        /context (length|window|size)|maximum context|too long|too many tokens|exceeds? .*(context|tokens)/i.test(detalhe)
      const dica = contexto ? "dicaContexto" : DICAS[res.status] ?? "dicaLog"
      throw new LlmHttpError(dica, res.status, contexto)
    }
    return await ler(res)
  } catch (err) {
    if (err instanceof LlmError) throw err
    if (err instanceof Error && err.name === "TimeoutError") {
      throw new LlmError("llmDemorou", { segundos: timeoutS })
    }
    const causa = err instanceof Error ? (err.cause instanceof Error ? err.cause.message : err.message) : String(err)
    console.error(`Falha ao chamar a LLM em ${caminho}:`, err)
    throw new LlmError("llmInacessivel", { url, causa })
  }
}

let modeloDetectado: { url: string; id: string; contexto?: number } | null = null

async function descobrirModelo() {
  const configurado = env("LLM_MODEL")
  const url = baseUrl()
  if (modeloDetectado && modeloDetectado.url === url && (!configurado || modeloDetectado.id === configurado)) {
    return modeloDetectado
  }
  try {
    const dados = await requisitar("/models", undefined, (r) => r.json())
    const itens: { id: string; max_model_len?: number }[] = Array.isArray(dados?.data) ? dados.data : []
    const item = configurado ? itens.find((m) => m.id === configurado) : itens[0]
    if (!item && !configurado) throw new LlmError("llmSemModelo")
    modeloDetectado = { url, id: configurado || item!.id, contexto: item?.max_model_len }
    return modeloDetectado
  } catch (err) {
    // Com o modelo informado, /models é opcional: alguns endpoints não o expõem.
    if (configurado) return { url, id: configurado, contexto: undefined }
    throw err
  }
}

export async function modeloLlm(): Promise<string> {
  return (await descobrirModelo()).id
}

/** Tokens de resposta e caracteres de entrada que cabem na janela do modelo. */
async function limites() {
  const contexto = numero("LLM_CONTEXT_TOKENS", (await descobrirModelo()).contexto || 32768)
  const resposta = Math.min(numero("LLM_MAX_TOKENS", 16000), Math.floor(contexto / 3))
  // Tabelas com números rendem poucos caracteres por token: 2,5 é uma estimativa conservadora.
  return { resposta, entradaChars: Math.floor((contexto - resposta) * 2.5) }
}

interface Resposta {
  texto: string
  motivo: string | null
}

async function lerResposta(res: Response): Promise<Resposta> {
  let texto = ""
  let motivo: string | null = null

  if ((res.headers.get("content-type") ?? "").includes("application/json")) {
    const dados = await res.json()
    texto = dados?.choices?.[0]?.message?.content ?? ""
    motivo = dados?.choices?.[0]?.finish_reason ?? null
  } else {
    const decoder = new TextDecoder()
    let buffer = ""
    const processar = (linha: string) => {
      if (!linha.startsWith("data:")) return
      const conteudo = linha.slice(5).trim()
      if (!conteudo || conteudo === "[DONE]") return
      const evento = JSON.parse(conteudo)
      if (evento.error) {
        console.error("Erro da LLM durante a resposta:", JSON.stringify(evento.error).slice(0, 1000))
        throw new LlmError("llmInterrompida")
      }
      texto += evento.choices?.[0]?.delta?.content ?? ""
      motivo = evento.choices?.[0]?.finish_reason ?? motivo
    }
    for await (const parte of res.body as unknown as AsyncIterable<Uint8Array>) {
      buffer += decoder.decode(parte, { stream: true })
      const linhas = buffer.split(/\r?\n/)
      buffer = linhas.pop() ?? ""
      linhas.forEach(processar)
    }
    processar(buffer)
  }

  // Modelos de raciocínio podem devolver <think>...</think> antes da resposta.
  return { texto: (texto.split("</think>").pop() ?? "").trim(), motivo }
}

async function completar(mensagens: LlmMessage[], extra: Record<string, unknown> = {}): Promise<Resposta> {
  const thinking = env("LLM_THINKING").toLowerCase()
  const corpo = {
    model: await modeloLlm(),
    messages: mensagens,
    temperature: 0,
    max_tokens: (await limites()).resposta,
    // Em streaming a conexão não fica ociosa enquanto o modelo gera textos longos.
    stream: true,
    ...(thinking === "true" || thinking === "false"
      ? { chat_template_kwargs: { enable_thinking: thinking === "true" } }
      : {}),
    ...(env("LLM_REASONING_EFFORT") ? { reasoning_effort: env("LLM_REASONING_EFFORT") } : {}),
    ...extra,
  }
  return requisitar("/chat/completions", corpo, lerResposta)
}

export async function conversar(mensagens: LlmMessage[]): Promise<string> {
  const { entradaChars } = await limites()
  const outros = mensagens.slice(1).reduce((n, m) => n + m.content.length, 0)
  const [sistema, ...resto] = mensagens
  const { texto } = await completar([
    { ...sistema, content: sistema.content.slice(0, Math.max(2000, entradaChars - outros)) },
    ...resto,
  ])
  if (!texto) throw new LlmError("llmSemResposta")
  return texto
}

// ---------------------------------------------------------------------------
// Saída estruturada
// ---------------------------------------------------------------------------

type Schema = {
  type?: string | readonly string[]
  properties?: Record<string, unknown>
  additionalProperties?: unknown
  items?: unknown
  required?: readonly string[]
}

/** Aceita 1234.5, "1.234,5", "(1.234)" e "-1.234"; o que não for número vira 0. */
export function paraNumero(valor: unknown): number {
  if (typeof valor === "number") return Number.isFinite(valor) ? valor : 0
  if (typeof valor !== "string") return 0
  const negativo = /^\s*\(.*\)\s*$/.test(valor) || /^\s*[-–−]/.test(valor)
  let s = valor.replace(/[^\d.,]/g, "")
  if (s.includes(",")) s = s.replace(/\./g, "").replace(",", ".")
  else if (/^\d{1,3}(\.\d{3})+$/.test(s)) s = s.replace(/\./g, "")
  const n = Number(s)
  return Number.isFinite(n) ? (negativo ? -n : n) : 0
}

/** Ajusta a resposta ao schema: nem todo endpoint garante os tipos pedidos. */
export function ajustarAoSchema(schemaBruto: unknown, valor: unknown): unknown {
  const schema = schemaBruto as Schema
  const tipos = ([] as string[]).concat((schema.type as string | string[]) ?? [])
  if (tipos.includes("object")) {
    const obj = valor && typeof valor === "object" && !Array.isArray(valor) ? (valor as Record<string, unknown>) : {}
    if (schema.properties) {
      return Object.fromEntries(
        Object.entries(schema.properties).map(([chave, s]) => [chave, ajustarAoSchema(s, obj[chave])])
      )
    }
    return Object.fromEntries(
      Object.entries(obj)
        .filter(([, v]) => typeof v === "number" || typeof v === "string")
        .map(([chave, v]) => [chave, ajustarAoSchema(schema.additionalProperties, v)])
    )
  }
  if (tipos.includes("array")) return Array.isArray(valor) ? valor.map((v) => ajustarAoSchema(schema.items, v)) : []
  if (tipos.includes("number")) return paraNumero(valor)
  if (tipos.includes("boolean")) return valor === true || valor === "true"
  if (tipos.includes("null") && (valor === null || valor === undefined || valor === "")) return null
  return typeof valor === "string" ? valor : valor == null ? "" : String(valor)
}

function lerJson(texto: string): Record<string, unknown> | null {
  const inicio = texto.indexOf("{")
  const fim = texto.lastIndexOf("}")
  if (inicio < 0 || fim <= inicio) return null
  try {
    return JSON.parse(texto.slice(inicio, fim + 1))
  } catch {
    return null
  }
}

// Do mais ao menos rígido: nem todo endpoint aceita response_format.
const FORMATOS = ["json_schema", "json_object", "nenhum"] as const
let formatoAtual = 0

/**
 * Pede um JSON no formato do schema. `montarTexto` recebe quantos caracteres cabem na janela do
 * modelo, para que quem chama escolha o que cortar.
 */
export async function gerarJson<T>(opcoes: {
  nome: string
  schema: unknown
  sistema: string
  montarTexto: (maxChars: number) => string
}): Promise<T> {
  const { nome, schema, montarTexto } = opcoes
  const sistema =
    `${opcoes.sistema}\n\nResponda SOMENTE com um objeto JSON válido, sem comentários nem texto fora do JSON, ` +
    `com todas as propriedades obrigatórias deste JSON Schema:\n${JSON.stringify(schema)}`

  let maxChars = Math.max(4000, (await limites()).entradaChars - sistema.length)
  let motivo: string | null = null

  for (let tentativa = 1; tentativa <= 3; ) {
    const formato = FORMATOS[formatoAtual]
    const extra =
      formato === "json_schema"
        ? { response_format: { type: "json_schema", json_schema: { name: nome, schema } } }
        : formato === "json_object"
          ? { response_format: { type: "json_object" } }
          : {}
    try {
      const resposta = await completar(
        [
          { role: "system", content: sistema },
          { role: "user", content: montarTexto(maxChars) },
        ],
        extra
      )
      const json = lerJson(resposta.texto)
      const obrigatorias = (schema as Schema).required ?? []
      if (json && obrigatorias.every((chave) => chave in json)) return ajustarAoSchema(schema, json) as T
      motivo = resposta.motivo
      console.error(`Resposta da LLM fora do formato (${nome}, tentativa ${tentativa}, fim: ${motivo}).`)
      tentativa++
    } catch (err) {
      if (!(err instanceof LlmHttpError)) throw err
      if (err.contextoExcedido && maxChars > 4000) {
        maxChars = Math.max(4000, Math.floor(maxChars * 0.6))
        tentativa++
      } else if (!err.contextoExcedido && [400, 422, 501].includes(err.status) && formatoAtual < FORMATOS.length - 1) {
        formatoAtual++ // não conta como tentativa
      } else {
        throw err
      }
    }
  }
  throw new LlmError(
    motivo === "length"
      ? "llmCortada"
      : "llmFormato"
  )
}

/** Configuração atual, sem expor o token. testar=true chama o modelo de fato. */
export async function statusLlm(testar: boolean) {
  const info: Record<string, unknown> = {
    url: baseUrl() || null,
    modelo: env("LLM_MODEL") || modeloDetectado?.id || null,
    token_configurado: env("LLM_API_KEY") !== "",
  }
  if (testar) {
    const inicio = Date.now()
    try {
      await completar([{ role: "user", content: "Responda somente com a palavra ok." }])
      const { resposta, entradaChars } = await limites()
      Object.assign(info, {
        ok: true,
        modelo: await modeloLlm(),
        max_tokens_resposta: resposta,
        max_caracteres_entrada: entradaChars,
      })
    } catch (err) {
      Object.assign(info, { ok: false, erro: err instanceof Error ? err.message : String(err) })
    }
    info.segundos = (Date.now() - inicio) / 1000
  }
  return info
}
