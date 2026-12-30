"use client"

import { useId, useRef, useState } from "react"
import { useRouter } from "next/navigation"
import { excluirAnalises } from "@/app/(site)/empresas/actions"
import { texto, type Idioma } from "@/lib/textos"

interface Props {
  itens: { id: number; nome: string; processando?: boolean }[]
  idioma: Idioma
  /** Texto do botão; sem ele, "Excluir". */
  rotulo?: string
  /** Na tela da análise, volta para a lista depois de excluir. */
  voltarParaLista?: boolean
  className: string
}

export function ExcluirAnalise({ itens, idioma, rotulo, voltarParaLista, className }: Props) {
  const router = useRouter()
  const dialogo = useRef<HTMLDialogElement>(null)
  const tituloId = useId()
  const [excluindo, setExcluindo] = useState(false)
  const [erro, setErro] = useState<string | null>(null)
  const varias = itens.length > 1

  async function excluir() {
    setExcluindo(true)
    setErro(null)
    const { error } = await excluirAnalises(itens.map((i) => i.id)).catch(() => ({ error: texto(idioma, "erroInesperado") }))
    setExcluindo(false)
    if (error) {
      setErro(error)
      router.refresh() // parte do grupo pode já ter sido excluída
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
        aria-label={rotulo ? undefined : texto(idioma, "excluirNome", { nome: itens[0]?.nome ?? "" })}
        disabled={itens.length === 0}
        onClick={() => {
          setErro(null)
          dialogo.current?.showModal()
        }}
        className={className}
      >
        {rotulo ?? texto(idioma, "excluir")}
      </button>
      <dialog
        ref={dialogo}
        aria-labelledby={tituloId}
        onCancel={(e) => excluindo && e.preventDefault()}
        className="m-auto w-[calc(100%-2rem)] max-w-md rounded-2xl bg-white p-6 text-left shadow-card-hover backdrop:bg-neutral-900/50"
      >
        <h2 id={tituloId} className="text-lg font-bold text-neutral-900">
          {varias ? texto(idioma, "excluirTituloVarias", { n: itens.length }) : texto(idioma, "excluirTitulo")}
        </h2>
        <ul className="mt-2 max-h-48 space-y-1 overflow-y-auto font-semibold text-neutral-900 break-words">
          {itens.map((i) => (
            <li key={i.id}>{i.nome}</li>
          ))}
        </ul>
        <p className="mt-2 text-sm text-neutral-700">
          {texto(idioma, varias ? "excluirTextoVarias" : "excluirTexto")}
          {itens.some((i) => i.processando) && ` ${texto(idioma, "excluirProcessando")}`}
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
            {texto(idioma, excluindo ? "excluindo" : varias ? "excluirConfirmarVarias" : "excluirConfirmar", { n: itens.length })}
          </button>
        </div>
      </dialog>
    </>
  )
}
