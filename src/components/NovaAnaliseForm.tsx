"use client"

import { useRef, useState, useTransition } from "react"
import { useRouter } from "next/navigation"
import { texto, type Idioma } from "@/lib/textos"
import { criarAnalise } from "@/app/(site)/empresas/nova/actions"

export function NovaAnaliseForm({ idioma }: { idioma: Idioma }) {
  const [erro, setErro] = useState<string | null>(null)
  const [fileNames, setFileNames] = useState<string[]>([])
  const [isPending, startTransition] = useTransition()
  const formRef = useRef<HTMLFormElement>(null)
  const router = useRouter()

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setErro(null)
    const formData = new FormData(e.currentTarget)

    startTransition(async () => {
      const res = await criarAnalise(formData)
      if (res.success) {
        router.push(`/empresas/${res.companyId}`)
      } else {
        setErro(res.error)
      }
    })
  }

  return (
    <form ref={formRef} onSubmit={handleSubmit} className="bg-white border border-neutral-200 rounded-2xl p-6 space-y-5 shadow-card">
      <div>
        <label htmlFor="nome" className="block text-sm font-medium text-neutral-700 mb-1.5">
          {texto(idioma, "nomeEmpresa")}
        </label>
        <input
          id="nome"
          name="nome"
          type="text"
          placeholder={texto(idioma, "nomeEmpresaDica")}
          className="w-full border border-neutral-300 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500"
        />
      </div>

      <div>
        <p className="text-sm font-medium text-neutral-700 mb-1.5">{texto(idioma, "arquivos")}</p>
        {/* O botão nativo sai no idioma do navegador, então fica escondido atrás deste. */}
        <label className="relative flex items-center gap-4 w-full border border-neutral-300 rounded-xl px-3 py-2 text-sm cursor-pointer focus-within:ring-2 focus-within:ring-primary-500">
          <span className="py-1.5 px-4 rounded-lg bg-primary-50 text-primary-700 font-medium hover:bg-primary-100 transition-colors">
            {texto(idioma, "escolherArquivos")}
          </span>
          {fileNames.length === 0 && <span className="text-neutral-500">{texto(idioma, "nenhumArquivo")}</span>}
          <input
            id="files"
            name="files"
            type="file"
            accept=".pdf,application/pdf"
            multiple
            required
            onChange={(e) => setFileNames(Array.from(e.target.files ?? []).map((f) => f.name))}
            className="absolute inset-0 opacity-0 cursor-pointer"
          />
        </label>
        <p className="text-xs text-neutral-400 mt-1">
          {texto(idioma, "arquivosDica")}
        </p>
        {fileNames.length > 0 && (
          <ul className="mt-2 text-xs text-neutral-600 space-y-0.5">
            {fileNames.map((n) => (
              <li key={n}>📄 {n}</li>
            ))}
          </ul>
        )}
      </div>

      {erro && (
        <div className="bg-danger-50 border border-danger-100 rounded-xl p-3 text-sm text-danger-700">
          {erro}
        </div>
      )}

      {isPending && (
        <div className="bg-primary-50 border border-primary-100 rounded-xl p-3 text-sm text-primary-700">
          {texto(idioma, "processandoDocumentos")}
        </div>
      )}

      <button
        type="submit"
        disabled={isPending}
        className="bg-primary-600 text-white font-semibold px-6 py-2.5 rounded-xl hover:bg-primary-700 transition-colors text-sm disabled:opacity-60"
      >
        {isPending ? texto(idioma, "processando") : texto(idioma, "gerarAnalise")}
      </button>
    </form>
  )
}
