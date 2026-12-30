**Português** | [Español](../es/4-solucion-de-problemas.md) | [English](../en/4-troubleshooting.md)

# 4. Solução de problemas

## No servidor Ubuntu

| Sintoma | Causa provável | O que fazer |
|---|---|---|
| `permission denied while trying to connect to the Docker daemon socket` | Seu acesso ainda não tem o grupo `docker` | Saia com `exit` e entre de novo por SSH. `id` deve listar `docker` |
| `Cannot connect to the Docker daemon` | O serviço está parado | `sudo systemctl enable --now docker` e `sudo systemctl status docker` |
| `Unable to locate package docker-ce` | O repositório não foi adicionado | Refaça os passos 2.2 e 2.3 e rode `sudo apt update` |
| `Could not get lock /var/lib/dpkg/lock-frontend` | O Ubuntu está se atualizando sozinho | Espere alguns minutos e tente de novo |
| `no space left on device` | Disco cheio | Refaça o passo 1.5. Para liberar espaço: `docker builder prune -f` |
| O build para sem mensagem clara ou mostra `Killed` | Falta de memória | Confira com `free -h`. Use um servidor com 8 GB |
| `failed to read dockerfile` | Terminal na pasta errada | `cd ~/contabil` |
| `port is already allocated` | A porta 3100 está em uso | Use `-p 3101:3100` e abra a porta 3101 |
| `The container name "/analise" is already in use` | O teste anterior ainda existe | `docker rm -f analise` |
| O navegador não abre `http://IP_DO_SERVIDOR:3100` | Firewall da rede ou da nuvem, ou container parado | Teste no servidor com `curl http://localhost:3100/api/health`. Se responder, libere a porta 3100 na rede |
| A página não abre e o `curl` também falha | A aplicação não iniciou | `docker logs analise` |
| `denied: requested access to the resource is denied` no push | Sem login, ou nome de usuário errado na imagem | Rode `docker login` e confira o nome usado em `-t` |
| `invalid reference format` | Maiúsculas no nome da imagem, ou `SEU_USUARIO` não foi trocado | Use só letras minúsculas, sem espaços |
| `toomanyrequests` ao baixar imagens | Limite de downloads do Docker Hub | Rode `docker login` e tente de novo |
| `Chart.yaml file is missing` no Helm | Pasta não encontrada pelo Docker | Rode a partir de `~/contabil` |
| Erro de `parse` ou `YAML` no Helm | Espaços alterados em `values.yaml` | Compare com o original: `git diff chart/analise-balanco/values.yaml` |

## Servidor atrás de proxy

Troque `http://PROXY:PORTA` pelo endereço do proxy da sua empresa. São três configurações, porque cada programa lê a sua.

**1. Para o `apt`:**

```bash
sudo tee /etc/apt/apt.conf.d/95proxy > /dev/null <<'EOF'
Acquire::http::Proxy "http://PROXY:PORTA";
Acquire::https::Proxy "http://PROXY:PORTA";
EOF
```

**2. Para o `curl` e o `git`**, no acesso atual:

```bash
export http_proxy=http://PROXY:PORTA https_proxy=http://PROXY:PORTA no_proxy=localhost,127.0.0.1
```

Nos comandos com `sudo curl`, use `sudo -E curl`, para que o `sudo` mantenha essas variáveis.

**3. Para o Docker**, depois da etapa 2. O primeiro arquivo vale para baixar e enviar imagens; o segundo, para o `docker build`.
Se algum dos dois já existir, edite-o em vez de substituí-lo.

```bash
sudo tee /etc/docker/daemon.json > /dev/null <<'EOF'
{
  "proxies": {
    "http-proxy": "http://PROXY:PORTA",
    "https-proxy": "http://PROXY:PORTA",
    "no-proxy": "localhost,127.0.0.1"
  }
}
EOF
sudo systemctl restart docker
```

```bash
mkdir -p ~/.docker
tee ~/.docker/config.json > /dev/null <<'EOF'
{
  "proxies": {
    "default": {
      "httpProxy": "http://PROXY:PORTA",
      "httpsProxy": "http://PROXY:PORTA",
      "noProxy": "localhost,127.0.0.1"
    }
  }
}
EOF
```

Se aparecerem erros de certificado, o proxy inspeciona o tráfego. Peça à equipe de rede que libere os endereços do Docker, do GitHub, do npm e do Playwright.

## Na importação

| Sintoma | Causa provável | O que fazer |
|---|---|---|
| **Import Framework** não aparece | Usuário sem perfil de administrador | Peça o acesso ao administrador do PCAI |
| A versão do chart já existe | A mesma `version` foi enviada antes | Aumente `version` em `Chart.yaml` e gere outro pacote |
| Status em erro ou que não chega a **Ready** | Muitas vezes a imagem não foi baixada (`ImagePullBackOff`) | Confira `image.repository` e `image.tag`, e se a tag abre no Docker Hub em janela anônima |
| Imagem correta, mas não baixa | O PCAI não tem saída para a internet ou o Docker Hub limitou os downloads | Fale com o administrador. A imagem pode ficar em um registro interno; mude `image.repository` |
| Pod parado em `Pending` | Disco não criado, ou falta de CPU e memória | Peça ao administrador uma classe de armazenamento e informe-a em `persistence.storageClass` |
| Erro `exec format error` | Imagem criada para outra arquitetura | Refaça a etapa 4 com `--platform linux/amd64` |

Se o administrador tiver `kubectl`, estes comandos mostram a causa exata:

```bash
kubectl get pods,pvc -n analise-balanco
```

```bash
kubectl describe pod -n analise-balanco -l app.kubernetes.io/name=analise-balanco
```

```bash
kubectl logs -n analise-balanco -l app.kubernetes.io/name=analise-balanco
```

## No modelo

Abra `https://analise-balanco.<domínio>/api/llm/status?testar=true` e leia o campo `erro`.

| Sintoma | Causa provável | O que fazer |
|---|---|---|
| `url` vem `null` | `llm.baseUrl` vazio | Preencha em **Configure** |
| HTTP 401 ou 403 | Token errado, vencido ou sem permissão | Peça outro token e troque `llm.apiKey` |
| HTTP 404 | URL ou nome do modelo errado | Confira `llm.baseUrl` e `llm.model` |
| Erro de certificado (`unable to verify the first certificate`) | O pod não confia no certificado do endpoint | Informe `tls.caConfigMap`. Para um teste rápido, `tls.verify: false` |
| Não foi possível falar com a LLM | URL errada, ou o PCAI não alcança o endereço | Confira a URL e peça ao administrador que verifique a rede |
| Tempo esgotado | Modelo desligado, iniciando ou lento | Tente de novo. Se continuar, aumente `llm.timeoutSeconds` |

## Nas análises

| Sintoma | Causa provável | O que fazer |
|---|---|---|
| Não foi possível ler texto neste PDF | Digitalização ruim ou PDF com senha | Envie uma versão mais nítida e sem senha |
| Não foi possível identificar dados financeiros | O PDF não traz balanço, DRE ou fluxo de caixa | Envie as demonstrações completas |
| A resposta da LLM foi cortada pelo limite de tokens | Janela de contexto pequena | Aumente `llm.maxTokens` e confira `llm.contextTokens` |
| Números errados | O modelo ou o OCR trocou valores | Confira com o PDF, tente um arquivo digital em vez de digitalizado ou use um modelo maior |
| Análises muito lentas | Raciocínio do modelo ligado | Mantenha `llm.thinking: "false"`. No Ollama, use `llm.reasoningEffort: "none"` |
| As análises sumiram | `persistence.enabled` desligado, ou a aplicação foi removida | Mantenha `persistence.enabled: true` |

## Imagem em repositório privado

É preciso ter `kubectl` e um token de acesso do Docker Hub com permissão de leitura.

1. Crie a credencial no namespace da aplicação. O namespace precisa existir.

```bash
kubectl create secret docker-registry dockerhub -n analise-balanco --docker-server=https://index.docker.io/v1/ --docker-username=SEU_USUARIO --docker-password=TOKEN_DO_DOCKER_HUB
```

2. Informe-a nos valores do chart:

```yaml
imagePullSecrets:
  - name: dockerhub
```

---

Voltar ao [início](../../README.md).
