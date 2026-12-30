import ReactMarkdown from "react-markdown"
import type { CompanyAnalysisData } from "@/lib/getAnalysis"
import { LOCALE, texto, type Chave, type Idioma } from "@/lib/textos"
import { formatMilhoes, formatPercent, formatRatio } from "@/lib/format"
import { ReceitaMargensChart, SaudeFinanceiraChart } from "./AnalysisCharts"

const VEREDITO_STYLE: Record<string, string> = {
  positivo: "bg-positive-50 text-positive-700 border-positive-100",
  atencao: "bg-warning-50 text-warning-700 border-warning-100",
  negativo: "bg-danger-50 text-danger-700 border-danger-100",
}

function Section({ title, markdown }: { title: string; markdown: string }) {
  return (
    <section className="bg-white border border-neutral-200 rounded-2xl p-6 shadow-card">
      <h2 className="text-lg font-bold text-neutral-900 mb-3">{title}</h2>
      <div className="prose prose-sm prose-neutral max-w-none prose-headings:font-semibold prose-strong:text-neutral-900">
        <ReactMarkdown>{markdown}</ReactMarkdown>
      </div>
    </section>
  )
}

export function AnalysisReport({ data, idioma }: { data: CompanyAnalysisData; idioma: Idioma }) {
  const t = (chave: Chave) => texto(idioma, chave)
  const { company, indicators, narrative, generatedAt } = data
  const anos = indicators.anos
  const ultimo = anos[anos.length - 1]

  return (
    <div className="space-y-6" id="analysis-report">
      <div className="flex items-start justify-between gap-4 flex-wrap">
        <div>
          <h1 className="text-2xl font-bold text-neutral-900">{company.name}</h1>
          {company.cnpj && <p className="text-sm text-neutral-500">{company.cnpj}</p>}
          <p className="text-xs text-neutral-400 mt-1">
            {texto(idioma, "geradaEm", { data: generatedAt.toLocaleDateString(LOCALE[idioma]) })} ·{" "}
            {texto(idioma, "exercicios", { anos: anos.map((a) => a.fiscalYear).join(", ") })}
          </p>
        </div>
        <span className={`text-sm font-semibold px-3 py-1.5 rounded-full border ${VEREDITO_STYLE[narrative.veredito]}`}>
          {texto(idioma, "veredito", { valor: t(narrative.veredito) })}
        </span>
      </div>

      {ultimo && (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          <IndicatorCard label={t("receitaLiquida")} value={formatMilhoes(ultimo.receitaLiquida, idioma)} />
          <IndicatorCard label={t("margemBruta")} value={formatPercent(ultimo.margemBruta, idioma)} />
          <IndicatorCard label={t("margemLiquida")} value={formatPercent(ultimo.margemLiquida, idioma)} />
          <IndicatorCard label={t("patrimonioLiquido")} value={formatMilhoes(ultimo.totalPatrimonioLiquido, idioma)} />
          <IndicatorCard label={t("liquidezCorrente")} value={formatRatio(ultimo.liquidezCorrente, idioma)} />
          <IndicatorCard label={t("endividamentoPl")} value={formatRatio(ultimo.endividamentoTotal, idioma)} />
        </div>
      )}

      <div className="bg-white border border-neutral-200 rounded-2xl p-6 shadow-card">
        <ReceitaMargensChart indicators={indicators} idioma={idioma} />
      </div>
      <div className="bg-white border border-neutral-200 rounded-2xl p-6 shadow-card">
        <SaudeFinanceiraChart indicators={indicators} idioma={idioma} />
      </div>

      <div className="bg-white border border-neutral-200 rounded-2xl p-6 shadow-card overflow-x-auto">
        <h2 className="text-lg font-bold text-neutral-900 mb-3">{t("indicadoresPorExercicio")}</h2>
        <table className="w-full text-sm min-w-[640px]">
          <thead>
            <tr className="text-left text-neutral-500 border-b border-neutral-200">
              <th className="py-2 pr-4">{t("indicador")}</th>
              {anos.map((a) => (
                <th key={a.fiscalYear} className="py-2 pr-4 text-right">{a.fiscalYear}</th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-neutral-100">
            <Row label={t("receitaLiquida")} anos={anos} get={(a) => formatMilhoes(a.receitaLiquida, idioma)} />
            <Row label={t("lucroBruto")} anos={anos} get={(a) => formatMilhoes(a.lucroBruto, idioma)} />
            <Row label={t("margemBruta")} anos={anos} get={(a) => formatPercent(a.margemBruta, idioma)} />
            <Row label={t("ebitReportado")} anos={anos} get={(a) => formatMilhoes(a.ebitReportado, idioma)} />
            <Row label={t("ebitAjustado")} anos={anos} get={(a) => formatMilhoes(a.ebitAjustado, idioma)} />
            <Row label={t("lucroLiquido")} anos={anos} get={(a) => formatMilhoes(a.lucroLiquido, idioma)} />
            <Row label={t("margemLiquida")} anos={anos} get={(a) => formatPercent(a.margemLiquida, idioma)} />
            <Row label={t("patrimonioLiquido")} anos={anos} get={(a) => formatMilhoes(a.totalPatrimonioLiquido, idioma)} />
            <Row label={t("liquidezCorrente")} anos={anos} get={(a) => formatRatio(a.liquidezCorrente, idioma)} />
            <Row label={t("endividamentoTotalPl")} anos={anos} get={(a) => formatRatio(a.endividamentoTotal, idioma)} />
            <Row label={t("capex")} anos={anos} get={(a) => formatMilhoes(a.capex, idioma)} />
            <Row label={t("fcff")} anos={anos} get={(a) => formatMilhoes(a.fcffAproximado, idioma)} />
          </tbody>
        </table>
      </div>

      <Section title={t("secaoVisaoGeral")} markdown={narrative.visaoGeral} />
      <Section title={t("secaoDesempenho")} markdown={narrative.evolucaoDesempenho} />
      <Section title={t("secaoSaude")} markdown={narrative.saudeFinanceira} />
      <Section title={t("secaoQualidade")} markdown={narrative.qualidadeLucro} />
      <Section title={t("secaoEndividamento")} markdown={narrative.endividamentoLiquidez} />
      <Section title={t("secaoCaixa")} markdown={narrative.fluxoCaixaInvestimentos} />
      <Section title={t("secaoConclusao")} markdown={narrative.conclusao} />
    </div>
  )
}

function IndicatorCard({ label, value }: { label: string; value: string }) {
  return (
    <div className="bg-white border border-neutral-200 rounded-2xl p-4 shadow-card">
      <p className="text-xs text-neutral-500">{label}</p>
      <p className="text-lg font-bold text-neutral-900 mt-0.5">{value}</p>
    </div>
  )
}

function Row<T>({ label, anos, get }: { label: string; anos: T[]; get: (a: T) => string }) {
  return (
    <tr>
      <td className="py-2 pr-4 text-neutral-700">{label}</td>
      {anos.map((a, i) => (
        <td key={i} className="py-2 pr-4 text-right font-medium text-neutral-900">{get(a)}</td>
      ))}
    </tr>
  )
}
