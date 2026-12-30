import Link from "next/link"
import { ExcluirAnalise } from "@/components/ExcluirAnalise"
import { prisma } from "@/lib/db"
import { idiomaAtual } from "@/lib/idioma"
import { texto } from "@/lib/textos"
import type { NarrativeSections } from "@/lib/narrative"

// Lê o banco a cada acesso; sem isso o build de produção congelaria a lista.
export const dynamic = "force-dynamic"

const VEREDITO_STYLE: Record<string, string> = {
  positivo: "bg-positive-50 text-positive-700 border-positive-100",
  atencao: "bg-warning-50 text-warning-700 border-warning-100",
  negativo: "bg-danger-50 text-danger-700 border-danger-100",
}

export default async function HomePage() {
  const idioma = await idiomaAtual()
  const companies = await prisma.company.findMany({
    orderBy: { createdAt: "desc" },
    include: {
      analyses: { orderBy: { generatedAt: "desc" }, take: 1 },
    },
  })

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-neutral-900">{texto(idioma, "empresasAnalisadas")}</h1>
          <p className="text-neutral-500 text-sm">{texto(idioma, "historico")}</p>
        </div>
      </div>

      {companies.length === 0 ? (
        <div className="bg-white border border-dashed border-neutral-300 rounded-2xl p-12 text-center">
          <p className="text-neutral-500 mb-4">{texto(idioma, "nenhumaAnalise")}</p>
          <Link
            href="/empresas/nova"
            className="inline-block bg-primary-600 text-white font-semibold px-5 py-2.5 rounded-xl hover:bg-primary-700 transition-colors text-sm"
          >
            {texto(idioma, "criarPrimeira")}
          </Link>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          {companies.map((company) => {
            const analysis = company.analyses[0]
            const veredito = analysis ? (JSON.parse(analysis.sections) as NarrativeSections).veredito : null
            const anos = analysis ? (JSON.parse(analysis.fiscalYears) as number[]) : []

            const nome = analysis ? company.name : texto(idioma, "empresaProcessando")

            return (
              <div
                key={company.id}
                className="relative bg-white border border-neutral-200 rounded-2xl p-5 shadow-card hover:shadow-card-hover transition-shadow"
              >
                <div className="flex items-start justify-between gap-2">
                  <h2 className="font-semibold text-neutral-900">
                    {/* O link cobre o cartão inteiro; o botão Excluir fica por cima dele. */}
                    <Link href={`/empresas/${company.id}`} className="after:absolute after:inset-0 after:rounded-2xl">
                      {nome}
                    </Link>
                  </h2>
                  {veredito && (
                    <span className={`text-xs font-medium px-2 py-1 rounded-full border shrink-0 ${VEREDITO_STYLE[veredito]}`}>
                      {texto(idioma, veredito)}
                    </span>
                  )}
                </div>
                {company.cnpj && <p className="text-xs text-neutral-400 mt-1">{company.cnpj}</p>}
                <div className="flex items-end justify-between gap-2 mt-2">
                  <p className="text-sm text-neutral-500">
                    {anos.length > 0 ? texto(idioma, "exercicios", { anos: anos.join(", ") }) : texto(idioma, "processando")}
                  </p>
                  <ExcluirAnalise
                    companyId={company.id}
                    nome={nome}
                    idioma={idioma}
                    processando={!analysis}
                    className="relative z-10 -my-1 -mr-2 rounded-lg px-2 py-1 text-sm font-medium text-neutral-500 hover:bg-danger-50 hover:text-danger-700 transition-colors"
                  />
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
