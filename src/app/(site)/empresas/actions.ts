"use server"

import { excluirEmpresa } from "@/lib/excluir"
import { idiomaAtual } from "@/lib/idioma"
import { mensagemErro, texto } from "@/lib/textos"

export async function excluirAnalise(companyId: number): Promise<{ error?: string }> {
  const idioma = await idiomaAtual()
  // O valor vem do navegador e compõe o caminho da pasta: só aceita um id de verdade.
  if (!Number.isSafeInteger(companyId) || companyId <= 0) return { error: texto(idioma, "erroId") }
  try {
    await excluirEmpresa(companyId)
    return {}
  } catch (err) {
    return { error: mensagemErro(err, idioma) }
  }
}
