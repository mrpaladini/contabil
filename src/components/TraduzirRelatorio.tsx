"use client"

import { useCallback, useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { texto, type Idioma } from "@/lib/textos"

/** Aparece quando o relatório ainda não existe no idioma da tela: pede a tradução e recarrega. */
export function TraduzirRelatorio({ companyId, idioma }: { companyId: number; idioma: Idioma }) {
  const router = useRouter()
  const [erro, setErro] = useState<string | null>(null)

  const traduzir = useCallback(async () => {
    try {
      const res = await fetch(`/empresas/${companyId}/traducao`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ idioma }),
      })
      if (!res.ok) throw new Error((await res.json().catch(() => null))?.error)
      router.refresh()
    } catch (err) {
      setErro((err instanceof Error && err.message) || texto(idioma, "erroTraducao"))
    }
  }, [companyId, idioma, router])

  useEffect(() => {
    void traduzir()
  }, [traduzir])

  if (!erro) {
    return (
      <div role="status" className="bg-primary-50 border border-primary-100 rounded-xl p-3 text-sm text-primary-700 mb-6">
        {texto(idioma, "traduzindo")}
      </div>
    )
  }
  return (
    <div role="alert" className="bg-danger-50 border border-danger-100 rounded-xl p-3 text-sm text-danger-700 mb-6">
      {erro}{" "}
      <button
        type="button"
        className="underline font-semibold"
        onClick={() => {
          setErro(null)
          void traduzir()
        }}
      >
        {texto(idioma, "tentarNovamente")}
      </button>
    </div>
  )
}
