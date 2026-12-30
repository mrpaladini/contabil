import Link from "next/link"
import { ListaAnalises } from "@/components/ListaAnalises"
import { prisma } from "@/lib/db"
import { idiomaAtual } from "@/lib/idioma"
import { texto } from "@/lib/textos"
import type { NarrativeSections } from "@/lib/narrative"

// Lê o banco a cada acesso; sem isso o build de produção congelaria a lista.
export const dynamic = "force-dynamic"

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
        <ListaAnalises
          idioma={idioma}
          itens={companies.map((company) => {
            const analysis = company.analyses[0]
            return {
              id: company.id,
              nome: analysis ? company.name : texto(idioma, "empresaProcessando"),
              cnpj: company.cnpj,
              veredito: analysis ? (JSON.parse(analysis.sections) as NarrativeSections).veredito : null,
              anos: analysis ? (JSON.parse(analysis.fiscalYears) as number[]) : [],
            }
          })}
        />
      )}
    </div>
  )
}
