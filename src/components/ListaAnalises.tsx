"use client"

import Link from "next/link"
import { useState } from "react"
import { ExcluirAnalise } from "@/components/ExcluirAnalise"
import { texto, type Idioma } from "@/lib/textos"

export interface ItemAnalise {
  id: number
  nome: string
  cnpj: string | null
  /** null enquanto a análise ainda está sendo gerada. */
  veredito: "positivo" | "atencao" | "negativo" | null
  anos: number[]
}

const VEREDITO_STYLE = {
  positivo: "bg-positive-50 text-positive-700 border-positive-100",
  atencao: "bg-warning-50 text-warning-700 border-warning-100",
  negativo: "bg-danger-50 text-danger-700 border-danger-100",
}

const CAIXA = "size-5 shrink-0 cursor-pointer accent-primary-600"

export function ListaAnalises({ itens, idioma }: { itens: ItemAnalise[]; idioma: Idioma }) {
  const [marcados, setMarcados] = useState<ReadonlySet<number>>(new Set())
  // Parte da lista atual: um item já excluído não pode continuar contando como selecionado.
  const selecionados = itens.filter((i) => marcados.has(i.id))
  const todos = selecionados.length === itens.length

  function alternar(id: number) {
    const novo = new Set(marcados)
    if (!novo.delete(id)) novo.add(id)
    setMarcados(novo)
  }

  return (
    <>
      <div className="sticky top-0 z-20 mb-4 flex min-h-14 flex-wrap items-center justify-between gap-3 rounded-2xl border border-neutral-200 bg-white px-5 py-2.5">
        <label className="flex cursor-pointer items-center gap-3 text-sm font-medium text-neutral-700">
          <input
            type="checkbox"
            className={CAIXA}
            checked={todos}
            ref={(el) => {
              if (el) el.indeterminate = selecionados.length > 0 && !todos
            }}
            onChange={() => setMarcados(new Set(todos ? [] : itens.map((i) => i.id)))}
          />
          {texto(idioma, "selecionarTodas")}
        </label>
        <ExcluirAnalise
          itens={selecionados.map((i) => ({ id: i.id, nome: i.nome, processando: !i.veredito }))}
          idioma={idioma}
          rotulo={texto(idioma, "excluirSelecionadas", { n: selecionados.length })}
          className="rounded-xl bg-danger-600 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-danger-700 disabled:cursor-not-allowed disabled:bg-neutral-100 disabled:text-neutral-500"
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        {itens.map((item) => {
          const marcado = marcados.has(item.id)
          return (
            <div
              key={item.id}
              className={`relative flex gap-3 border rounded-2xl p-5 shadow-card hover:shadow-card-hover transition-shadow ${
                marcado ? "border-primary-500 bg-primary-50" : "border-neutral-200 bg-white"
              }`}
            >
              <input
                type="checkbox"
                checked={marcado}
                onChange={() => alternar(item.id)}
                aria-label={texto(idioma, "selecionarNome", { nome: item.nome })}
                className={`${CAIXA} relative z-10 mt-0.5`}
              />
              <div className="min-w-0 flex-1">
                <div className="flex items-start justify-between gap-2">
                  <h2 className="min-w-0 break-words font-semibold text-neutral-900">
                    {/* O link cobre o cartão inteiro; a caixa e o botão Excluir ficam por cima dele. */}
                    <Link href={`/empresas/${item.id}`} className="after:absolute after:inset-0 after:rounded-2xl">
                      {item.nome}
                    </Link>
                  </h2>
                  {item.veredito && (
                    <span className={`text-xs font-medium px-2 py-1 rounded-full border shrink-0 ${VEREDITO_STYLE[item.veredito]}`}>
                      {texto(idioma, item.veredito)}
                    </span>
                  )}
                </div>
                {item.cnpj && <p className="text-xs text-neutral-400 mt-1">{item.cnpj}</p>}
                <div className="flex items-end justify-between gap-2 mt-2">
                  <p className="text-sm text-neutral-500">
                    {item.anos.length > 0 ? texto(idioma, "exercicios", { anos: item.anos.join(", ") }) : texto(idioma, "processando")}
                  </p>
                  <ExcluirAnalise
                    itens={[{ id: item.id, nome: item.nome, processando: !item.veredito }]}
                    idioma={idioma}
                    className="relative z-10 -my-1 -mr-2 rounded-lg px-2 py-1 text-sm font-medium text-danger-700 hover:bg-danger-50 transition-colors"
                  />
                </div>
              </div>
            </div>
          )
        })}
      </div>
    </>
  )
}
