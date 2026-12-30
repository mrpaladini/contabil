"use server"

import { idiomaAtual } from "@/lib/idioma"
import { processCompanyUpload } from "@/lib/pipeline"
import { ErroApp, mensagemErro } from "@/lib/textos"

type ActionResult =
  | { success: true; companyId: number }
  | { success: false; error: string }

const MAX_FILES = 10
const MAX_SIZE_MB = 30

export async function criarAnalise(formData: FormData): Promise<ActionResult> {
  const idioma = await idiomaAtual()
  try {
    const nome = String(formData.get("nome") ?? "")
    const fileEntries = formData.getAll("files").filter((f): f is File => f instanceof File && f.size > 0)

    if (fileEntries.length === 0) {
      throw new ErroApp("erroSemArquivo")
    }
    if (fileEntries.length > MAX_FILES) {
      throw new ErroApp("erroMuitosArquivos", { max: MAX_FILES })
    }

    const files = []
    for (const file of fileEntries) {
      if (!file.name.toLowerCase().endsWith(".pdf")) {
        throw new ErroApp("erroNaoPdf", { arquivo: file.name })
      }
      if (file.size > MAX_SIZE_MB * 1024 * 1024) {
        throw new ErroApp("erroTamanho", { arquivo: file.name, max: MAX_SIZE_MB })
      }
      const buffer = Buffer.from(await file.arrayBuffer())
      files.push({ originalName: file.name, buffer })
    }

    const companyId = await processCompanyUpload(files, nome, idioma)
    return { success: true, companyId }
  } catch (err) {
    return { success: false, error: mensagemErro(err, idioma) }
  }
}
