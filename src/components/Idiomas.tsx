"use client"

import { useRouter } from "next/navigation"
import { useTransition } from "react"
import { texto, type Idioma } from "@/lib/textos"

// Bandeiras em SVG: o Windows não desenha as bandeiras em emoji.
const BANDEIRAS: { idioma: Idioma; nome: string; desenho: React.ReactNode }[] = [
  {
    idioma: "pt",
    nome: "Português",
    desenho: (
      <>
        <rect width="30" height="20" fill="#009b3a" />
        <path d="M15 2.4 27.2 10 15 17.6 2.8 10z" fill="#fedf00" />
        <circle cx="15" cy="10" r="4.4" fill="#002776" />
        <path d="M10.8 8.9q4.6-.7 8.3 2.6" stroke="#fff" strokeWidth=".9" fill="none" />
      </>
    ),
  },
  {
    idioma: "es",
    nome: "Español",
    desenho: (
      <>
        <rect width="30" height="20" fill="#aa151b" />
        <rect y="5" width="30" height="10" fill="#f1bf00" />
        <rect x="7" y="7.4" width="3.6" height="5" rx="1" fill="#aa151b" />
      </>
    ),
  },
  {
    idioma: "en",
    nome: "English",
    desenho: (
      <>
        <rect width="30" height="20" fill="#fff" />
        <path
          d="M0 .77h30M0 3.85h30M0 6.92h30M0 10h30M0 13.08h30M0 16.15h30M0 19.23h30"
          stroke="#b22234"
          strokeWidth="1.54"
        />
        <rect width="13" height="10.77" fill="#3c3b6e" />
        <path d="M1.8 2.2h10M1.8 5.4h10M1.8 8.6h10" stroke="#fff" strokeWidth="1.1" strokeDasharray="1.1 1.7" />
      </>
    ),
  },
]

export function Idiomas({ atual }: { atual: Idioma }) {
  const router = useRouter()
  const [trocando, startTransition] = useTransition()

  function trocar(idioma: Idioma) {
    if (idioma === atual) return
    document.cookie = `idioma=${idioma}; path=/; max-age=31536000; samesite=lax`
    startTransition(() => router.refresh())
  }

  return (
    <div role="group" aria-label={texto(atual, "escolherIdioma")} className="flex gap-1.5">
      {BANDEIRAS.map(({ idioma, nome, desenho }) => (
        <button
          key={idioma}
          type="button"
          title={nome}
          aria-label={nome}
          aria-pressed={idioma === atual}
          disabled={trocando}
          onClick={() => trocar(idioma)}
          className={`p-0.5 border-2 rounded-md transition-opacity ${
            idioma === atual ? "border-primary-600" : "border-transparent opacity-55 hover:opacity-100"
          }`}
        >
          <svg viewBox="0 0 30 20" aria-hidden="true" className="block w-[33px] h-[22px] rounded-sm ring-1 ring-black/15">
            {desenho}
          </svg>
        </button>
      ))}
    </div>
  )
}
