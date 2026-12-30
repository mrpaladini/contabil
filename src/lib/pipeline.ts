import { prisma } from "./db"
import { extractPdfText } from "./pdfExtract"
import { extractStructuredData } from "./extraction"
import { saveUploadedPdf } from "./upload"
import { excluirEmpresa } from "./excluir"
import { mergeExtractedYears } from "./merge"
import { computeIndicators } from "./indicators"
import { generateNarrative } from "./narrative"
import { modeloLlm } from "./llm"
import { garantirTraducao } from "./traducao"
import { ErroApp, type Idioma } from "./textos"
import type { ExtractedDocument, QualitativeInfo } from "@/types/financial"

interface UploadedFile {
  originalName: string
  buffer: Buffer
}

export async function processCompanyUpload(files: UploadedFile[], nomeInformado?: string, idioma: Idioma = "pt") {
  if (files.length === 0) {
    throw new ErroApp("erroSemArquivo")
  }

  const company = await prisma.company.create({
    data: { name: nomeInformado?.trim() || "Empresa (processando...)" },
  })

  try {
    const docs: { docId: number; extracted: ExtractedDocument }[] = []

    for (const file of files) {
      const { storedPath } = await saveUploadedPdf(company.id, file.buffer, file.originalName)
      const text = await extractPdfText(file.buffer).catch(() => "")
      const extracted = await extractStructuredData(text)

      const anoAuditado = extracted.anos.find((a) => a.auditado) ?? extracted.anos[0]
      if (!anoAuditado) {
        throw new ErroApp("erroSemDados", { arquivo: file.originalName })
      }

      const doc = await prisma.statementDoc.create({
        data: {
          companyId: company.id,
          fiscalYear: anoAuditado.anoFiscal,
          originalName: file.originalName,
          storedPath,
          extractedText: text,
        },
      })

      docs.push({ docId: doc.id, extracted })
    }

    const merged = mergeExtractedYears(docs)
    if (merged.length === 0) {
      throw new ErroApp("erroNadaExtraido")
    }

    for (const year of merged) {
      const sourceDoc = docs.find((d) => d.docId === year.sourceDocId)
      await prisma.financialYear.upsert({
        where: { companyId_fiscalYear: { companyId: company.id, fiscalYear: year.fiscalYear } },
        create: {
          companyId: company.id,
          fiscalYear: year.fiscalYear,
          auditado: year.auditado,
          balanco: JSON.stringify(year.balanco),
          dre: JSON.stringify(year.dre),
          dfc: JSON.stringify(year.dfc),
          qualitativo: JSON.stringify(sourceDoc?.extracted.qualitativo ?? {}),
          sourceDocId: year.sourceDocId,
        },
        update: {
          auditado: year.auditado,
          balanco: JSON.stringify(year.balanco),
          dre: JSON.stringify(year.dre),
          dfc: JSON.stringify(year.dfc),
          qualitativo: JSON.stringify(sourceDoc?.extracted.qualitativo ?? {}),
          sourceDocId: year.sourceDocId,
        },
      })
    }

    const indicators = computeIndicators(merged)
    const qualitativoList: QualitativeInfo[] = docs.map((d) => d.extracted.qualitativo)

    const empresaExtraida = docs[docs.length - 1]?.extracted
    const companyName = nomeInformado?.trim() || empresaExtraida?.empresaNome || company.name

    const narrative = await generateNarrative(companyName, indicators, qualitativoList)

    await prisma.analysis.create({
      data: {
        companyId: company.id,
        indicators: JSON.stringify(indicators),
        sections: JSON.stringify(narrative),
        modelUsed: await modeloLlm(),
        fiscalYears: JSON.stringify(merged.map((m) => m.fiscalYear)),
      },
    })

    await prisma.company.update({
      where: { id: company.id },
      data: {
        name: companyName,
        cnpj: empresaExtraida?.empresaCnpj ?? undefined,
      },
    })

    // Se a tradução falhar, a análise continua valendo: a tela tenta traduzir de novo ao abrir.
    await garantirTraducao(company.id, idioma).catch((err) => console.error("Tradução do relatório falhou:", err))

    return company.id
  } catch (err) {
    await excluirEmpresa(company.id).catch((e) => console.error("Limpeza da análise que falhou:", e))
    throw err
  }
}
