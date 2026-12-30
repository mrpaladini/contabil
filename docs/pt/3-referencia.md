**Português** | [Español](../es/3-referencia.md) | [English](../en/3-reference.md)

# 3. Referência e roteiro da demo

## Telas

| Tela | Endereço | O que mostra |
|---|---|---|
| Empresas analisadas | `/` | Lista das análises já feitas |
| Nova análise | `/empresas/nova` | Envio de 1 a 10 PDFs, de até 30 MB cada, da mesma empresa |
| Relatório | `/empresas/<número>` | Indicadores, gráficos, relatório em 7 seções e assistente |
| Teste do LLM | `/api/llm/status?testar=true` | Se o modelo responde |

As bandeiras no canto superior direito trocam telas, relatório, assistente e PDF entre português, espanhol e inglês.

![Relatório](imagens/relatorio.png)

## Roteiro sugerido para a apresentação

Use o balanço fictício [`cafe-serra-azul-2025.pdf`](../../exemplos/cafe-serra-azul-2025.pdf).

1. **O documento.** Abra o PDF e mostre que é um balanço comum, com tabelas e notas explicativas.
2. **A análise.** Envie o PDF em **Nova Análise**. Enquanto ele é processado, explique que o texto vai só para o LLM do PCAI.
3. **Os números.** Compare um valor da tabela com o PDF. Os cálculos são feitos pelo código, não pela IA.
4. **O relatório.** Mostre o veredito e a seção de endividamento.
5. **O assistente.** Pergunte:
   - `Por que o caixa caiu em 2025?`
   - `Quanto a empresa deve a bancos, no curto e no longo prazo?`
   - `Quais são os principais riscos citados nas notas?`
   - `Qual será o lucro de 2027?` (o assistente deve dizer que a informação não está disponível)
6. **Idiomas.** Troque a bandeira. O relatório é traduzido sem alterar os números.
7. **PDF.** Clique em **Baixar PDF**.

![Assistente de IA](imagens/assistente.png)

## Limites

- **A IA pode errar.** Confira os números com o documento original, principalmente em PDFs digitalizados: o OCR pode trocar dígitos.
- **Documentos em português.** O OCR da imagem lê português. As telas e o relatório funcionam nos três idiomas.
- **Documentos longos.** Se o texto não couber na janela de contexto do modelo, a aplicação mantém as páginas com as demonstrações e descarta as menos relevantes.
- **Sem login.** Quem tiver a URL vê todas as análises e pode enviar documentos.
- **Não é recomendação de investimento.**

## Valores do chart

Ficam em `chart/analise-balanco/values.yaml` e podem ser alterados no PCAI, em **Configure**.

| Valor | Padrão | Para que serve |
|---|---|---|
| `llm.baseUrl` | vazio | URL do LLM, com ou sem `/v1` |
| `llm.apiKey` | vazio | Token do LLM |
| `llm.model` | vazio | Nome do modelo. Vazio usa o primeiro de `/v1/models` |
| `llm.thinking` | `"false"` | `"false"` desliga o raciocínio do Qwen e similares, para respostas mais rápidas. Vazio não envia o parâmetro |
| `llm.reasoningEffort` | vazio | Para modelos servidos por Ollama: `"none"` desliga o raciocínio |
| `llm.contextTokens` | vazio | Janela de contexto do modelo. Vazio usa a informada pelo endpoint, ou 32768 |
| `llm.maxTokens` | `16000` | Limite por resposta. Nunca passa de 1/3 da janela de contexto |
| `llm.timeoutSeconds` | `900` | Espera máxima por resposta do LLM |
| `llm.existingSecret` | vazio | Secret já existente com a chave `LLM_API_KEY`. Substitui `llm.apiKey` |
| `tls.verify` | `true` | `false` aceita certificado não confiável. Use só em testes |
| `tls.caConfigMap` | vazio | ConfigMap com o certificado raiz do PCAI |
| `tls.caKey` | `ezaf-root-ca.crt` | Nome do arquivo dentro desse ConfigMap |
| `image.repository` | `docker.io/marciopaladini/analise-balanco` | Imagem, sem a tag |
| `image.tag` | `"1.3.0"` | Versão da imagem |
| `imagePullSecrets` | `[]` | Credencial para repositório privado |
| `persistence.enabled` | `true` | `false` perde as análises sempre que o pod reinicia |
| `persistence.size` | `5Gi` | Tamanho do disco |
| `persistence.storageClass` | vazio | Classe de armazenamento. Vazio usa a padrão |
| `ezua.virtualService.endpoint` | `analise-balanco.${DOMAIN_NAME}` | Endereço da aplicação |
| `ezua.virtualService.timeout` | `3600s` | Duração máxima de uma requisição |
| `resources` | até 2 CPUs e 2 Gi | Limites do container |

Próximo documento: [4. Solução de problemas](4-solucao-de-problemas.md).
