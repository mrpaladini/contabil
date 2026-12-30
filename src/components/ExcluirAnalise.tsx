"use client"

import { useId, useRef, useState } from "react"
import { useRouter } from "next/navigation"
import { excluirAnalise } from "@/app/(site)/empresas/actions"
import { texto, type Idioma } from "@/lib/textos"

interface Props {
  companyId: number
  nome: string
  idioma: Idioma
  processando?: boolean
  /** Na tela da análise, volta para a lista depois de excluir. */
  voltarParaLista?: boolean
  className: string
}

export function ExcluirAnalise({ companyId, nome, idioma, processando, voltarParaLista, className }: Props) {
  const router = useRouter()
  const dialogo = useRef<HTMLDialogElement>(null)
  const tituloId = useId()
  const [excluindo, setExcluindo] = useState(false)
  const [erro, setErro] = useState<string | null>(null)

  async function excluir() {
    setExcluindo(true)
    setErro(null)
    const { error } = await excluirAnalise(companyId).catch(() => ({ error: texto(idioma, "erroInesperado") }))
    setExcluindo(false)
    if (error) {
      setErro(error)
      return
    }
    dialogo.current?.close()
    if (voltarParaLista) router.replace("/")
    else router.refresh()
  }

  return (
    <>
      <button
        type="button"
        aria-label={texto(idioma, "excluirNome", { nome })}
        onClick={() => {
          setErro(null)
          dialogo.current?.showModal()
        }}
        className={className}
      >
        {texto(idioma, "excluir")}
      </button>
      <dialog
        ref={dialogo}
        aria-labelledby={tituloId}
        onCancel={(e) => excluindo && e.preventDefault()}
        className="m-auto w-[calc(100%-2rem)] max-w-md rounded-2xl bg-white p-6 text-left shadow-card-hover backdrop:bg-neutral-900/50"
      >
        <h2 id={tituloId} className="text-lg font-bold text-neutral-900">{texto(idioma, "excluirTitulo")}</h2>
        <p className="mt-2 font-semibold text-neutral-900 break-words">{nome}</p>
        <p className="mt-2 text-sm text-neutral-700">
          {texto(idioma, "excluirTexto")}
          {processando && ` ${texto(idioma, "excluirProcessando")}`}
        </p>
        {erro && <p role="alert" className="mt-3 text-sm text-danger-700">{erro}</p>}
        <div className="mt-6 flex justify-end gap-3">
          <button
            type="button"
            autoFocus
            disabled={excluindo}
            onClick={() => dialogo.current?.close()}
            className="rounded-xl border border-neutral-300 px-4 py-2 text-sm font-semibold text-neutral-700 hover:bg-neutral-50 transition-colors disabled:opacity-60"
          >
            {texto(idioma, "cancelar")}
          </button>
          <button
            type="button"
            disabled={excluindo}
            onClick={excluir}
            className="rounded-xl bg-danger-600 px-4 py-2 text-sm font-semibold text-white hover:bg-danger-700 transition-colors disabled:opacity-60"
          >
            {texto(idioma, excluindo ? "excluindo" : "excluirConfirmar")}
          </button>
        </div>
      </dialog>
    </>
  )
}
