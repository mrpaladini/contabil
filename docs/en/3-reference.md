[Português](../pt/3-referencia.md) | [Español](../es/3-referencia.md) | **English**

# 3. Reference and demo script

## Screens

| Screen | Address | What it shows |
|---|---|---|
| Analyzed companies | `/` | List of existing analyses |
| New analysis | `/empresas/nova` | Upload of 1 to 10 PDFs, up to 30 MB each, from the same company |
| Report | `/empresas/<number>` | Indicators, charts, report in 7 sections and assistant |
| LLM test | `/api/llm/status?testar=true` | Whether the model responds |

The flags in the top right corner switch the screens, report, assistant and PDF between Portuguese, Spanish and English.

![Report](images/report.png)

## Suggested script for the presentation

Use the fictional financial statements in [`cafe-serra-azul-2025.pdf`](../../exemplos/cafe-serra-azul-2025.pdf).

1. **The document.** Open the PDF and show that it is an ordinary set of financial statements, with tables and notes.
2. **The analysis.** Upload the PDF in **New Analysis**. While it is processed, explain that the text goes only to the LLM in PCAI.
3. **The numbers.** Compare a value in the table with the PDF. The calculations are done by the code, not by the AI.
4. **The report.** Show the verdict and the section on debt.
5. **The assistant.** Ask:
   - `Why did cash fall in 2025?`
   - `How much does the company owe banks, in the short and long term?`
   - `What are the main risks mentioned in the notes?`
   - `What will net income be in 2027?` (the assistant should say the information is not available)
6. **Languages.** Change the flag. The report is translated without altering the numbers.
7. **PDF.** Click **Download PDF**.

![AI assistant](images/assistant.png)

## Limits

- **The AI can make mistakes.** Check the numbers against the original document, especially with scanned PDFs: the OCR may misread digits.
- **Documents in Portuguese.** The OCR in the image reads Portuguese. The screens and the report work in all three languages.
- **Long documents.** If the text does not fit in the model's context window, the application keeps the pages with the financial statements and drops the least relevant ones.
- **No login.** Anyone with the URL can see all the analyses and upload documents.
- **It is not investment advice.**

## Chart values

They are in `chart/analise-balanco/values.yaml` and can be changed in PCAI, under **Configure**.

| Value | Default | What it does |
|---|---|---|
| `llm.baseUrl` | empty | LLM URL, with or without `/v1` |
| `llm.apiKey` | empty | LLM token |
| `llm.model` | empty | Model name. Empty uses the first one in `/v1/models` |
| `llm.thinking` | `"false"` | `"false"` turns off reasoning in Qwen and similar models, for faster answers. Empty does not send the parameter |
| `llm.reasoningEffort` | empty | For models served by Ollama: `"none"` turns off reasoning |
| `llm.contextTokens` | empty | The model's context window. Empty uses the one reported by the endpoint, or 32768 |
| `llm.maxTokens` | `16000` | Limit per response. Never more than 1/3 of the context window |
| `llm.timeoutSeconds` | `900` | Maximum wait for an LLM response |
| `llm.existingSecret` | empty | Existing Secret with the key `LLM_API_KEY`. Replaces `llm.apiKey` |
| `tls.verify` | `true` | `false` accepts an untrusted certificate. Use only for testing |
| `tls.caConfigMap` | empty | ConfigMap with the PCAI root certificate |
| `tls.caKey` | `ezaf-root-ca.crt` | Name of the file inside that ConfigMap |
| `image.repository` | `docker.io/marciopaladini/analise-balanco` | Image, without the tag |
| `image.tag` | `"1.3.0"` | Image version |
| `imagePullSecrets` | `[]` | Credential for a private repository |
| `persistence.enabled` | `true` | `false` loses the analyses every time the pod restarts |
| `persistence.size` | `5Gi` | Disk size |
| `persistence.storageClass` | empty | Storage class. Empty uses the default |
| `ezua.virtualService.endpoint` | `analise-balanco.${DOMAIN_NAME}` | Application address |
| `ezua.virtualService.timeout` | `3600s` | Maximum duration of a request |
| `resources` | up to 2 CPUs and 2 Gi | Container limits |

Next document: [4. Troubleshooting](4-troubleshooting.md).
