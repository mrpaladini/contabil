"use client"

import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts"
import { LOCALE, texto, type Chave, type Idioma } from "@/lib/textos"
import type { Indicators } from "@/types/financial"

const COLORS = {
  receita: "#2563eb",
  lucroBruto: "#60a5fa",
  margemBruta: "#2563eb",
  margemOperacional: "#16a34a",
  margemLiquida: "#d97706",
  pl: "#2563eb",
  liquidez: "#16a34a",
  endividamento: "#dc2626",
}

function rotulos(idioma: Idioma) {
  const t = (chave: Chave) => texto(idioma, chave)
  return {
    t,
    milhoes: (chave: Chave) => texto(idioma, "emMilhoes", { nome: t(chave) }),
    percentual: (chave: Chave) => texto(idioma, "emPercentual", { nome: t(chave) }),
    numero: (valor: number) => valor.toLocaleString(LOCALE[idioma]),
  }
}

export function ReceitaMargensChart({ indicators, idioma }: { indicators: Indicators; idioma: Idioma }) {
  const { t, milhoes, percentual, numero } = rotulos(idioma)
  const data = indicators.anos.map((a) => ({
    ano: a.fiscalYear,
    receitaLiquida: Math.round(a.receitaLiquida / 100) / 10,
    lucroBruto: Math.round(a.lucroBruto / 100) / 10,
    margemBruta: Math.round(a.margemBruta * 1000) / 10,
    margemLiquida: Math.round(a.margemLiquida * 1000) / 10,
  }))

  return (
    <div className="grid gap-6 sm:grid-cols-2">
      <div className="h-64 min-w-0 break-inside-avoid">
        <p className="text-sm font-medium text-neutral-700 mb-2">{t("graficoReceita")}</p>
        <ResponsiveContainer width="100%" height="90%">
          <BarChart data={data}>
            <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
            <XAxis dataKey="ano" tick={{ fontSize: 12 }} />
            <YAxis tick={{ fontSize: 12 }} tickFormatter={numero} />
            <Tooltip formatter={(v) => numero(Number(v))} />
            <Legend wrapperStyle={{ fontSize: 12 }} />
            <Bar dataKey="receitaLiquida" name={milhoes("receitaLiquida")} fill={COLORS.receita} radius={[4, 4, 0, 0]} />
            <Bar dataKey="lucroBruto" name={milhoes("lucroBruto")} fill={COLORS.lucroBruto} radius={[4, 4, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>
      <div className="h-64 min-w-0 break-inside-avoid">
        <p className="text-sm font-medium text-neutral-700 mb-2">{t("graficoMargens")}</p>
        <ResponsiveContainer width="100%" height="90%">
          <LineChart data={data}>
            <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
            <XAxis dataKey="ano" tick={{ fontSize: 12 }} />
            <YAxis tick={{ fontSize: 12 }} tickFormatter={numero} />
            <Tooltip formatter={(v) => numero(Number(v))} />
            <Legend wrapperStyle={{ fontSize: 12 }} />
            <Line type="monotone" dataKey="margemBruta" name={percentual("margemBruta")} stroke={COLORS.margemBruta} strokeWidth={2} />
            <Line type="monotone" dataKey="margemLiquida" name={percentual("margemLiquida")} stroke={COLORS.margemLiquida} strokeWidth={2} />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </div>
  )
}

export function SaudeFinanceiraChart({ indicators, idioma }: { indicators: Indicators; idioma: Idioma }) {
  const { t, milhoes, percentual, numero } = rotulos(idioma)
  const data = indicators.anos.map((a) => ({
    ano: a.fiscalYear,
    patrimonioLiquido: Math.round(a.totalPatrimonioLiquido / 100) / 10,
    liquidezCorrente: Math.round(a.liquidezCorrente * 100) / 100,
    endividamentoTotal: Math.round(a.endividamentoTotal * 100) / 100,
  }))

  return (
    <div className="grid gap-6 sm:grid-cols-2">
      <div className="h-64 min-w-0 break-inside-avoid">
        <p className="text-sm font-medium text-neutral-700 mb-2">{t("graficoPl")}</p>
        <ResponsiveContainer width="100%" height="90%">
          <BarChart data={data}>
            <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
            <XAxis dataKey="ano" tick={{ fontSize: 12 }} />
            <YAxis tick={{ fontSize: 12 }} tickFormatter={numero} />
            <Tooltip formatter={(v) => numero(Number(v))} />
            <Bar dataKey="patrimonioLiquido" name={milhoes("patrimonioLiquido")} fill={COLORS.pl} radius={[4, 4, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>
      <div className="h-64 min-w-0 break-inside-avoid">
        <p className="text-sm font-medium text-neutral-700 mb-2">{t("graficoLiquidez")}</p>
        <ResponsiveContainer width="100%" height="90%">
          <LineChart data={data}>
            <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
            <XAxis dataKey="ano" tick={{ fontSize: 12 }} />
            <YAxis tick={{ fontSize: 12 }} tickFormatter={numero} />
            <Tooltip formatter={(v) => numero(Number(v))} />
            <Legend wrapperStyle={{ fontSize: 12 }} />
            <Line type="monotone" dataKey="liquidezCorrente" name={t("liquidezCorrente")} stroke={COLORS.liquidez} strokeWidth={2} />
            <Line type="monotone" dataKey="endividamentoTotal" name={t("endividamentoVezes")} stroke={COLORS.endividamento} strokeWidth={2} />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </div>
  )
}
