import { NextRequest, NextResponse } from "next/server"
import { chromium } from "playwright"
import { getLatestAnalysis } from "@/lib/getAnalysis"
import { lerIdioma, mensagemErro, texto } from "@/lib/textos"
import { garantirTraducao } from "@/lib/traducao"

export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const idioma = lerIdioma(request.cookies.get("idioma")?.value)
  const { id } = await params
  const companyId = Number(id)
  if (Number.isNaN(companyId)) {
    return NextResponse.json({ error: texto(idioma, "erroId") }, { status: 400 })
  }

  const data = await getLatestAnalysis(companyId, idioma)
  if (!data) {
    return NextResponse.json({ error: texto(idioma, "erroAnalise") }, { status: 404 })
  }

  if (!data.traduzido) {
    try {
      await garantirTraducao(companyId, idioma)
    } catch (err) {
      return NextResponse.json({ error: mensagemErro(err, idioma) }, { status: 502 })
    }
  }

  const browser = await chromium.launch({
    // Em container sem privilégios o sandbox do Chromium não funciona; ele só abre a própria aplicação.
    args: process.env.CHROMIUM_NO_SANDBOX === "true" ? ["--no-sandbox", "--disable-dev-shm-usage"] : [],
  })
  try {
    // Mesma largura da área impressa (A4 menos as margens): os gráficos medem o espaço ao abrir a
    // página e não se ajustam na impressão. Sem animação, o PDF não sai com os gráficos pela metade.
    const page = await browser.newPage({ viewport: { width: 703, height: 1600 }, reducedMotion: "reduce" })
    await page.emulateMedia({ media: "print", reducedMotion: "reduce" })
    const printUrl = new URL(`/empresas/${companyId}/print`, process.env.INTERNAL_BASE_URL || request.nextUrl.origin)
    await page.context().addCookies([{ name: "idioma", value: idioma, url: printUrl.origin }])
    await page.goto(printUrl.toString(), { waitUntil: "networkidle" })
    await page.waitForSelector("#analysis-report svg", { timeout: 10_000 }).catch(() => {})

    const pdfBuffer = await page.pdf({
      format: "A4",
      printBackground: true,
      margin: { top: "16mm", bottom: "16mm", left: "12mm", right: "12mm" },
    })

    const safeName = data.company.name.replace(/[^a-zA-Z0-9À-ÿ -]/g, "").trim() || "empresa"

    return new NextResponse(new Uint8Array(pdfBuffer), {
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="${texto(idioma, "nomeArquivo")}-${safeName}.pdf"`,
      },
    })
  } finally {
    await browser.close()
  }
}
