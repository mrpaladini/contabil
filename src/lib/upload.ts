import { randomUUID } from "crypto"
import { mkdir, writeFile } from "fs/promises"
import path from "path"
import { fileTypeFromBuffer } from "file-type"
import { ErroApp } from "./textos"

const UPLOAD_DIR = process.env.UPLOAD_DIR || "./uploads"

export async function saveUploadedPdf(companyId: number, buffer: Buffer, originalName: string) {
  const type = await fileTypeFromBuffer(buffer)
  if (!type || type.mime !== "application/pdf") {
    throw new ErroApp("erroNaoPdf", { arquivo: originalName })
  }

  const dir = path.join(UPLOAD_DIR, String(companyId))
  await mkdir(dir, { recursive: true })

  const storedName = `${randomUUID()}.pdf`
  const storedPath = path.join(dir, storedName)
  await writeFile(storedPath, buffer)

  return { storedPath }
}
