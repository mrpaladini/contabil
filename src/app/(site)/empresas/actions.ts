"use server"

import { excluirEmpresa } from "@/lib/excluir"
import { idiomaAtual } from "@/lib/idioma"
import { mensagemErro, texto } from "@/lib/textos"

export async function excluirAnalises(ids: number[]): Promise<{ error?: string }> {
  const idioma = await idiomaAtual()
  // Os valores vêm do navegador e compõem o caminho da pasta: só aceita ids de verdade.
  if (!Array.isArray(ids) || ids.length === 0 || !ids.every((id) => Number.isSafeInteger(id) && id > 0)) {
    return { error: texto(idioma, "erroId") }
  }
  try {
    for (const id of ids) await excluirEmpresa(id)
    return {}
  } catch (err) {
    return { error: mensagemErro(err, idioma) }
  }
}
