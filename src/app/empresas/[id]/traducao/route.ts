import { NextRequest, NextResponse } from "next/server"
import { garantirTraducao } from "@/lib/traducao"
import { lerIdioma, mensagemErro, texto } from "@/lib/textos"

export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const companyId = Number((await params).id)
  const idioma = lerIdioma((await request.json().catch(() => null))?.idioma)
  if (Number.isNaN(companyId)) {
    return NextResponse.json({ error: texto(idioma, "erroId") }, { status: 400 })
  }
  try {
    await garantirTraducao(companyId, idioma)
    return NextResponse.json({ ok: true })
  } catch (err) {
    return NextResponse.json({ error: mensagemErro(err, idioma) }, { status: 502 })
  }
}
