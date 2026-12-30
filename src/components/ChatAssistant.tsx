"use client"

import { useRef, useState } from "react"
import ReactMarkdown from "react-markdown"
import { texto, type Idioma } from "@/lib/textos"

// O Tailwind zera os estilos de listas e títulos: aqui eles voltam, em tamanho de conversa.
const MARKDOWN =
  "space-y-2 [&_ul]:list-disc [&_ul]:pl-5 [&_ol]:list-decimal [&_ol]:pl-5 [&_li]:my-1 [&_:is(h1,h2,h3,h4)]:font-semibold " +
  "[&_pre]:overflow-x-auto"

interface Message {
  role: "user" | "assistant"
  content: string
}

export function ChatAssistant({ companyId, idioma }: { companyId: number; idioma: Idioma }) {
  const [messages, setMessages] = useState<Message[]>([])
  const [input, setInput] = useState("")
  const [loading, setLoading] = useState(false)
  const [erro, setErro] = useState<string | null>(null)
  const listRef = useRef<HTMLDivElement>(null)

  async function handleSend(e: React.FormEvent) {
    e.preventDefault()
    const question = input.trim()
    if (!question || loading) return

    setErro(null)
    setInput("")
    const nextMessages: Message[] = [...messages, { role: "user", content: question }]
    setMessages(nextMessages)
    setLoading(true)

    try {
      const res = await fetch(`/empresas/${companyId}/chat`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question, history: messages }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || texto(idioma, "erroAssistente"))
      setMessages([...nextMessages, { role: "assistant", content: data.answer }])
    } catch (err) {
      setErro(err instanceof Error ? err.message : texto(idioma, "erroAssistente"))
    } finally {
      setLoading(false)
      requestAnimationFrame(() => listRef.current?.scrollTo(0, listRef.current.scrollHeight))
    }
  }

  return (
    <section className="bg-white border border-neutral-200 rounded-2xl p-6 shadow-card">
      <h2 className="text-lg font-bold text-neutral-900 mb-1">💬 {texto(idioma, "assistente")}</h2>
      <p className="text-sm text-neutral-500 mb-4">
        {texto(idioma, "assistenteTexto")}
      </p>

      {messages.length > 0 && (
        <div ref={listRef} className="space-y-3 mb-4 max-h-96 overflow-y-auto pr-1">
          {messages.map((m, i) => (
            <div
              key={i}
              className={`rounded-xl px-4 py-2.5 text-sm ${
                m.role === "user"
                  ? "bg-primary-50 text-neutral-900 ml-8"
                  : "bg-neutral-50 text-neutral-800 mr-8"
              }`}
            >
              <span className="block text-xs font-semibold text-neutral-400 mb-0.5">
                {m.role === "user" ? texto(idioma, "voce") : texto(idioma, "assistenteNome")}
              </span>
              {m.role === "user" ? (
                <p className="whitespace-pre-wrap">{m.content}</p>
              ) : (
                <div className={MARKDOWN}>
                  <ReactMarkdown>{m.content}</ReactMarkdown>
                </div>
              )}
            </div>
          ))}
          {loading && (
            <div className="rounded-xl px-4 py-2.5 text-sm bg-neutral-50 text-neutral-400 mr-8">
              {texto(idioma, "pensando")}
            </div>
          )}
        </div>
      )}

      {erro && (
        <div className="bg-danger-50 border border-danger-100 rounded-xl p-3 text-sm text-danger-700 mb-4">
          {erro}
        </div>
      )}

      <form onSubmit={handleSend} className="flex gap-2">
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder={texto(idioma, "perguntaExemplo")}
          disabled={loading}
          className="flex-1 border border-neutral-300 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500 disabled:opacity-60"
        />
        <button
          type="submit"
          disabled={loading || !input.trim()}
          className="bg-primary-600 text-white font-semibold px-5 py-2.5 rounded-xl hover:bg-primary-700 transition-colors text-sm disabled:opacity-60"
        >
          {texto(idioma, "enviar")}
        </button>
      </form>
    </section>
  )
}
