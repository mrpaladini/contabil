import { rm } from "fs/promises"
import { prisma } from "./db"
import { pastaDaEmpresa } from "./upload"

/** Apaga a empresa com tudo o que é dela: análises, traduções, dados extraídos e PDFs enviados. */
export async function excluirEmpresa(companyId: number): Promise<void> {
  // As demais tabelas são apagadas em cascata. deleteMany não falha se outra pessoa já excluiu.
  await prisma.company.deleteMany({ where: { id: companyId } })
  await rm(pastaDaEmpresa(companyId), { recursive: true, force: true })
}
