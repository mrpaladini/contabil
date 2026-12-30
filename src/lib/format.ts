import { LOCALE, type Idioma } from "./textos"

// Valores no domínio são sempre em R$ mil (milhares de reais), como reportado nas demonstrações.

export function formatMilhoes(valorEmMil: number, idioma: Idioma): string {
  const milhoes = valorEmMil / 1000
  return milhoes.toLocaleString(LOCALE[idioma], { minimumFractionDigits: 1, maximumFractionDigits: 1 }) + { pt: " mi", es: " mill.", en: "M" }[idioma]
}

export function formatBRLMil(valorEmMil: number, idioma: Idioma): string {
  const reais = valorEmMil * 1000
  return reais.toLocaleString(LOCALE[idioma], { style: "currency", currency: "BRL", maximumFractionDigits: 0 })
}

export function formatPercent(valor: number, idioma: Idioma): string {
  return (valor * 100).toLocaleString(LOCALE[idioma], { minimumFractionDigits: 1, maximumFractionDigits: 1 }) + "%"
}

export function formatRatio(valor: number, idioma: Idioma): string {
  return valor.toLocaleString(LOCALE[idioma], { minimumFractionDigits: 2, maximumFractionDigits: 2 })
}
