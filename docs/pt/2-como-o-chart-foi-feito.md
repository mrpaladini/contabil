**Português** | [Español](../es/2-como-se-hizo-el-chart.md) | [English](../en/2-how-the-chart-was-built.md)

# 2. Como a imagem e o chart foram feitos

Este documento explica as decisões por trás da imagem e do chart, para você adaptar **outra** aplicação ao PCAI.
Para apenas instalar a aplicação, basta o [procedimento](1-procedimento.md).

## O caminho de uma análise

```
navegador
   │  https://analise-balanco.<domínio>
   ▼
gateway Istio do PCAI          já existe no PCAI
   │
   ▼
VirtualService                 templates/ezua/virtualService.yaml
   │
   ▼
Service                        templates/service.yaml
   │
   ▼
Pod com o container            templates/deployment.yaml
   │   1. extrai o texto do PDF (com OCR nas páginas digitalizadas)
   │   2. o LLM transcreve os valores; o código converte as unidades
   │   3. o código calcula os indicadores, sem IA
   │   4. o LLM escreve o relatório com os indicadores prontos
   ▼
LLM no PCAI                    URL e token vindos de values.yaml e do Secret
```

Os cálculos ficam no código porque modelos de linguagem erram contas. Na tradução do relatório, os números também não passam pelo modelo.

## Passo 1: preparar a aplicação

| Requisito | Como ficou na aplicação |
|---|---|
| Configuração por variáveis de ambiente | `src/lib/llm.ts` lê `LLM_BASE_URL`, `LLM_API_KEY`, `LLM_MODEL` e outras |
| API de LLM no padrão OpenAI | Usa `/v1/chat/completions` e `/v1/models` |
| Endereço para o Kubernetes saber se ela está viva | `GET /api/health` |
| Forma de testar o LLM sem ver o token | `GET /api/llm/status?testar=true` |
| Gravar só em pastas conhecidas | O banco e os PDFs ficam em `/data` |

## Passo 2: o Dockerfile

O [Dockerfile](../../Dockerfile) tem quatro estágios. Só o último vira a imagem final; os outros servem para compilar.

| Trecho | Motivo |
|---|---|
| Estágio `deps` | Instala as bibliotecas. Só é refeito quando `package-lock.json` ou o banco mudam |
| Estágio `prod` | Remove as bibliotecas usadas apenas para compilar |
| Estágio `build` | Compila a aplicação |
| `poppler-utils` e `tesseract-ocr-por` | Extraem o texto do PDF e leem páginas digitalizadas em português |
| `playwright ... install --only-shell chromium` | Navegador sem interface, usado para exportar o relatório em PDF |
| `chown 1000:1000 /data` | O usuário sem privilégios precisa gravar o banco |
| `USER 1000` | O container não roda como root |
| `CMD` com `migrate deploy` | Cria ou atualiza as tabelas antes de iniciar |

O [.dockerignore](../../.dockerignore) ignora tudo, menos os arquivos listados. Assim nenhum `.env`, banco ou PDF entra na imagem por engano.

## Passo 3: a estrutura do chart

```
chart/analise-balanco/
  Chart.yaml                  nome e versões
  values.yaml                 tudo o que o usuário pode alterar
  .helmignore                 arquivos que não entram no pacote
  templates/
    _helpers.tpl              nomes e etiquetas usados pelos outros arquivos
    deployment.yaml           roda o container
    service.yaml              endereço interno
    secret.yaml               guarda o token do LLM
    pvc.yaml                  disco permanente
    NOTES.txt                 mensagem após a instalação
    ezua/virtualService.yaml  endereço externo no PCAI
```

O Helm junta os `templates` com o `values.yaml`. Por exemplo, `{{ .Values.image.tag }}` em um template vira o valor
de `image.tag`. É por isso que dá para configurar o LLM no PCAI sem gerar outro pacote.

### Chart.yaml

- `version` é a versão do **chart**. Aumente-a a cada mudança no chart.
- `appVersion` é a versão da **aplicação**. Ela vira a tag da imagem quando `image.tag` está vazio.

### values.yaml

Além do comum em qualquer chart, há a seção que o PCAI usa:

```yaml
ezua:
  domainName: "${DOMAIN_NAME}"
  autoHelm: false
  virtualService:
    endpoint: "analise-balanco.${DOMAIN_NAME}"
    istioGateway: "istio-system/ezaf-gateway"
    timeout: 3600s
```

O PCAI troca `${DOMAIN_NAME}` pelo domínio do ambiente e usa `endpoint` como endereço da aplicação.

### deployment.yaml

- **Uma réplica**, com `strategy: Recreate`: o banco é um arquivo SQLite e não pode ter dois pods gravando ao mesmo tempo.
- **Etiquetas `hpe-ezua/type` e `hpe-ezua/app`** no Deployment e nos pods: com elas, o PCAI acompanha o status da aplicação. Sem elas, o status pode ficar **Unknown**.
- **`checksum/llm`**: muda quando o token muda, o que faz o pod reiniciar com o token novo.
- **Segurança**: sem root, sem privilégios extras e com o sistema de arquivos somente leitura. Só `/data`, `/tmp` e o cache da aplicação aceitam gravação.
- **`readinessProbe` e `livenessProbe`** chamam `/api/health`. A primeira libera o tráfego; a segunda reinicia o container travado. Nenhuma depende do LLM, então a aplicação fica **Ready** mesmo antes de o modelo ser configurado.

### secret.yaml

Guarda `llm.apiKey` em um Secret, em vez de deixá-la à vista no Deployment. Quem abrir **Configure** no PCAI ainda verá o valor
digitado. Para evitar isso, crie o Secret por fora, com a chave `LLM_API_KEY`, e informe o nome dele em `llm.existingSecret`.

### pvc.yaml

Pede ao PCAI um disco de 5 Gi, montado em `/data`. É ele que mantém as análises quando o pod reinicia, inclusive após um **Configure**.

### ezua/virtualService.yaml

Publica a aplicação no gateway do PCAI. Sem ele, a aplicação roda, mas não tem endereço externo.
O `timeout` é alto (3600 s) porque gerar uma análise é uma única requisição, que dura até o LLM terminar.

## Passo 4: validar

| Comando | O que verifica |
|---|---|
| `helm lint` | Estrutura e sintaxe do chart |
| `helm template` | Resultado final, sem instalar |
| `helm package` | Gera o `.tgz` |

A [etapa 6 do procedimento](1-procedimento.md#etapa-6-gerar-o-pacote-helm) mostra os comandos completos.

## Adaptar para outra aplicação

1. Copie `chart/analise-balanco` com o nome da nova aplicação.
2. Troque `analise-balanco` pelo novo nome em `Chart.yaml`, `values.yaml` e em **todos** os templates, inclusive `_helpers.tpl`.
3. Ajuste `image.repository`, `image.tag` e a porta: `containerPort` em `deployment.yaml` e `service.port` em `values.yaml`.
4. Ajuste as variáveis de ambiente em `deployment.yaml` para as que a sua aplicação lê.
5. Aponte as duas probes para um endereço que a sua aplicação responda.
6. Mantenha as etiquetas `hpe-ezua` e o `ezua/virtualService.yaml`.
7. Reveja `resources`: esta aplicação usa até 2 CPUs e 2 Gi, por causa do OCR e da exportação em PDF.
8. Rode `helm lint` e `helm template` antes de gerar o pacote.

Próximo documento: [3. Referência e roteiro da demo](3-referencia.md).
