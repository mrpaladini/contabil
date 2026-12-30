// Textos das telas, das mensagens de erro e do PDF, sempre na ordem português, espanhol, inglês.
export const IDIOMAS = ["pt", "es", "en"] as const
export type Idioma = (typeof IDIOMAS)[number]

export const LOCALE: Record<Idioma, string> = { pt: "pt-BR", es: "es-ES", en: "en-US" }

export function lerIdioma(valor: unknown): Idioma {
  return IDIOMAS.find((i) => i === valor) ?? "pt"
}

const TEXTOS = {
  titulo: ["Análise de Balanços", "Análisis de Balances", "Financial Statement Analysis"],
  descricao: [
    "Análise financeira automatizada a partir de demonstrações contábeis em PDF",
    "Análisis financiero automatizado a partir de estados contables en PDF",
    "Automated financial analysis from financial statements in PDF",
  ],
  escolherIdioma: ["Idioma", "Idioma", "Language"],
  novaAnalise: ["Nova Análise", "Nuevo Análisis", "New Analysis"],

  empresasAnalisadas: ["Empresas Analisadas", "Empresas Analizadas", "Analyzed Companies"],
  historico: [
    "Histórico de análises de balanço geradas.",
    "Historial de análisis de balance generados.",
    "History of generated financial statement analyses.",
  ],
  nenhumaAnalise: ["Nenhuma análise gerada ainda.", "Aún no se ha generado ningún análisis.", "No analysis generated yet."],
  criarPrimeira: ["Criar primeira análise", "Crear el primer análisis", "Create the first analysis"],
  exercicios: ["Exercícios {anos}", "Ejercicios {anos}", "Fiscal years {anos}"],
  processando: ["Processando...", "Procesando...", "Processing..."],
  empresaProcessando: ["Empresa (processando...)", "Empresa (procesando...)", "Company (processing...)"],
  positivo: ["Positivo", "Positivo", "Positive"],
  atencao: ["Atenção", "Atención", "Caution"],
  negativo: ["Negativo", "Negativo", "Negative"],
  veredito: ["Veredito: {valor}", "Veredicto: {valor}", "Verdict: {valor}"],

  novaAnaliseTexto: [
    "Envie as demonstrações financeiras completas (DCC) em PDF de uma empresa, de 1 ou mais exercícios, e gere automaticamente uma análise de balanço.",
    "Envíe los estados financieros completos en PDF de una empresa, de uno o más ejercicios, y genere automáticamente un análisis de balance.",
    "Upload a company's complete financial statements in PDF, for one or more fiscal years, and automatically generate a financial analysis.",
  ],
  nomeEmpresa: ["Nome da empresa (opcional)", "Nombre de la empresa (opcional)", "Company name (optional)"],
  nomeEmpresaDica: [
    "Se deixar em branco, usamos o nome identificado no PDF",
    "Si lo deja en blanco, usamos el nombre identificado en el PDF",
    "If left blank, we use the name found in the PDF",
  ],
  arquivos: ["Demonstrações financeiras (PDF) *", "Estados financieros (PDF) *", "Financial statements (PDF) *"],
  escolherArquivos: ["Escolher arquivos", "Elegir archivos", "Choose files"],
  nenhumArquivo: ["Nenhum arquivo escolhido", "Ningún archivo elegido", "No file chosen"],
  arquivosDica: [
    "Envie um PDF por ano (ex: 2023, 2024, 2025). Até 10 arquivos, 30MB cada.",
    "Envíe un PDF por año (ej.: 2023, 2024, 2025). Hasta 10 archivos, 30MB cada uno.",
    "Upload one PDF per year (e.g. 2023, 2024, 2025). Up to 10 files, 30MB each.",
  ],
  processandoDocumentos: [
    "Processando documentos e gerando a análise — isso pode levar 1 a 2 minutos por empresa...",
    "Procesando documentos y generando el análisis — puede tardar de 1 a 2 minutos por empresa...",
    "Processing documents and generating the analysis — this may take 1 to 2 minutes per company...",
  ],
  gerarAnalise: ["Gerar Análise", "Generar Análisis", "Generate Analysis"],

  voltar: ["← Voltar", "← Volver", "← Back"],
  baixarPdf: ["⬇ Baixar PDF", "⬇ Descargar PDF", "⬇ Download PDF"],
  nomeArquivo: ["analise", "analisis", "analysis"],
  geradaEm: ["Análise gerada em {data}", "Análisis generado el {data}", "Analysis generated on {data}"],
  traduzindo: [
    "Traduzindo o relatório para o português. Isso é feito só na primeira vez e pode levar cerca de 1 minuto...",
    "Traduciendo el informe al español. Se hace solo la primera vez y puede tardar cerca de 1 minuto...",
    "Translating the report into English. This is done only the first time and may take about 1 minute...",
  ],
  tentarNovamente: ["Tentar novamente", "Intentar de nuevo", "Try again"],

  excluir: ["Excluir", "Eliminar", "Delete"],
  excluirNome: ["Excluir a análise de {nome}", "Eliminar el análisis de {nome}", "Delete the analysis of {nome}"],
  excluirTitulo: ["Excluir esta análise?", "¿Eliminar este análisis?", "Delete this analysis?"],
  excluirTexto: [
    "O relatório, os indicadores e os PDFs enviados serão apagados para todos. Não é possível desfazer.",
    "El informe, los indicadores y los PDF enviados se borrarán para todos. No se puede deshacer.",
    "The report, the indicators and the uploaded PDFs will be deleted for everyone. This cannot be undone.",
  ],
  excluirProcessando: [
    "O que ainda estiver em processamento será interrompido.",
    "Lo que todavía se esté procesando se interrumpirá.",
    "Anything still being processed will be stopped.",
  ],
  excluirConfirmar: ["Excluir análise", "Eliminar análisis", "Delete analysis"],
  selecionarTodas: ["Selecionar todas", "Seleccionar todos", "Select all"],
  selecionarNome: ["Selecionar {nome}", "Seleccionar {nome}", "Select {nome}"],
  excluirSelecionadas: ["Excluir selecionadas ({n})", "Eliminar seleccionados ({n})", "Delete selected ({n})"],
  excluirTituloVarias: ["Excluir {n} análises?", "¿Eliminar {n} análisis?", "Delete {n} analyses?"],
  excluirTextoVarias: [
    "Os relatórios, os indicadores e os PDFs enviados serão apagados para todos. Não é possível desfazer.",
    "Los informes, los indicadores y los PDF enviados se borrarán para todos. No se puede deshacer.",
    "The reports, the indicators and the uploaded PDFs will be deleted for everyone. This cannot be undone.",
  ],
  excluirConfirmarVarias: ["Excluir {n} análises", "Eliminar {n} análisis", "Delete {n} analyses"],
  excluindo: ["Excluindo...", "Eliminando...", "Deleting..."],
  cancelar: ["Cancelar", "Cancelar", "Cancel"],

  receitaLiquida: ["Receita Líquida", "Ingresos Netos", "Net Revenue"],
  lucroBruto: ["Lucro Bruto", "Utilidad Bruta", "Gross Profit"],
  margemBruta: ["Margem Bruta", "Margen Bruto", "Gross Margin"],
  margemLiquida: ["Margem Líquida", "Margen Neto", "Net Margin"],
  patrimonioLiquido: ["Patrimônio Líquido", "Patrimonio Neto", "Shareholders' Equity"],
  liquidezCorrente: ["Liquidez Corrente", "Liquidez Corriente", "Current Ratio"],
  endividamentoPl: ["Endividamento/PL", "Endeudamiento/PN", "Debt/Equity"],
  endividamentoTotalPl: ["Endividamento Total/PL", "Endeudamiento Total/PN", "Total Liabilities/Equity"],
  ebitReportado: ["EBIT Reportado", "EBIT Reportado", "Reported EBIT"],
  ebitAjustado: ["EBIT Ajustado (recorrente)", "EBIT Ajustado (recurrente)", "Adjusted EBIT (recurring)"],
  lucroLiquido: ["Lucro Líquido", "Utilidad Neta", "Net Income"],
  capex: ["Capex", "Capex", "Capex"],
  fcff: ["FCFF Aproximado", "FCFF Aproximado", "Approximate FCFF"],
  indicadoresPorExercicio: ["Indicadores por Exercício", "Indicadores por Ejercicio", "Indicators by Fiscal Year"],
  indicador: ["Indicador", "Indicador", "Indicator"],

  graficoReceita: ["Receita e Lucro Bruto (R$ milhões)", "Ingresos y Utilidad Bruta (R$ millones)", "Revenue and Gross Profit (R$ million)"],
  graficoMargens: ["Evolução de Margens (%)", "Evolución de Márgenes (%)", "Margin Trends (%)"],
  graficoPl: ["Evolução do Patrimônio Líquido (R$ milhões)", "Evolución del Patrimonio Neto (R$ millones)", "Shareholders' Equity Trend (R$ million)"],
  graficoLiquidez: ["Liquidez Corrente e Endividamento", "Liquidez Corriente y Endeudamiento", "Current Ratio and Indebtedness"],
  emMilhoes: ["{nome} (R$ mi)", "{nome} (R$ mill.)", "{nome} (R$ M)"],
  emPercentual: ["{nome} (%)", "{nome} (%)", "{nome} (%)"],
  endividamentoVezes: ["Endividamento Total (x PL)", "Endeudamiento Total (x PN)", "Total Liabilities (x Equity)"],

  secaoVisaoGeral: ["1. Visão Geral e Contexto Operacional", "1. Visión General y Contexto Operacional", "1. Overview and Operating Context"],
  secaoDesempenho: ["2. Evolução do Desempenho Operacional", "2. Evolución del Desempeño Operacional", "2. Operating Performance Trends"],
  secaoSaude: ["3. Saúde Financeira e Patrimônio Líquido", "3. Salud Financiera y Patrimonio Neto", "3. Financial Health and Shareholders' Equity"],
  secaoQualidade: ["4. Qualidade do Lucro e Ajustes Não-Caixa", "4. Calidad de la Utilidad y Ajustes No Monetarios", "4. Earnings Quality and Non-Cash Adjustments"],
  secaoEndividamento: ["5. Endividamento e Liquidez", "5. Endeudamiento y Liquidez", "5. Indebtedness and Liquidity"],
  secaoCaixa: ["6. Fluxo de Caixa e Investimentos", "6. Flujo de Caja e Inversiones", "6. Cash Flow and Investments"],
  secaoConclusao: ["7. Conclusão e Viabilidade", "7. Conclusión y Viabilidad", "7. Conclusion and Viability"],

  assistente: ["Assistente de IA", "Asistente de IA", "AI Assistant"],
  assistenteTexto: [
    "Tire dúvidas sobre esta análise — o assistente responde com base nos indicadores e nas demonstrações financeiras desta empresa.",
    "Resuelva sus dudas sobre este análisis — el asistente responde con base en los indicadores y los estados financieros de esta empresa.",
    "Ask questions about this analysis — the assistant answers based on this company's indicators and financial statements.",
  ],
  voce: ["Você", "Usted", "You"],
  assistenteNome: ["Assistente", "Asistente", "Assistant"],
  pensando: ["Pensando...", "Pensando...", "Thinking..."],
  perguntaExemplo: [
    "Ex: Por que a liquidez corrente caiu em 2025?",
    "Ej.: ¿Por qué cayó la liquidez corriente en 2025?",
    "E.g. Why did the current ratio fall in 2025?",
  ],
  enviar: ["Enviar", "Enviar", "Send"],

  erroInesperado: [
    "Erro inesperado. Tente novamente ou veja o log da aplicação.",
    "Error inesperado. Inténtelo de nuevo o consulte el registro de la aplicación.",
    "Unexpected error. Try again or check the application log.",
  ],
  erroAssistente: ["Erro ao consultar o assistente.", "Error al consultar al asistente.", "Error querying the assistant."],
  erroTraducao: [
    "Não foi possível traduzir o relatório sem alterar os números. Ele aparece abaixo no idioma original.",
    "No fue posible traducir el informe sin alterar los números. Aparece abajo en el idioma original.",
    "The report could not be translated without changing its numbers. It is shown below in the original language.",
  ],
  erroId: ["ID inválido", "ID no válido", "Invalid ID"],
  erroPergunta: ["Envie uma pergunta.", "Envíe una pregunta.", "Enter a question."],
  erroEmpresa: ["Empresa não encontrada.", "Empresa no encontrada.", "Company not found."],
  erroAnalise: ["Análise não encontrada", "Análisis no encontrado", "Analysis not found"],
  erroSemArquivo: ["Selecione ao menos um arquivo PDF.", "Seleccione al menos un archivo PDF.", "Select at least one PDF file."],
  erroMuitosArquivos: ["Envie no máximo {max} arquivos por vez.", "Envíe como máximo {max} archivos a la vez.", "Upload at most {max} files at a time."],
  erroNaoPdf: ['"{arquivo}" não é um PDF válido.', '"{arquivo}" no es un PDF válido.', '"{arquivo}" is not a valid PDF.'],
  erroTamanho: ['"{arquivo}" excede o limite de {max}MB.', '"{arquivo}" supera el límite de {max}MB.', '"{arquivo}" exceeds the {max}MB limit.'],
  erroSemTexto: [
    "Não foi possível ler texto neste PDF, nem com reconhecimento de caracteres (OCR). Envie uma versão mais nítida.",
    "No fue posible leer texto en este PDF, ni con reconocimiento de caracteres (OCR). Envíe una versión más nítida.",
    "No text could be read from this PDF, even with character recognition (OCR). Upload a sharper version.",
  ],
  erroSemDados: [
    'Não foi possível identificar dados financeiros em "{arquivo}". Confirme que é uma demonstração financeira (balanço, DRE, DFC) legível e tente novamente.',
    'No fue posible identificar datos financieros en "{arquivo}". Confirme que es un estado financiero (balance, resultados, flujo de caja) legible e inténtelo de nuevo.',
    'No financial data could be identified in "{arquivo}". Make sure it is a readable financial statement (balance sheet, income statement, cash flow) and try again.',
  ],
  erroNadaExtraido: [
    "Nenhum dado financeiro pôde ser extraído dos documentos enviados.",
    "No se pudo extraer ningún dato financiero de los documentos enviados.",
    "No financial data could be extracted from the uploaded documents.",
  ],
  erroNarrativa: [
    "A narrativa gerada ficou incompleta (campos ausentes: {campos}). Tente novamente.",
    "El informe generado quedó incompleto (campos ausentes: {campos}). Inténtelo de nuevo.",
    "The generated report is incomplete (missing fields: {campos}). Try again.",
  ],

  llmSemUrl: [
    "A LLM não está configurada. Informe a URL do endpoint (LLM_BASE_URL).",
    "El LLM no está configurado. Indique la URL del endpoint (LLM_BASE_URL).",
    "The LLM is not configured. Set the endpoint URL (LLM_BASE_URL).",
  ],
  llmHttp: ["A LLM respondeu com HTTP {status}. {dica}", "El LLM respondió con HTTP {status}. {dica}", "The LLM responded with HTTP {status}. {dica}"],
  llmDemorou: [
    "A LLM demorou mais de {segundos} segundos para responder. Tente novamente.",
    "El LLM tardó más de {segundos} segundos en responder. Inténtelo de nuevo.",
    "The LLM took more than {segundos} seconds to respond. Try again.",
  ],
  llmInacessivel: [
    "Não foi possível falar com a LLM em {url}. Detalhe: {causa}",
    "No fue posible conectar con el LLM en {url}. Detalle: {causa}",
    "Could not reach the LLM at {url}. Detail: {causa}",
  ],
  llmSemModelo: [
    "O endpoint da LLM não listou nenhum modelo. Informe LLM_MODEL.",
    "El endpoint del LLM no listó ningún modelo. Indique LLM_MODEL.",
    "The LLM endpoint listed no models. Set LLM_MODEL.",
  ],
  llmInterrompida: [
    "A LLM interrompeu a resposta com um erro. Veja o log da aplicação.",
    "El LLM interrumpió la respuesta con un error. Consulte el registro de la aplicación.",
    "The LLM interrupted the response with an error. Check the application log.",
  ],
  llmSemResposta: ["O assistente não retornou uma resposta.", "El asistente no devolvió una respuesta.", "The assistant did not return an answer."],
  llmCortada: [
    "A resposta da LLM foi cortada pelo limite de tokens. Aumente LLM_MAX_TOKENS ou use um modelo com contexto maior.",
    "La respuesta del LLM fue cortada por el límite de tokens. Aumente LLM_MAX_TOKENS o use un modelo con mayor contexto.",
    "The LLM response was cut off by the token limit. Increase LLM_MAX_TOKENS or use a model with a larger context.",
  ],
  llmFormato: [
    "A LLM não devolveu os dados no formato esperado. Tente novamente ou use outro modelo.",
    "El LLM no devolvió los datos en el formato esperado. Inténtelo de nuevo o use otro modelo.",
    "The LLM did not return the data in the expected format. Try again or use another model.",
  ],
  dica401: ["Token ausente ou inválido.", "Token ausente o no válido.", "Missing or invalid token."],
  dica403: ["O token não tem acesso a este modelo.", "El token no tiene acceso a este modelo.", "The token has no access to this model."],
  dica404: ["Verifique a URL e o nome do modelo.", "Verifique la URL y el nombre del modelo.", "Check the URL and the model name."],
  dica429: ["Limite de uso atingido. Tente novamente em instantes.", "Límite de uso alcanzado. Inténtelo de nuevo en unos instantes.", "Usage limit reached. Try again shortly."],
  dicaContexto: [
    "O texto excede a janela de contexto do modelo.",
    "El texto supera la ventana de contexto del modelo.",
    "The text exceeds the model's context window.",
  ],
  dicaLog: ["Veja o log da aplicação.", "Consulte el registro de la aplicación.", "Check the application log."],
} satisfies Record<string, readonly [string, string, string]>

export type Chave = keyof typeof TEXTOS
export type Valores = Record<string, string | number>

export function texto(idioma: Idioma, chave: Chave, valores: Valores = {}): string {
  return TEXTOS[chave][IDIOMAS.indexOf(idioma)].replace(/\{(\w+)\}/g, (_, k) => {
    const valor = String(valores[k] ?? "")
    return k === "dica" && valor in TEXTOS ? texto(idioma, valor as Chave) : valor
  })
}

/** Erro cuja mensagem pode ser mostrada à pessoa, no idioma dela. */
export class ErroApp extends Error {
  constructor(readonly chave: Chave, readonly valores: Valores = {}) {
    super(texto("pt", chave, valores))
  }
}

export function mensagemErro(err: unknown, idioma: Idioma): string {
  if (err instanceof ErroApp) return texto(idioma, err.chave, err.valores)
  console.error(err)
  return texto(idioma, "erroInesperado")
}
