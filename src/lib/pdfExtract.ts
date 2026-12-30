import { execFile } from "child_process"
import { mkdtemp, readdir, rm, writeFile } from "fs/promises"
import { tmpdir } from "os"
import path from "path"
import { promisify } from "util"
import pdfParse from "pdf-parse"

const executar = promisify(execFile)
const MIN_CHARS_PAGINA = 80
// Página digitalizada pode ter algum texto por cima, como o carimbo da assinatura digital.
const MIN_CHARS_PAGINA_COM_IMAGEM = 1500
const OCR_PARALELO = 2

/** Separador de páginas usado pelo pdftotext. */
export const QUEBRA_PAGINA = "\f"

export async function extractPdfText(buffer: Buffer): Promise<string> {
  try {
    return await extrairComLayoutEOcr(buffer)
  } catch (err) {
    // Fora do container o poppler e o tesseract podem não estar instalados (sem eles não há OCR).
    console.error("Extração com poppler/tesseract falhou; usando pdf-parse:", err)
  }
  const paginas: string[] = []
  await pdfParse(buffer, {
    pagerender: async (pagina: PaginaPdf) => {
      const { items } = await pagina.getTextContent()
      paginas.push(montarLayout(items))
      return ""
    },
  })
  return paginas.join(QUEBRA_PAGINA)
}

interface ItemTexto {
  str: string
  width: number
  /** Matriz do texto: [4] é a posição horizontal e [5] a vertical, de baixo para cima. */
  transform: number[]
}

interface PaginaPdf {
  getTextContent(): Promise<{ items: ItemTexto[] }>
}

/** Remonta as linhas pela posição na página; o pdf-parse sozinho cola as colunas das tabelas. */
function montarLayout(items: ItemTexto[]): string {
  const visiveis = items.filter((i) => i.str.trim() && i.transform[5] !== undefined)
  const linhas: { y: number; itens: ItemTexto[] }[] = []
  for (const item of [...visiveis].sort((a, b) => b.transform[5] - a.transform[5])) {
    const ultima = linhas[linhas.length - 1]
    if (ultima && Math.abs(ultima.y - item.transform[5]) <= 3) ultima.itens.push(item)
    else linhas.push({ y: item.transform[5], itens: [item] })
  }
  const chars = visiveis.reduce((n, i) => n + i.str.length, 0)
  const larguraChar = visiveis.reduce((n, i) => n + i.width, 0) / chars || 5
  return linhas
    .map(({ itens }) => {
      let linha = ""
      let fim = -Infinity
      for (const item of itens.sort((a, b) => a.transform[4] - b.transform[4])) {
        const x = item.transform[4]
        const coluna = Math.round(x / larguraChar)
        if (x - fim > larguraChar * 1.5) linha = linha.padEnd(Math.max(coluna, linha ? linha.length + 2 : 0))
        else if (x - fim > larguraChar * 0.2) linha += " "
        linha += item.str
        fim = x + item.width
      }
      return linha.trimEnd()
    })
    .join("\n")
}

/**
 * A LLM recebe só texto, então o PDF precisa chegar legível: pdftotext preserva as colunas
 * das tabelas e as páginas digitalizadas (sem texto) passam por OCR.
 */
async function extrairComLayoutEOcr(buffer: Buffer): Promise<string> {
  const dir = await mkdtemp(path.join(tmpdir(), "balanco-"))
  try {
    const pdf = path.join(dir, "doc.pdf")
    await writeFile(pdf, buffer)
    const { stdout } = await executar("pdftotext", ["-layout", "-enc", "UTF-8", pdf, "-"], {
      maxBuffer: 64 * 1024 * 1024,
    })
    const paginas = stdout.split(QUEBRA_PAGINA)
    if (paginas.length > 1) paginas.pop() // o pdftotext termina cada página com \f

    const digitalizadas = await paginasComImagemInteira(pdf)
    const fila = paginas.flatMap((t, i) => {
      const minimo = digitalizadas.has(i + 1) ? MIN_CHARS_PAGINA_COM_IMAGEM : MIN_CHARS_PAGINA
      return t.replace(/\s/g, "").length < minimo ? [i] : []
    })
    const trabalhador = async () => {
      for (let i = fila.shift(); i !== undefined; i = fila.shift()) {
        const lido = await ocrPagina(pdf, dir, i + 1)
        if (lido.replace(/\s/g, "").length > paginas[i].replace(/\s/g, "").length) paginas[i] = lido
      }
    }
    await Promise.all(Array.from({ length: OCR_PARALELO }, trabalhador))

    return paginas.map((t) => t.replace(/ {4,}/g, "    ").replace(/\n{3,}/g, "\n\n")).join(QUEBRA_PAGINA)
  } finally {
    await rm(dir, { recursive: true, force: true })
  }
}

/** Páginas em que uma imagem ocupa quase toda a folha (ao menos 5,5 polegadas em cada lado). */
async function paginasComImagemInteira(pdf: string): Promise<Set<number>> {
  const { stdout } = await executar("pdfimages", ["-list", pdf], { maxBuffer: 16 * 1024 * 1024 })
  const paginas = new Set<number>()
  for (const linha of stdout.split("\n").slice(2)) {
    // page num type width height color comp bpc enc interp object ID x-ppi y-ppi size ratio
    const c = linha.trim().split(/\s+/)
    if (c.length >= 14 && Number(c[3]) / Number(c[12]) >= 5.5 && Number(c[4]) / Number(c[13]) >= 5.5) {
      paginas.add(Number(c[0]))
    }
  }
  return paginas
}

async function ocrPagina(pdf: string, dir: string, pagina: number): Promise<string> {
  const prefixo = `p${pagina}`
  const n = String(pagina)
  await executar("pdftoppm", ["-r", "200", "-gray", "-png", "-f", n, "-l", n, pdf, path.join(dir, prefixo)])
  const imagem = (await readdir(dir)).find((f) => f.startsWith(`${prefixo}-`))
  if (!imagem) return ""
  const { stdout } = await executar(
    "tesseract",
    [path.join(dir, imagem), "stdout", "-l", "por", "--psm", "6", "-c", "preserve_interword_spaces=1"],
    { maxBuffer: 16 * 1024 * 1024, env: { ...process.env, OMP_THREAD_LIMIT: "1" } }
  )
  await rm(path.join(dir, imagem), { force: true })
  return stdout.replace(/\f/g, "")
}

const TERMOS = [
  /balan[çc]os? patrimonia/i,
  /demonstra[çc](?:[ãa]o|[õo]es) d[oe]s? resultado/i,
  /fluxos? de caixa/i,
  /ativo\s+circulante|total do ativo/i,
  /passivo\s+circulante|total do passivo/i,
  /patrim[ôo]nio l[íi]quido/i,
  /receita (?:operacional )?l[íi]quida|lucro bruto/i,
  /atividades (?:operacionais|de investimento|de financiamento)/i,
  /(?:em|expressos? em) (?:milhares|milh[õo]es|reais)/i,
]

/** Corta o texto para caber na janela do modelo, mantendo as páginas com as demonstrações. */
export function selecionarPaginas(texto: string, maxChars: number): string {
  if (texto.length <= maxChars) return texto
  const paginas = texto.split(QUEBRA_PAGINA)
  if (paginas.length === 1) return texto.slice(0, maxChars)

  const pontos = paginas.map((t) => {
    const numeros = (t.match(/\d{1,3}(?:\.\d{3})+/g) ?? []).length
    return TERMOS.filter((r) => r.test(t)).length * 10 + Math.min(numeros, 60) / 2
  })
  const ordem = paginas.map((_, i) => i).sort((a, b) => pontos[b] - pontos[a] || a - b)
  const escolhidas = new Set<number>()
  let total = 0
  for (const i of ordem) {
    if (total + paginas[i].length + 1 > maxChars) continue
    escolhidas.add(i)
    total += paginas[i].length + 1
  }
  if (escolhidas.size === 0) return paginas[ordem[0]].slice(0, maxChars)
  return paginas.filter((_, i) => escolhidas.has(i)).join(QUEBRA_PAGINA)
}
