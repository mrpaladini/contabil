**Português** | [Español](README.es.md) | [English](README.en.md)

# Análise de Balanços com IA no HPE Private Cloud AI (PCAI)

Aplicação de demonstração que lê demonstrações financeiras em PDF, calcula os indicadores, escreve um relatório e responde
perguntas sobre a empresa, com um LLM hospedado no PCAI. Tudo roda em **um único container**: telas, API, banco SQLite,
leitura de PDF digitalizado (OCR) e exportação em PDF.

Este repositório também é um **workshop**: ele leva você de um Ubuntu Server 24.04 recém-instalado até a aplicação rodando no PCAI.

```
Ubuntu 24.04  →  Docker  →  imagem  →  Docker Hub  →  pacote Helm (.tgz)  →  Import Framework do PCAI  →  Configure
```

![Relatório gerado pela aplicação](docs/pt/imagens/relatorio.png)

## Por onde começar

| Documento | Para quê |
|---|---|
| [1. Procedimento completo](docs/pt/1-procedimento.md) | Passo a passo, do servidor vazio até a aplicação aberta no PCAI. **Comece aqui.** |
| [2. Como a imagem e o chart foram feitos](docs/pt/2-como-o-chart-foi-feito.md) | Explica cada arquivo, para você adaptar outra aplicação ao PCAI |
| [3. Referência e roteiro da demo](docs/pt/3-referencia.md) | Valores do chart, telas e perguntas para apresentar |
| [4. Solução de problemas](docs/pt/4-solucao-de-problemas.md) | Sintomas, causas prováveis e correções |

Só quer ver a aplicação funcionando? Importe [`pacote-pronto/analise-balanco-0.3.0.tgz`](pacote-pronto/) a partir da
[etapa 7 do procedimento](docs/pt/1-procedimento.md#etapa-7-importar-no-pcai). Ele usa a imagem pública já publicada.

## O que há no repositório

```
src/                     código da aplicação (Next.js e TypeScript)
prisma/                  estrutura do banco de dados
Dockerfile               receita da imagem
chart/analise-balanco/   chart Helm, usado para gerar o pacote
pacote-pronto/           pacote Helm de exemplo, já gerado
exemplos/                balanço de uma empresa fictícia, para testar
docs/                    documentação em português (pt), espanhol (es) e inglês (en)
```

## Avisos

- É uma **demonstração**: não tem login, e quem tiver a URL vê as análises. Pense nisso antes de enviar balanços reais.
- A IA pode errar. Confira os números com o documento original antes de tomar qualquer decisão.
- Nunca grave o token do LLM no repositório. Ele é informado no PCAI, em **Configure**.
